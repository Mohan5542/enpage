import {createVerify,randomUUID,scrypt,scryptSync,timingSafeEqual} from 'node:crypto';
import {promisify} from 'node:util';

const derive=promisify(scrypt);
const prices={starter:14999+1499,complete:29999+2499,growth:59999+4999};
const usdPrices={starter:299+29,complete:599+49,growth:1199+99};
const INR_BILLING={
  starter:{monthly:16498,split50:7500},
  complete:{monthly:32498,split50:15000,founding:21998},
  growth:{monthly:64998,split50:30000}
};
const USD_BILLING={
  starter:{monthly:328},
  complete:{monthly:648,founding:438},
  growth:{monthly:1298}
};
const INR_FIRST_YEAR={starter:32987,complete:59987,growth:119987};
const USD_FIRST_YEAR={starter:647,complete:1187,growth:2387};
function resolveBillingQuote(plan,isUpi,billingOption='monthly'){
  const cleanPlan=['starter','complete','growth'].includes(plan)?plan:'complete';
  const rawOpt=String(billingOption||'monthly').trim().toLowerCase();
  const table=isUpi?INR_BILLING[cleanPlan]:USD_BILLING[cleanPlan];
  const opt=Object.hasOwn(table,rawOpt)?rawOpt:'monthly';
  const amount=table[opt];
  let firstYearTotal=isUpi?INR_FIRST_YEAR[cleanPlan]:USD_FIRST_YEAR[cleanPlan];
  if(opt==='founding' && cleanPlan==='complete') firstYearTotal=isUpi?43987:867;
  return {plan:cleanPlan,billingOption:opt,amount,firstYearTotal};
}
const MANUAL_METHODS=['upi','paypal','card','bank'];
const GOOGLE_CERTS_URL='https://www.googleapis.com/robot/v1/metadata/x509/securetoken@system.gserviceaccount.com';
let cachedCerts={certs:null,expiresAt:0};

function safeHttpsOrHandle(value,isHandle=false){
  const s=String(value||'').trim();
  if(!s) return '';
  if(s.startsWith('http://')||s.startsWith('https://')){
    try{const u=new URL(s);return u.protocol==='https:'?u.href:'';}catch{return '';}
  }
  if(isHandle && /^[a-zA-Z0-9._-]{2,80}$/.test(s)) return s;
  return '';
}

async function fetchGoogleCerts(force=false){
  if(!force && cachedCerts.certs && Date.now()<cachedCerts.expiresAt) return cachedCerts.certs;
  const response=await fetch(GOOGLE_CERTS_URL);
  if(!response.ok) throw Error('Could not load Google token certificates');
  const maxAgeMatch=String(response.headers.get('cache-control')||'').match(/max-age=(\d+)/i);
  const ttlMs=(maxAgeMatch?Number(maxAgeMatch[1]):3600)*1000;
  const certs=await response.json();
  cachedCerts={certs,expiresAt:Date.now()+Math.max(60000,ttlMs)};
  return certs;
}

function decodeJwtPart(part){
  return JSON.parse(Buffer.from(part,'base64url').toString('utf8'));
}

async function defaultVerifyFirebaseToken(idToken,projectId){
  if(!projectId || typeof idToken!=='string') return null;
  const parts=idToken.split('.');
  if(parts.length!==3) return null;
  let header,payload;
  try{
    header=decodeJwtPart(parts[0]);
    payload=decodeJwtPart(parts[1]);
  }catch{return null;}
  if(header?.alg!=='RS256' || typeof header?.kid!=='string') return null;
  let certs=await fetchGoogleCerts(false);
  let cert=certs[header.kid];
  if(!cert){
    certs=await fetchGoogleCerts(true);
    cert=certs[header.kid];
  }
  if(!cert) return null;
  const verifier=createVerify('RSA-SHA256');
  verifier.update(parts[0]+'.'+parts[1]);
  verifier.end();
  if(!verifier.verify(cert,Buffer.from(parts[2],'base64url'))) return null;
  const nowSec=Math.floor(Date.now()/1000);
  if(payload.aud!==projectId || payload.iss!==`https://securetoken.google.com/${projectId}`) return null;
  if(typeof payload.sub!=='string' || !payload.sub || payload.sub.length>128) return null;
  if(Number(payload.exp)<=nowSec || Number(payload.iat)>nowSec+300) return null;
  if(payload.email_verified!==true || typeof payload.email!=='string') return null;
  return {uid:payload.sub,email:payload.email.trim().toLowerCase(),emailVerified:true};
}

