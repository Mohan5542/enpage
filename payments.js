import {randomUUID,scrypt,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';

const derive=promisify(scrypt);
const prices={starter:16720+2440,complete:41920+4120,growth:75520+8320};

export function installReviews({router,db,get,run,clock,cookie,options,manual,gateway}){
  const {email,password,vpa,payee}=manual;
  const adminReady=Boolean(email && password && password.length>=10);
  const enabled=Boolean(!gateway && adminReady && /^[\w.-]{2,128}@[a-z0-9.-]{2,64}$/i.test(vpa||'') && payee?.trim());
  db.exec(`CREATE TABLE IF NOT EXISTS receipts(
    id TEXT PRIMARY KEY, owner TEXT, plan TEXT, amount INTEGER, utr TEXT UNIQUE,
    name TEXT, phone TEXT, address TEXT, payer TEXT, submitted INTEGER, deadline INTEGER,
    state TEXT DEFAULT 'pending', reviewed INTEGER);
    CREATE UNIQUE INDEX IF NOT EXISTS pending_per_owner ON receipts(owner) WHERE state='pending';
    CREATE TABLE IF NOT EXISTS admin_sessions(token TEXT PRIMARY KEY, expires INTEGER);`);
  const pending=owner=>get("SELECT id,plan FROM receipts WHERE owner=? AND state='pending'",owner);
  const session=req=>cookie(req,'ep_admin')||'';
  const allowed=req=>adminReady && get('SELECT 1 FROM admin_sessions WHERE token=? AND expires>?',session(req),Date.now());
  const salt=randomUUID();
  const digest=adminReady?derive(password,salt,64):null;
  const attempts=new Map();
  router.post('/admin/login',async(req,res,next)=>{
    try {
      if(!adminReady) return res.sendStatus(503);
      const now=Date.now();
      for(const [ip,item] of attempts) if(item.until<=now) attempts.delete(ip);
      const entry=attempts.get(req.ip)||{count:0,until:now+600000};
      attempts.set(req.ip,entry);
      if(++entry.count>8) return res.sendStatus(429);
      const input=req.body?.password;
      if(typeof input!=='string'||input.length>512||!timingSafeEqual(await derive(input,salt,64),await digest)||
        String(req.body.email).trim().toLowerCase()!==email.toLowerCase()) return res.sendStatus(401);
      attempts.delete(req.ip);
      const token=randomUUID();
      run('DELETE FROM admin_sessions WHERE expires<=? OR token=?',now,session(req));
      run('INSERT INTO admin_sessions VALUES(?,?)',token,now+3600000);
      res.cookie('ep_admin',token,{...options,maxAge:3600000}).json({ok:true});
    } catch(e){next(e);}
  });
  router.use('/admin',(req,res,next)=>allowed(req)?next():res.sendStatus(401));
  router.post('/admin/logout',(req,res)=>{
    run('DELETE FROM admin_sessions WHERE token=?',session(req));
    res.clearCookie('ep_admin',options).json({ok:true});
  });
  router.get('/admin/reviews',(req,res)=>{
    const rows=db.prepare(`SELECT r.*,a.email,p.slug FROM receipts r
      LEFT JOIN accounts a ON a.id=r.owner LEFT JOIN pages p ON p.owner=r.owner
      ORDER BY (r.state='pending') DESC,r.submitted DESC`).all();
    res.json({rows});
  });
  router.post('/admin/review',(req,res)=>{
    const {id,decision}=req.body;
    if(typeof id!=='string'||!['approve','reject'].includes(decision)) return res.sendStatus(400);
    db.exec('BEGIN IMMEDIATE');
    try{
      const r=get("SELECT * FROM receipts WHERE id=? AND state='pending'",id);
      if(!r){db.exec('ROLLBACK');return res.sendStatus(409);}
      const approved=decision==='approve',now=clock();
      if(!run('UPDATE access SET paid=?,expires=? WHERE owner=? AND paid IS NULL AND checkout=?',
        approved?now:null,approved?null:r.deadline,r.owner,id).changes){
        db.exec('ROLLBACK');return res.sendStatus(409);
      }
      run('UPDATE receipts SET state=?,reviewed=? WHERE id=?',approved?'approved':'rejected',now,id);
      if(!approved) run('UPDATE access SET checkout=NULL,plan=NULL WHERE owner=?',r.owner);
      db.exec('COMMIT');
      res.json({ok:true});
    }catch(e){db.exec('ROLLBACK');throw e;}
  });
  router.post('/upi/submit',(req,res)=>{
    if(!req.owner) return res.sendStatus(401);
    if(!enabled) return res.sendStatus(503);
    const {id,utr,payer='',phone='',address='',name}=req.body;
    if(![id,utr,payer,phone,address,name].every(v=>typeof v==='string'&&v.length<=200)||
       !/^\d{12}$/.test(utr)||!name.trim()||!/^\+?[\d -]{7,24}$/.test(phone)||
       (payer&&!/^[\w.-]+@[\w.-]+$/.test(payer))) return res.sendStatus(400);
    db.exec('BEGIN IMMEDIATE');
    try {
      const now=clock();
      const row=get('SELECT * FROM access WHERE owner=? AND checkout=? AND paid IS NULL AND expires>?',req.owner,id,now);
      if(!row || !run(`INSERT OR IGNORE INTO receipts
        (id,owner,plan,amount,utr,name,phone,address,payer,submitted,deadline)
        VALUES(?,?,?,?,?,?,?,?,?,?,?)`,id,req.owner,row.plan,prices[row.plan],utr,name,phone,address,payer,now,row.expires).changes){
        db.exec('ROLLBACK');return res.sendStatus(409);
      }
      run('UPDATE access SET expires=NULL WHERE owner=?',req.owner);
      db.exec('COMMIT');
      res.json({pending:true});
    }catch(e){db.exec('ROLLBACK');throw e;}
  });
  return {enabled,pending,quote:(id,plan)=>({id,vpa,payee,amount:prices[plan]})};
}
