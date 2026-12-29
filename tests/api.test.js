import test from 'node:test';
import assert from 'node:assert/strict';
import express from 'express';
import {createApi} from '../api.js';

test('published snapshots exclude private, inactive and unconfigured content',()=>{
  const page = ProfilePolicy.project({
    name:'Studio',email:'private@example.test',leads:[{}],password:'private',
    services:[{title:'Hidden',active:false},{title:'Example',isSample:true},{title:'Call',priceType:'free'}],
    videos:[{videoId:'starter_v1',duration:'3:20'}],
    customQa:[{q:'Videos?',a:'Watch the video'}],
    noResults:true,resultsList:[{outcome:'Hidden'}]
  });
  assert.deepEqual(page.services.map(s=>s.title),['Call']);
  for(const key of ['email','leads','password']) assert.ok(!(key in page));
  for(const key of ['videos','customQa','resultsList','guarantees','processSteps']) assert.deepEqual(page[key],[]);
  assert.equal(ProfilePolicy.youtube('https://example.org/?v=abcdefghijk'),'');
  assert.equal(ProfilePolicy.youtube('https://youtu.be/abcdefghijk?t=1'),'abcdefghijk');
});

test('two accounts, anonymous page, lead ownership and visit deduplication',async t=>{
  const app=express();
  let now=Date.now(),verify;
  const orders=[];
  const api=createApi(':memory:',{clock:()=>now,payments:{
    onVerified:fn=>{verify=fn;},
    createCheckout:order=>{orders.push(order);return 'https://checkout.example.test/';}
  }});
  app.use('/api',api);
  t.after(()=>api.close());
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>server.close());
  function browser(){
    const jar=new Map();
    return async(path,method='GET',body={},status=200)=>{
      const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{
        method,headers:{'X-Enpage':'1','content-type':'application/json',cookie:[...jar.values()].join('; ')},
        body:method==='GET'?undefined:JSON.stringify(body)
      });
      for(const line of res.headers.getSetCookie()) jar.set(line.split('=')[0],line.split(';')[0]);
      assert.equal(res.status,status,method+' '+path);
      return status===200?res.json():null;
    };
  }
  const a=browser(),b=browser(),guest=browser();
  const content={approved:true,profile:{name:'Studio',email:'private@example.test',leads:[{}]}};
  await guest('owner','GET',{},401);
  await guest('owner/studio','PUT',content,401);
  for(const [request,email] of [[a,'a@example.test'],[b,'b@example.test']]){
    const username=request===a?'studio':'other';
    await request('account','POST',{register:true,email,username,password:'test-account-123',paid:true});
    await request('owner','GET',{},403);
    await request('owner/'+username,'PUT',content,403);
    await request('checkout','POST',{plan:'starter',details:{username}},400);
    await request('checkout','POST',{plan:'starter',details:{username,name:'Studio',role:'Teacher',country:'IN',headline:'Learning'}});
    const order=orders.at(-1);
    assert.equal(verify({...order,checkout:'invalid'}),false);
    assert.equal(verify(order),true);
    assert.equal(verify(order),false);
  }
  await guest('account','POST',{register:true,username:'studio',email:'guest@example.test',password:'test-account-123'},409);
  await guest('account','POST',{register:true,username:'Studio',email:'guest@example.test',password:'test-account-123'},400);
  await guest('public/studio','GET',{},404);
  await a('owner/studio','PUT',{...content,approved:false},400);
  await a('owner/studio','PUT',content);
  await b('owner/studio','PUT',content,409);
  await b('owner/studio','DELETE',{},404);
  const page=await guest('public/studio');
  assert.equal(page.name,'Studio');
  assert.equal(page.email,undefined);
  await a('public/studio/visit','POST');
  await guest('public/studio/visit','POST');
  await guest('public/studio/visit','POST');
  await guest('public/studio/lead','POST',{name:'Test',email:'visit@example.test',phone:'000000000'});
  const {analytics,leads}=await a('owner');
  assert.equal(analytics.totalViews,2);
  assert.equal(analytics.uniqueSessionViews,1);
  assert.equal((await b('owner')).leads.length,0);
  await b('owner/lead/'+leads[0].id,'POST',{status:'contacted'},404);
  await a('owner/lead/'+leads[0].id,'POST',{status:'contacted'});
  await a('owner/studio','DELETE');
  await guest('public/studio','GET',{},404);
  const unpaid=browser();
  const signup={register:true,email:'new@example.test',username:'released',password:'test-account-123'};
  const original=await unpaid('account','POST',signup);
  now+=7*86400000-1;
  await guest('account','POST',signup,409);
  now++;
  const replacement=await guest('account','POST',signup);
  assert.notEqual(original.id,replacement.id);
  await guest('account','POST',{...signup,email:'new2@example.test',username:'studio'},409);
  await a('account','POST',{email:'a@example.test',password:'test-account-123'});
  assert.equal((await a('owner')).paid,true);
  await a('logout','POST');
  await a('owner/studio','PUT',content,401);
});