export function installReviews({router,db,get,run,clock,cookie,options,manual,gateway}){
  const cookieFor=typeof options==='function'?options:(()=>options);
  const {email,emails,password,vpa,payee,paypalMe='',paypalEmail='',cardLink='',bankInstructions='',firebaseProjectId,verifyIdToken}=manual;
  const primaryEmail=typeof email==='string'?email.trim().toLowerCase():'';
  const adminEmails=new Set([primaryEmail,...(Array.isArray(emails)?emails:[])].map(e=>String(e||'').trim().toLowerCase()).filter(Boolean));
  const hasVpa=Boolean(/^[\w.-]{2,128}@[a-z0-9.-]{2,64}$/i.test(vpa||'') && payee?.trim());

  db.exec(`CREATE TABLE IF NOT EXISTS receipts(
    id TEXT PRIMARY KEY, owner TEXT, plan TEXT, amount INTEGER, utr TEXT UNIQUE,
    name TEXT, phone TEXT, address TEXT, payer TEXT, submitted INTEGER, deadline INTEGER,
    state TEXT DEFAULT 'pending', reviewed INTEGER, method TEXT DEFAULT 'upi', currency TEXT DEFAULT 'INR', billing_option TEXT DEFAULT 'monthly');
    CREATE UNIQUE INDEX IF NOT EXISTS pending_per_owner ON receipts(owner) WHERE state='pending';
    CREATE TABLE IF NOT EXISTS used_utrs(utr TEXT PRIMARY KEY, created INTEGER);
    INSERT OR IGNORE INTO used_utrs(utr,created) SELECT utr, COALESCE(submitted,0) FROM receipts WHERE utr IS NOT NULL;
    CREATE TABLE IF NOT EXISTS admin_sessions(token TEXT PRIMARY KEY, expires INTEGER, email TEXT);
    CREATE TABLE IF NOT EXISTS admin_credentials(email TEXT PRIMARY KEY, salt TEXT NOT NULL, digest BLOB NOT NULL, is_custom INTEGER DEFAULT 0, updated INTEGER NOT NULL);
    CREATE TABLE IF NOT EXISTS payment_settings(id TEXT PRIMARY KEY, data TEXT NOT NULL, updated INTEGER NOT NULL);`);
  try{db.exec("ALTER TABLE receipts ADD COLUMN method TEXT DEFAULT 'upi'");}catch{}
  try{db.exec("ALTER TABLE receipts ADD COLUMN currency TEXT DEFAULT 'INR'");}catch{}
  try{db.exec("ALTER TABLE receipts ADD COLUMN reject_reason TEXT");}catch{}
  try{db.exec("ALTER TABLE receipts ADD COLUMN billing_option TEXT DEFAULT 'monthly'");}catch{}

  function getPaymentConfig(){
    let saved={};
    try{
      const row=get("SELECT data FROM payment_settings WHERE id='methods'");
      if(row?.data) saved=JSON.parse(row.data);
    }catch{}
    return {
      upiVpa:String(saved.upiVpa||vpa||'').trim(),
      upiPayee:String(saved.upiPayee||payee||'').trim(),
      paypalMe:safeHttpsOrHandle(saved.paypalMe??paypalMe,true),
      paypalEmail:String(saved.paypalEmail??paypalEmail??'').trim(),
      cardLink:safeHttpsOrHandle(saved.cardLink??cardLink,false),
      bankInstructions:String(saved.bankInstructions??bankInstructions??'').trim()
    };
  }

  if(primaryEmail && typeof password==='string' && password.length>=8){
    const existing=get('SELECT is_custom FROM admin_credentials WHERE email=?',primaryEmail);
    if(!existing || !existing.is_custom){
      const salt=randomUUID();
      const digest=scryptSync(password,salt,64);
      run(`INSERT INTO admin_credentials(email,salt,digest,is_custom,updated) VALUES(?,?,?,0,?)
        ON CONFLICT(email) DO UPDATE SET salt=excluded.salt, digest=excluded.digest, is_custom=0, updated=excluded.updated`,
        primaryEmail,salt,digest,Date.now());
    }
  }

  const hasStoredAdmin=()=>Boolean(get('SELECT 1 FROM admin_credentials LIMIT 1'));
  const adminReady=Boolean(adminEmails.size>0 && (hasStoredAdmin() || firebaseProjectId));
  const enabled=Boolean(!gateway && adminReady && hasVpa);
  const pending=owner=>get("SELECT id,plan FROM receipts WHERE owner=? AND state='pending'",owner);
  const session=req=>cookie(req,'ep_admin')||'';
  const sessionRow=req=>adminReady && get('SELECT email FROM admin_sessions WHERE token=? AND expires>?',session(req),Date.now());
  const allowed=req=>Boolean(sessionRow(req));
  const attempts=new Map();

  async function verifyAdminGoogleToken(idToken){
    if(!idToken || typeof idToken!=='string') return null;
    const verifier=typeof verifyIdToken==='function'
      ? verifyIdToken
      : (tok=>defaultVerifyFirebaseToken(tok,firebaseProjectId));
    const verified=await verifier(idToken);
    if(!verified || verified.emailVerified!==true) return null;
    const mail=String(verified.email||'').trim().toLowerCase();
    if(!adminEmails.has(mail)) return null;
    return mail;
  }

  function issueAdminSession(req,res,adminEmail){
    const now=Date.now();
    const token=randomUUID();
    run('DELETE FROM admin_sessions WHERE expires<=? OR token=?',now,session(req));
    run('INSERT INTO admin_sessions(token,expires,email) VALUES(?,?,?)',token,now+3600000,adminEmail);
    res.cookie('ep_admin',token,{...cookieFor(req),maxAge:3600000});
  }

  router.post('/admin/login',async(req,res,next)=>{
    try {
      if(!adminReady) return res.sendStatus(503);
      const now=Date.now();
      for(const [ip,item] of attempts) if(item.until<=now) attempts.delete(ip);
      const entry=attempts.get(req.ip)||{count:0,until:now+600000};
      attempts.set(req.ip,entry);
      if(++entry.count>8) return res.sendStatus(429);

      if(req.body?.google===true){
        const verifiedEmail=await verifyAdminGoogleToken(req.body?.idToken);
        if(!verifiedEmail) return res.sendStatus(401);
        attempts.delete(req.ip);
        issueAdminSession(req,res,verifiedEmail);
        return res.json({ok:true,email:verifiedEmail,method:'google'});
      }

      const input=req.body?.password;
      const loginEmail=String(req.body?.email||'').trim().toLowerCase();
      if(typeof input!=='string' || input.length>512 || !adminEmails.has(loginEmail)) return res.sendStatus(401);
      const cred=get('SELECT salt,digest FROM admin_credentials WHERE email=?',loginEmail);
      if(!cred || !timingSafeEqual(await derive(input,cred.salt,64),Buffer.from(cred.digest))) return res.sendStatus(401);
      attempts.delete(req.ip);
      issueAdminSession(req,res,loginEmail);
      res.json({ok:true,email:loginEmail,method:'password'});
    } catch(e){next(e);}
  });

  router.post('/admin/reset',async(req,res,next)=>{
    try{
      if(!adminReady) return res.sendStatus(503);
      const active=sessionRow(req);
      const googleEmail=active?null:await verifyAdminGoogleToken(req.body?.idToken);
      if(!active && !googleEmail) return res.sendStatus(401);
      const targetEmail=String(req.body?.email || active?.email || googleEmail || primaryEmail).trim().toLowerCase();
      if(!adminEmails.has(targetEmail)) return res.sendStatus(403);
      const newPassword=req.body?.newPassword;
      if(typeof newPassword!=='string' || newPassword.length<8 || newPassword.length>512) return res.sendStatus(400);
      const salt=randomUUID();
      const digest=await derive(newPassword,salt,64);
      run(`INSERT INTO admin_credentials(email,salt,digest,is_custom,updated) VALUES(?,?,?,1,?)
        ON CONFLICT(email) DO UPDATE SET salt=excluded.salt, digest=excluded.digest, is_custom=1, updated=excluded.updated`,
        targetEmail,salt,digest,Date.now());
      issueAdminSession(req,res,active?.email || googleEmail || targetEmail);
      res.json({ok:true,email:targetEmail});
    }catch(e){next(e);}
  });

  router.use('/admin',(req,res,next)=>{
    const row=sessionRow(req);
    if(!row) return res.sendStatus(401);
    req.adminEmail=row.email || primaryEmail;
    next();
  });
  router.get('/admin/session',(req,res)=>{
    res.json({ok:true,email:req.adminEmail,adminEmails:[...adminEmails]});
  });
  router.post('/admin/logout',(req,res)=>{
    run('DELETE FROM admin_sessions WHERE token=?',session(req));
    res.clearCookie('ep_admin',cookieFor(req)).json({ok:true});
  });
  router.get('/admin/payment-settings',(req,res)=>{
    res.json({ok:true,settings:getPaymentConfig()});
  });
  router.post('/admin/payment-settings',(req,res)=>{
    const body=req.body||{};
    const next={
      upiVpa:String(body.upiVpa??'').trim().slice(0,140),
      upiPayee:String(body.upiPayee??'').trim().slice(0,120),
      paypalMe:safeHttpsOrHandle(body.paypalMe,true).slice(0,200),
      paypalEmail:String(body.paypalEmail??'').trim().slice(0,160),
      cardLink:safeHttpsOrHandle(body.cardLink,false).slice(0,500),
      bankInstructions:String(body.bankInstructions??'').trim().slice(0,500)
    };
    if(next.upiVpa && !/^[\w.-]{2,128}@[a-z0-9.-]{2,64}$/i.test(next.upiVpa)) return res.sendStatus(400);
    if(next.paypalEmail && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(next.paypalEmail)) return res.sendStatus(400);
    if(body.cardLink && String(body.cardLink).trim() && !next.cardLink) return res.sendStatus(400);
    if(body.paypalMe && String(body.paypalMe).trim() && !next.paypalMe) return res.sendStatus(400);
    run(`INSERT INTO payment_settings(id,data,updated) VALUES('methods',?,?)
      ON CONFLICT(id) DO UPDATE SET data=excluded.data, updated=excluded.updated`,JSON.stringify(next),Date.now());
    res.json({ok:true,settings:getPaymentConfig()});
  });
  router.get('/admin/reviews',(req,res)=>{
    const now=clock();
    const receiptRows=db.prepare(`SELECT r.*,a.email,p.slug FROM receipts r
      LEFT JOIN accounts a ON a.id=r.owner LEFT JOIN pages p ON p.owner=r.owner
      ORDER BY (r.state='pending') DESC,r.submitted DESC`).all()
      .map(r=>({...r,method:r.method||'upi',currency:r.currency||'INR',billingOption:r.billing_option||'monthly',rejectReason:r.reject_reason||'',source:'server'}));
    const withReceipts=new Set(receiptRows.map(r=>r.owner).filter(Boolean));
    const accountRows=db.prepare(`SELECT a.id AS owner,a.email,p.slug,x.created,x.expires,x.paid,x.plan,x.setup,p.profile
      FROM accounts a
      LEFT JOIN pages p ON p.owner=a.id
      LEFT JOIN access x ON x.owner=a.id
      ORDER BY x.created DESC`).all()
      .filter(a=>!withReceipts.has(a.owner))
      .map(a=>{
        let setupObj=null;
        try{setupObj=a.profile?JSON.parse(a.profile):a.setup?JSON.parse(a.setup):null;}catch{}
        const state=a.paid!==null?'approved':(a.expires&&a.expires<=now?'expired':'unpaid');
        const plan=a.plan||'complete';
        return {
          id:a.owner,
          owner:a.owner,
          source:'server',
          email:a.email,
          slug:a.slug,
          name:setupObj?.name||a.email,
          plan,
          amount:prices[plan]||prices.complete,
          currency:'INR',
          state,
          created:a.created,
          deadline:a.expires
        };
      });
    res.json({rows:[...receiptRows,...accountRows],adminEmail:req.adminEmail,paymentSettings:getPaymentConfig()});
  });
  router.post('/admin/review',(req,res)=>{
    const {id,decision,reason}=req.body;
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
      run('UPDATE receipts SET state=?,reviewed=?,reject_reason=? WHERE id=?',approved?'approved':'rejected',now,approved?null:(reason||null),id);
      if(!approved) run('UPDATE access SET checkout=NULL,plan=NULL WHERE owner=?',r.owner);
      db.exec('COMMIT');
      res.json({ok:true});
    }catch(e){db.exec('ROLLBACK');throw e;}
  });
  router.post('/admin/upgrade-plan',(req,res)=>{
    const ownerId=String(req.body?.owner||req.body?.id||'').trim();
    const nextPlan=String(req.body?.plan||'').trim().toLowerCase();
    if(!ownerId || !['starter','complete','growth'].includes(nextPlan)) return res.sendStatus(400);
    db.exec('BEGIN IMMEDIATE');
    try{
      const acc=get('SELECT owner,paid,plan FROM access WHERE owner=?',ownerId);
      if(!acc || acc.paid===null){db.exec('ROLLBACK');return res.sendStatus(409);}
      run('UPDATE access SET plan=? WHERE owner=?',nextPlan,ownerId);
      const latest=get("SELECT id,currency FROM receipts WHERE owner=? AND state='approved' ORDER BY reviewed DESC LIMIT 1",ownerId);
      if(latest){
        const isUsd=String(latest.currency||'INR').toUpperCase()==='USD';
        const nextAmt=isUsd?usdPrices[nextPlan]:prices[nextPlan];
        run('UPDATE receipts SET plan=?,amount=?,reviewed=? WHERE id=?',nextPlan,nextAmt,clock(),latest.id);
      }
      db.exec('COMMIT');
      res.json({ok:true,plan:nextPlan});
    }catch(e){db.exec('ROLLBACK');throw e;}
  });
  function handleManualSubmit(req,res){
    if(!req.owner) return res.sendStatus(401);
    if(!enabled) return res.sendStatus(503);
    const {id,utr,payer='',phone='',address='',name,method='upi',billingOption='monthly'}=req.body;
    const payMethod=MANUAL_METHODS.includes(method)?method:'upi';
    const isUpi=payMethod==='upi';
    if(![id,utr,payer,phone,address,name].every(v=>typeof v==='string'&&v.length<=200)||
       !name.trim()||!/^\+?[\d -]{7,24}$/.test(phone)) return res.sendStatus(400);
    if(isUpi){
      if(!/^\d{12}$/.test(utr)||(payer&&!/^[\w.-]+@[\w.-]+$/.test(payer))) return res.sendStatus(400);
    }else{
      if(!/^[A-Za-z0-9._-]{6,64}$/.test(utr.trim())) return res.sendStatus(400);
    }
    const cleanRef=utr.trim();
    db.exec('BEGIN IMMEDIATE');
    try {
      const now=clock();
      if(get('SELECT 1 FROM used_utrs WHERE utr=?',cleanRef)){
        db.exec('ROLLBACK');return res.sendStatus(409);
      }
      const row=get('SELECT * FROM access WHERE owner=? AND checkout=? AND paid IS NULL AND expires>?',req.owner,id,now);
      const currency=isUpi?'INR':'USD';
      const resolved=resolveBillingQuote(row?.plan,isUpi,billingOption);
      const amount=resolved.amount;
      if(!row || !run(`INSERT OR IGNORE INTO receipts
        (id,owner,plan,amount,utr,name,phone,address,payer,submitted,deadline,method,currency,billing_option)
        VALUES(?,?,?,?,?,?,?,?,?,?,?,?,?,?)`,id,req.owner,row.plan,amount,cleanRef,name,phone,address,payer,now,row.expires,payMethod,currency,resolved.billingOption).changes){
        db.exec('ROLLBACK');return res.sendStatus(409);
      }
      run('INSERT OR IGNORE INTO used_utrs(utr,created) VALUES(?,?)',cleanRef,now);
      run('UPDATE access SET expires=NULL WHERE owner=?',req.owner);
      db.exec('COMMIT');
      res.json({pending:true});
    }catch(e){db.exec('ROLLBACK');throw e;}
  }
  router.post('/upi/submit',handleManualSubmit);
  router.post('/payment/submit',handleManualSubmit);
  function purgeReceipts(dueSubquery,now){
    run(`DELETE FROM receipts WHERE state!='approved' AND owner IN (${dueSubquery})`,now);
  }
  function quote(id,plan,method='upi',billingOption='monthly'){
    const payMethod=MANUAL_METHODS.includes(method)?method:'upi';
    const isUpi=payMethod==='upi';
    const cfg=getPaymentConfig();
    const resolved=resolveBillingQuote(plan,isUpi,billingOption);
    if(isUpi){
      return {
        id,method:'upi',currency:'INR',billingOption:resolved.billingOption,
        amount:resolved.amount,firstYearTotal:resolved.firstYearTotal,
        vpa:cfg.upiVpa,payee:cfg.upiPayee
      };
    }
    return {
      id,method:payMethod,currency:'USD',billingOption:resolved.billingOption,
      amount:resolved.amount,firstYearTotal:resolved.firstYearTotal,
      payee:cfg.upiPayee,
      paypalMe:cfg.paypalMe,
      paypalEmail:cfg.paypalEmail,
      cardLink:cfg.cardLink,
      bankInstructions:cfg.bankInstructions
    };
  }
  return {enabled,pending,methods:MANUAL_METHODS,getPaymentConfig,quote,purgeReceipts};
}
