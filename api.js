import {installReviews} from './payments.js';
import express from 'express';
import { DatabaseSync } from 'node:sqlite';
import { randomUUID, scrypt, timingSafeEqual } from 'node:crypto';
import { promisify } from 'node:util';
import './assets/profile.js';
import {readFileSync} from 'node:fs';
const reserved = JSON.parse(readFileSync(new URL('./creator/directory.json',import.meta.url)));

const derive = promisify(scrypt);
const wrap = fn => (req,res,next) => Promise.resolve(fn(req,res)).catch(next);
const cookie = (req,key) => (req.headers.cookie || '').split(/; */).find(v=>v.startsWith(key+'='))?.slice(key.length+1);

export function createApi(file, {payments=null,clock=Date.now,manual={}}={}) {
  const week=7*24*60*60*1000;
  const enabled=Boolean(payments?.createCheckout && payments?.onVerified);
  const methods=enabled && Array.isArray(payments.methods)
    ? ['upi','card','netbanking'].filter(m=>payments.methods.includes(m)) : [];
  const db = new DatabaseSync(file);
  db.exec(`
    CREATE TABLE IF NOT EXISTS accounts(id TEXT PRIMARY KEY,email TEXT UNIQUE,salt TEXT,digest BLOB);
    CREATE TABLE IF NOT EXISTS access(
      owner TEXT PRIMARY KEY,created INTEGER NOT NULL,expires INTEGER,paid INTEGER,
      checkout TEXT UNIQUE,plan TEXT,setup TEXT
    );
    CREATE INDEX IF NOT EXISTS expiry ON access(expires);
    CREATE TABLE IF NOT EXISTS sessions(token TEXT PRIMARY KEY,owner TEXT,expires INTEGER);
    CREATE TABLE IF NOT EXISTS pages(slug TEXT PRIMARY KEY,owner TEXT UNIQUE,profile TEXT);
    CREATE TABLE IF NOT EXISTS leads(id TEXT PRIMARY KEY,owner TEXT,body TEXT,status TEXT);
    CREATE TABLE IF NOT EXISTS visits(owner TEXT,visitor TEXT,source TEXT,device TEXT,at TEXT,firstVisit INTEGER);
    CREATE INDEX IF NOT EXISTS sessions_by_page ON visits(owner,visitor);
  `);
  const get = (sql,...args)=>db.prepare(sql).get(...args);
  const run = (sql,...args)=>db.prepare(sql).run(...args);
  const router = express.Router();
  const limits = new Map();
  // No historic account is deleted based on a guessed registration date.
  run('INSERT OR IGNORE INTO access(owner,created) SELECT id,? FROM accounts',clock());

  const isHttps = req => Boolean(
    req?.secure ||
    String(req?.get?.('x-forwarded-proto') || '').split(',')[0].trim().toLowerCase() === 'https' ||
    String(req?.get?.('origin') || '').startsWith('https://') ||
    String(req?.get?.('referer') || '').startsWith('https://')
  );
  const options = req => isHttps(req)
    ? {httpOnly:true,sameSite:'none',secure:true,partitioned:true,path:'/'}
    : {httpOnly:true,sameSite:'lax',secure:false,path:'/'};
  function purge(){
    const now=clock();
    if(!get('SELECT 1 FROM access WHERE paid IS NULL AND expires<=?',now)) return 0;
    db.exec('BEGIN IMMEDIATE');
    try {
      const due='SELECT owner FROM access WHERE paid IS NULL AND expires<=?';
      for(const table of ['sessions','leads','visits','pages'])
        run('DELETE FROM '+table+' WHERE owner IN ('+due+')',now);
      review?.purgeReceipts?.(due,now);
      run('DELETE FROM accounts WHERE id IN ('+due+')',now);
      const removed=run('DELETE FROM access WHERE paid IS NULL AND expires<=?',now).changes;
      db.exec('COMMIT');
      return removed;
    } catch(error) {
      db.exec('ROLLBACK');
      throw error;
    }
  }
  router.use((req,res,next)=>{
    if (req.path !== '/admin/purge') purge();
    res.set('Cache-Control','no-store');
    if (req.method !== 'GET') {
      if (req.get('X-Enpage') !== '1' || !req.is('application/json')) return res.sendStatus(403);
      const now = Date.now();
      const key = req.ip + (req.path === '/account' ? '/account' : req.path.startsWith('/admin/') ? '/admin' : '');
      const entry = limits.get(key) || {count:0,end:now+60000};
      if (++entry.count > (req.path === '/account' ? 20 : 120) && entry.end>now) return res.sendStatus(429);
      for (const [ip,row] of limits) if (row.end<=now) limits.delete(ip);
      if (entry.end>now) limits.set(key,entry);
    }
    req.owner = get('SELECT owner FROM sessions WHERE token=? AND expires>?',cookie(req,'ep_session')||'',Date.now())?.owner;
    next();
  });
  router.use(express.json({limit:'6mb'}));
  const review=installReviews({router,db,get,run,clock,cookie,options,manual,gateway:enabled});
  purge();
  const timer=setInterval(purge,60000);
  timer.unref();
  router.close=()=>{ clearInterval(timer); db.close(); };
  // The adapter verifies payment, order, amount and currency outside the browser.
  // No client request can mark a payment as settled.
  if(enabled) payments.onVerified(({owner,checkout,plan})=>{
    const now=clock();
    return run('UPDATE access SET paid=?, expires=NULL WHERE owner=? AND checkout=? AND plan=? AND setup IS NOT NULL AND paid IS NULL AND expires>?',
      now,owner,checkout,plan,now).changes===1;
  });
  router.post('/admin/purge',(req,res,next)=>{
    const tok=cookie(req,'ep_admin')||'';
    if(!get('SELECT 1 FROM admin_sessions WHERE token=? AND expires>?',tok,Date.now())) return res.sendStatus(401);
    try{res.json({ok:true,removed:purge()});}catch(e){next(e);}
  });
  router.get('/status',(req,res)=>res.json({ok:true,checkout:enabled||review.enabled,manual:review.enabled}));
  router.post('/account',wrap(async(req,res)=>{
    const {email,password,register,username} = req.body;
    if (register && !ProfilePolicy.validUsername(username)) return res.sendStatus(400);
    if (register && reserved.includes(username)) return res.sendStatus(409);
    if(typeof email!=='string'||!/^\S+@\S+\.\S+$/.test(email)||typeof password!=='string'||password.length<6||password.length>512) return res.sendStatus(400);
    const key=email.trim().toLowerCase();
    const user=get('SELECT * FROM accounts WHERE email=?',key);
    if(register && user) return res.sendStatus(409);
    const salt=user?.salt || randomUUID();
    const digest=await derive(password,salt,64);
    const id=user?.id || randomUUID();
    if(register){
      // Both unique constraints must succeed, including concurrent sign-ups.
      db.exec('BEGIN IMMEDIATE');
      try {
        if (!run('INSERT OR IGNORE INTO accounts VALUES(?,?,?,?)',id,key,salt,digest).changes ||
            !run('INSERT OR IGNORE INTO pages VALUES(?,?,NULL)',username,id).changes) {
          db.exec('ROLLBACK');
          return res.sendStatus(409);
        }
        const created=clock();
        run('INSERT INTO access(owner,created,expires) VALUES(?,?,?)',id,created,created+week);
        db.exec('COMMIT');
      } catch(error) {
        db.exec('ROLLBACK');
        throw error;
      }
    }else if(!user || !timingSafeEqual(user.digest,digest)) return res.sendStatus(401);
    const token=randomUUID();
    run('DELETE FROM sessions WHERE expires<=? OR token=?',Date.now(),cookie(req,'ep_session')||'');
    run('INSERT INTO sessions VALUES(?,?,?)',token,id,Date.now()+86400000);
    res.cookie('ep_session',token,options(req)).json({id});
  }));
  router.post('/logout',(req,res)=>{
    run('DELETE FROM sessions WHERE token=?',cookie(req,'ep_session')||'');
    res.clearCookie('ep_session',options(req)).json({ok:true});
  });
  router.get('/public/:slug',(req,res)=>{
    const row=get('SELECT p.*, x.plan FROM pages p LEFT JOIN access x ON x.owner=p.owner WHERE p.slug=?',req.params.slug);
    if(!row?.profile) return res.sendStatus(404);
    const plan=ProfilePolicy.normalizePlan(row.plan);
    const projected=ProfilePolicy.project(JSON.parse(row.profile),plan);
    res.json({...projected,username:row.slug,plan});
  });
  router.post('/public/:slug/:action',(req,res)=>{
    const row=get('SELECT owner FROM pages WHERE slug=? AND profile IS NOT NULL',req.params.slug);
    if(!row) return res.sendStatus(404);
    const {owner}=row;
    const at=new Date().toISOString();
    if(req.params.action==='visit'){
      if(req.owner===owner) return res.json({counted:false});
      let id=cookie(req,'ep_visit');
      if(!/^[a-f0-9-]{36}$/.test(id||'')){
        id=randomUUID();
        res.cookie('ep_visit',id,options(req));
      }
      const first=get('SELECT 1 FROM visits WHERE owner=? AND visitor=?',owner,id)?0:1;
      const source=['ig','wa','yt','instagram','whatsapp','youtube','linkedin','facebook','search','social','other'].includes(req.body.source)?req.body.source:'direct';
      run('INSERT INTO visits VALUES(?,?,?,?,?,?)',owner,id,source,req.body.device==='mobile'?'mobile':'desktop',at,first);
    }else if(req.params.action==='lead'){
      const lead={createdAt:at,at};
      for(const field of ['name','phone','email','serviceInterest','message']) lead[field]=String(req.body[field]||'').trim().slice(0,2000);
      if(!lead.name||!lead.phone||!/^\S+@\S+\.\S+$/.test(lead.email)) return res.sendStatus(400);
      run('INSERT INTO leads VALUES(?,?,?,?)',randomUUID(),owner,JSON.stringify(lead),'new');
    }else return res.sendStatus(404);
    res.json({ok:true});
  });
  router.use('/owner',(req,res,next)=>req.owner?next():res.sendStatus(401));
  router.get('/session',(req,res)=>{
    if (!req.owner) return res.sendStatus(401);
    const row=get('SELECT * FROM access WHERE owner=?',req.owner);
    const page=get('SELECT * FROM pages WHERE owner=?',req.owner);
    res.json({id:req.owner,slug:page?.slug,paid:row.paid!==null,checkout:enabled||review.enabled,manual:review.enabled,methods:review.enabled?review.methods:methods,
      serverNow:clock(),reviewPending:!!review.pending(req.owner),
      plan:row.plan?ProfilePolicy.normalizePlan(row.plan):null,
      pendingPlan:row.paid===null && row.checkout && (enabled||review.pending(req.owner)) ? row.plan : null,expires:row.expires,
      profile:page?.profile?JSON.parse(page.profile):row.setup?JSON.parse(row.setup):null});
  });
  router.post('/checkout',wrap(async(req,res)=>{
    if (!req.owner) return res.sendStatus(401);
    if (!enabled && !review.enabled) return res.sendStatus(503);
    if (review.pending(req.owner)) return res.sendStatus(409);
    const {plan,details,method,billingOption='monthly'}=req.body;
    if(review.enabled ? !review.methods.includes(method) : methods.length ? !methods.includes(method) : method!=null) return res.sendStatus(400);
    const page=get('SELECT slug FROM pages WHERE owner=?',req.owner);
    if (!['starter','complete','growth'].includes(plan) || !page?.slug ||
        details?.username!==page.slug || !['name','role','country','headline'].every(key=>
          typeof details[key]==='string' && details[key].trim())) return res.sendStatus(400);
    const setup=JSON.stringify(ProfilePolicy.project(details));
    const current=get('SELECT * FROM access WHERE owner=?',req.owner);
    if((enabled || review.enabled) && current.expires===null && current.paid===null) {
      current.expires=clock()+week;
      run('UPDATE access SET expires=? WHERE owner=? AND paid IS NULL AND expires IS NULL',current.expires,req.owner);
    }
    if (current.paid!==null || (!review.enabled && current.checkout && current.plan!==plan)) return res.sendStatus(409);
    const checkout=(current.plan===plan && current.checkout) || randomUUID();
    if (!run('UPDATE access SET checkout=?,plan=?,setup=? WHERE owner=? AND paid IS NULL AND expires>?',
        checkout,plan,setup,req.owner,clock()).changes) return res.sendStatus(409);
    if(review.enabled) return res.json(review.quote(checkout,plan,method,billingOption));
    let url;
    try {
      url=new URL(await payments.createCheckout({owner:req.owner,plan,method,billingOption,checkout,expires:current.expires}));
    } catch {
      return res.sendStatus(502);
    }
    if(url.protocol!=='https:') return res.sendStatus(502);
    res.json({url:url.href});
  }));
  router.use('/owner',(req,res,next)=>{
    if(!get('SELECT 1 FROM access WHERE owner=? AND paid IS NOT NULL',req.owner)) return res.sendStatus(403);
    next();
  });
  router.get('/owner',(req,res)=>{
    const row=get('SELECT * FROM pages WHERE owner=?',req.owner);
    const acc=get('SELECT plan FROM access WHERE owner=?',req.owner);
    const plan=ProfilePolicy.normalizePlan(acc?.plan);
    const leads=db.prepare('SELECT * FROM leads WHERE owner=? ORDER BY rowid DESC').all(req.owner).map(l=>({...JSON.parse(l.body),id:l.id,status:l.status}));
    const analytics={totalViews:0,uniqueSessionViews:0,dailyViews:{},sources:{},devices:{},recentEvents:[]};
    for(const event of db.prepare('SELECT at,source,device,firstVisit AS "unique" FROM visits WHERE owner=? ORDER BY rowid DESC').iterate(req.owner)){
      analytics.totalViews++;
      analytics.uniqueSessionViews+=event.unique;
      for(const [map,key] of [[analytics.sources,event.source],[analytics.devices,event.device],[analytics.dailyViews,event.at.slice(0,10)]]) map[key]=(map[key]||0)+1;
      if(analytics.recentEvents.length<30) analytics.recentEvents.push(event);
    }
    res.json({id:req.owner,paid:true,plan,slug:row?.slug,profile:row?.profile?JSON.parse(row.profile):null,analytics,leads});
  });
  router.post('/owner/lead/:id',(req,res)=>{
    const {status}=req.body;
    if(!['new','contacted','converted','archived'].includes(status)) return res.sendStatus(400);
    if(!run('UPDATE leads SET status=? WHERE id=? AND owner=?',status,req.params.id,req.owner).changes) return res.sendStatus(404);
    res.json({ok:true});
  });
  router.put('/owner/:slug',(req,res)=>{
    const {slug}=req.params;
    if (!ProfilePolicy.validUsername(slug)) return res.sendStatus(400);
    if (reserved.includes(slug)) return res.sendStatus(409);
    const current=get('SELECT * FROM pages WHERE owner=?',req.owner);
    if(current && current.slug!==slug) return res.sendStatus(409);
    if(req.body.approved!==true) return res.sendStatus(400);
    const acc=get('SELECT plan FROM access WHERE owner=?',req.owner);
    const plan=ProfilePolicy.normalizePlan(acc?.plan);
    let profile;
    try { profile=ProfilePolicy.project(req.body.profile,plan); } catch { return res.sendStatus(400); }
    if(!profile.name) return res.sendStatus(400);
    const result=run('INSERT INTO pages VALUES(?,?,?) ON CONFLICT(slug) DO UPDATE SET profile=excluded.profile WHERE pages.owner=excluded.owner',slug,req.owner,JSON.stringify(profile));
    if(!result.changes) return res.sendStatus(409);
    res.json({slug,plan});
  });
  router.delete('/owner/:slug',(req,res)=>{
    if(!run('UPDATE pages SET profile=NULL WHERE owner=? AND slug=?',req.owner,req.params.slug).changes) return res.sendStatus(404);
    res.json({ok:true});
  });
  router.use((err,req,res,next)=>res.sendStatus(err.status || 500));
  return router;
}