test('setup details survive projection, including programs with no listed price',()=>{
  const draft={name:'Studio',program:'Studio sessions',priceType:'fixed',duration:'One hour',
    botHours:'Monday mornings',location:'Hyderabad',extra:'Owner only',email:'private@example.test',
    portfolioItems:[{title:'Design',summary:'Layout study'}],faqs:[{q:'Where?',a:'Online'}]};
  const page=ProfilePolicy.project(draft);
  assert.equal(page.services[0].priceType,'unlisted');
  assert.equal(page.services[0].duration,'One hour');
  assert.equal(page.botHours,draft.botHours);
  assert.equal(page.location,draft.location);
  assert.equal(page.extra,undefined);
  assert.equal(page.email,undefined);
  assert.deepEqual(ProfilePolicy.project(page),page);
  assert.equal(ProfilePolicy.project({...draft,primaryRemoved:true}).services.length,0);
});

import '../assets/creator-tools.js';
test('assistant answers from one projected profile and respects explicit contact fields',()=>{
  const first=CreatorTools.assistant({
    email:'private@example.test',phoneNumber:'9922222222',publicEmail:'work@example.test',
    services:[{title:'Private draft',active:false,priceType:'custom'},{title:'Yoga',priceType:'free'}],
    faqs:[{q:'Where is the class?',a:'Online'}],botPaymentInfo:'Ask before signing up.'
  },s=>s.priceType);
  const other=CreatorTools.assistant({name:'Two'},()=> 'unknown');
  assert.equal(first('contact'), 'work@example.test');
  assert.equal(first('Where is the class?'),'Online');
  assert.match(first('services?'),/Yoga/);
  assert.doesNotMatch(first('services?'),/draft/);
  assert.equal(first('Refunds?'),'Ask before signing up.');
  assert.doesNotMatch(other('where is the class?'),/Online|Yoga|work@/);
});

test('manual UPI review gates access, preserves timely submissions and releases rejected accounts',async t=>{
  const app=express();
  let now=Date.now();
  const admin={email:'review@example.test',password:'test-review-pass'};
  const api=createApi(':memory:',{clock:()=>now,manual:{...admin,vpa:'test@bank',payee:'Test Payee'}});
  app.use('/api',api);
  t.after(()=>api.close());
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>server.close());
  function browser(){
    const jar=new Map();
    return async(path,method='GET',body={},status=200)=>{
      const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{
        method,headers:{'X-Enpage':'1','content-type':'application/json',cookie:[...jar.values()].join('; ')},
        body:method==='GET'?undefined:JSON.stringify(body)
      });
      for(const line of res.headers.getSetCookie()) jar.set(line.split('=')[0],line.split(';')[0]);
      assert.equal(res.status,status,method+' '+path);
      return status===200?res.json():null;
    };
  }
  const a=browser(),b=browser(),guest=browser();

  const credentials={email:'user@example.test',username:'learner',password:'test-user-pass',register:true};
  const details={username:'learner',name:'Learner',role:'Teacher',country:'IN',headline:'Lessons'};
  const payload={plan:'starter',method:'upi',details};
  await a('account','POST',credentials);
  const deadline=(await a('session')).expires;
  assert.equal(deadline,now+7*86400000);
  await a('admin/reviews','GET',{},401);
  await b('admin/login','POST',{...admin,password:'incorrect'},401);
  await b('admin/login','POST',admin);
  const quote=await a('checkout','POST',payload);
  assert.equal(quote.amount,19160);
  const receipt={id:quote.id,name:details.name,phone:'+91 9876543210',utr:'012345678901'};
  await guest('upi/submit','POST',receipt,401);
  await a('upi/submit','POST',{...receipt,utr:'12'},400);
  await a('upi/submit','POST',receipt);
  await a('upi/submit','POST',receipt,409);
  await a('admin/review','POST',{id:quote.id,decision:'approve'},401);
  await a('owner','GET',{},403);
  now=deadline+1000;
  assert.equal((await a('session')).reviewPending,true);
  const {rows}=await b('admin/reviews');
  assert.equal(rows[0].email,credentials.email);
  assert.equal(rows[0].utr,receipt.utr);
  await b('admin/review','POST',{id:quote.id,decision:'approve'});
  await b('admin/review','POST',{id:quote.id,decision:'reject'},409);
  assert.equal((await a('session')).paid,true);
  await a('owner');
  const other={...credentials,email:'second@example.test',username:'second'};
  await guest('account','POST',other);
  const second=await guest('checkout','POST',{...payload,details:{...details,username:other.username}});
  await guest('upi/submit','POST',{...receipt,id:second.id},409);
  await guest('upi/submit','POST',{...receipt,id:second.id,utr:'112345678901'});
  await b('admin/review','POST',{id:second.id,decision:'reject'});
  now+=7*86400000;
  await guest('session','GET',{},401);
  await guest('account','POST',other);
  assert.equal((await a('session')).paid,true);
  await b('admin/logout','POST');
  await b('admin/reviews','GET',{},401);
});

test('multi-admin login, Google ID token login/reset, and 7-day PII receipt purge',async t=>{
  const app=express();
  let now=Date.now();
  const api=createApi(':memory:',{clock:()=>now,manual:{
    email:'saimohan5942@gmail.com',
    emails:['saimohan5942@gmail.com','saimohan5542@gmail.com'],
    password:'TestPass9',
    vpa:'test@bank',
    payee:'Test Payee',
    firebaseProjectId:'enpage-database',
    verifyIdToken:async tok=>{
      if(tok==='admin2-google') return {uid:'g2',email:'saimohan5542@gmail.com',emailVerified:true};
      if(tok==='unverified-admin') return {uid:'g2',email:'saimohan5542@gmail.com',emailVerified:false};
      if(tok==='stranger') return {uid:'g3',email:'other@example.test',emailVerified:true};
      return null;
    }
  }});
  app.use('/api',api);
  t.after(()=>api.close());
  const server=app.listen(0,'127.0.0.1');
  await new Promise(resolve=>server.once('listening',resolve));
  t.after(()=>server.close());
  function browser(){
    const jar=new Map();
    return async(path,method='GET',body={},status=200)=>{
      const res=await fetch('http://127.0.0.1:'+server.address().port+'/api/'+path,{
        method,headers:{'X-Enpage':'1','content-type':'application/json',cookie:[...jar.values()].join('; ')},
        body:method==='GET'?undefined:JSON.stringify(body)
      });
      for(const line of res.headers.getSetCookie()) jar.set(line.split('=')[0],line.split(';')[0]);
      assert.equal(res.status,status,method+' '+path);
      return status===200?res.json():null;
    };
  }
  const admin1=browser(),admin2=browser(),guest=browser();
  const st=await guest('status');
  assert.equal(st.checkout,true);
  assert.equal(st.manual,true);

  const httpsLoginRes=await fetch('http://127.0.0.1:'+server.address().port+'/api/admin/login',{
    method:'POST',
    headers:{'X-Enpage':'1','content-type':'application/json','origin':'https://preview.example.run.app'},
    body:JSON.stringify({email:'saimohan5942@gmail.com',password:'TestPass9'})
  });
  assert.equal(httpsLoginRes.status,200);
  const httpsCookie=httpsLoginRes.headers.getSetCookie().join('; ');
  assert.match(httpsCookie,/HttpOnly/i);
  assert.match(httpsCookie,/Secure/i);
  assert.match(httpsCookie,/SameSite=None/i);
  assert.match(httpsCookie,/Partitioned/i);

  await admin1('admin/login','POST',{email:'saimohan5942@gmail.com',password:'TestPass9'});
  assert.equal((await admin1('admin/session')).email,'saimohan5942@gmail.com');

  await admin2('admin/login','POST',{google:true,idToken:'unverified-admin'},401);
  await admin2('admin/login','POST',{google:true,idToken:'stranger'},401);
  await admin2('admin/login','POST',{google:true,idToken:'admin2-google'});
  assert.equal((await admin2('admin/session')).email,'saimohan5542@gmail.com');

  await admin2('admin/reset','POST',{email:'saimohan5942@gmail.com',newPassword:'UpdatedPass12',idToken:'admin2-google'});
  await admin1('admin/logout','POST');
  await admin1('admin/login','POST',{email:'saimohan5942@gmail.com',password:'TestPass9'},401);
  await admin1('admin/login','POST',{email:'saimohan5942@gmail.com',password:'UpdatedPass12'});

  const userSignup={email:'expireme@example.test',username:'expireme',password:'test-user-pass',register:true};
  const details={username:'expireme',name:'Expire Me',role:'Teacher',country:'IN',headline:'Lessons'};
  await guest('account','POST',userSignup);
  const quote=await guest('checkout','POST',{plan:'starter',method:'upi',details});
  await guest('upi/submit','POST',{id:quote.id,name:'Expire Me',phone:'+91 9876543210',utr:'999888777666'});
  await admin2('admin/review','POST',{id:quote.id,decision:'reject'});

  now+=7*86400000;
  const purged=await admin2('admin/purge','POST',{});
  assert.equal(purged.removed,1);
  const {rows}=await admin2('admin/reviews');
  assert.equal(rows.some(r=>r.email==='expireme@example.test'),false);

  const fresh=browser();
  await fresh('account','POST',{...userSignup,email:'reuse@example.test',username:'reusecheck'});
  const q2=await fresh('checkout','POST',{plan:'starter',method:'upi',details:{...details,username:'reusecheck'}});
  await fresh('upi/submit','POST',{id:q2.id,name:'Reuse',phone:'+91 9876543210',utr:'999888777666'},409);
});

