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
  assert.equal(quote.amount,16498);
  assert.equal(quote.currency,'INR');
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

test('geo round pricing and plan feature projection limits Launch vs Complete vs Growth',()=>{
  // Fixed market-round INR & USD quotes (no FX conversion for plans)
  const inLaunch=ProfilePolicy.quotePlan('starter',{country:'IN',billingOption:'monthly'});
  assert.equal(inLaunch.currency,'INR');
  assert.equal(inLaunch.setup,14999);
  assert.equal(inLaunch.monthly,1499);
  assert.equal(inLaunch.dueToday,16498);
  assert.equal(inLaunch.firstYearTotal,32987);

  const usComplete=ProfilePolicy.quotePlan('complete',{country:'US',billingOption:'monthly'});
  assert.equal(usComplete.currency,'USD');
  assert.equal(usComplete.setup,599);
  assert.equal(usComplete.dueToday,648);
  assert.equal(usComplete.firstYearTotal,1187);

  const inAnnualFallback=ProfilePolicy.quotePlan('complete',{market:'IN',billingOption:'annual'});
  assert.equal(inAnnualFallback.billingOption,'monthly');
  assert.equal(inAnnualFallback.dueToday,32498);

  const inSplit=ProfilePolicy.quotePlan('complete',{market:'IN',billingOption:'split50'});
  assert.equal(inSplit.dueToday,15000);
  assert.equal(inSplit.remainingAtLaunch,17498);

  const usFounding=ProfilePolicy.quotePlan('complete',{market:'INTL',billingOption:'founding'});
  assert.equal(usFounding.dueToday,438);
  assert.equal(usFounding.firstYearTotal,867);

  const richDraft={
    name:'Ananya Rao',
    headline:'Career Coach',
    about:'Helping professionals transition smoothly.',
    calendar:'https://calendly.com/ananya/intro',
    services:[
      {id:'svc_1',title:'1:1 Coaching',priceType:'fixed',priceAmount:5000,currency:'INR'},
      {id:'svc_2',title:'Resume Intensive',priceType:'fixed',priceAmount:2500,currency:'INR'},
      {id:'svc_3',title:'Mock Interview',priceType:'fixed',priceAmount:1500,currency:'INR'},
      {id:'svc_4',title:'Salary Negotiation',priceType:'fixed',priceAmount:3000,currency:'INR'}
    ],
    videos:[{id:'v1',title:'Intro',youtubeUrl:'https://youtu.be/abcdefghijk',featured:true}],
    portfolioItems:[{id:'p1',title:'Product Lead Offer',summary:'Landed role in 6 weeks'}],
    credentials:[{label:'ICF PCC',detail:'Accredited Coach'}],
    processSteps:[{step:'1',title:'Audit',detail:'Review resume & goals'}],
    guarantees:[{title:'Clear Roadmap',detail:'Written plan after call'}],
    resultsList:[{client:'Client A',timeframe:'6 weeks',outcome:'Senior PM offer'}],
    guides:[{title:'Interview Prep',summary:'STAR framework',steps:'List 5 stories',tip:'Keep under 2 mins'}],
    faqs:[{q:'Where are calls?',a:'On Zoom.'},{q:'Do you have a video?',a:'Watch my YouTube walkthrough.'}]
  };

  assert.equal(ProfilePolicy.allows('starter','multiService'),true);
  assert.equal(ProfilePolicy.planLimits('starter').maxServices,3);
  assert.equal(ProfilePolicy.allows('starter','calendarBooking'),false);
  assert.equal(ProfilePolicy.allows('starter','videos'),false);
  assert.equal(ProfilePolicy.allows('complete','calendarBooking'),true);
  assert.equal(ProfilePolicy.allows('complete','videos'),true);
  assert.equal(ProfilePolicy.allows('complete','customDomain'),false);
  assert.equal(ProfilePolicy.allows('growth','customDomain'),true);
  assert.equal(ProfilePolicy.allows('growth','secondPage'),true);
  assert.equal(ProfilePolicy.allows('growth','growthConcierge'),true);
  assert.equal(ProfilePolicy.requiredPlanFor('videos'),'complete');
  assert.equal(ProfilePolicy.requiredPlanFor('calendarBooking'),'complete');
  assert.equal(ProfilePolicy.requiredPlanFor('customDomain'),'growth');
  assert.equal(ProfilePolicy.upgradeDiff('starter','complete').setupUsd,300);
  assert.equal(ProfilePolicy.upgradeDiff('starter','complete').inrSetup,15000);

  const starterOut=ProfilePolicy.project(richDraft,'starter');
  assert.equal(starterOut.plan,'starter');
  assert.equal(starterOut.services.length,3);
  assert.deepEqual(starterOut.services.map(s=>s.title),['1:1 Coaching','Resume Intensive','Mock Interview']);
  assert.equal(starterOut.calendar,undefined);
  assert.deepEqual(starterOut.videos,[]);
  assert.deepEqual(starterOut.portfolioItems,[]);
  assert.deepEqual(starterOut.credentials,[]);
  assert.deepEqual(starterOut.processSteps,[]);
  assert.deepEqual(starterOut.guarantees,[]);
  assert.deepEqual(starterOut.resultsList,[]);
  assert.deepEqual(starterOut.guides,[]);
  assert.deepEqual(starterOut.customQa,[{q:'Where are calls?',a:'On Zoom.'}]);

  const completeOut=ProfilePolicy.project(richDraft,'complete');
  assert.equal(completeOut.plan,'complete');
  assert.equal(completeOut.services.length,4);
  assert.equal(completeOut.calendar,'https://calendly.com/ananya/intro');
  assert.equal(completeOut.videos.length,1);
  assert.equal(completeOut.portfolioItems.length,1);
  assert.equal(completeOut.credentials.length,1);
  assert.equal(completeOut.processSteps.length,1);
  assert.equal(completeOut.guarantees.length,1);
  assert.equal(completeOut.resultsList.length,1);
  assert.equal(completeOut.guides.length,1);
  assert.equal(completeOut.customQa.length,2);

  const growthOut=ProfilePolicy.project(richDraft,'growth');
  assert.equal(growthOut.plan,'growth');
  assert.equal(growthOut.services.length,4);
  assert.equal(growthOut.videos.length,1);
});

test('server API enforces paid plan boundaries and allows admin plan upgrade',async t=>{
  const app=express();
  let now=Date.now();
  const admin={email:'admin@example.test',password:'test-admin-pass'};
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
  const user=browser(),reviewer=browser(),guest=browser();
  const creds={register:true,email:'planuser@example.test',username:'planuser',password:'test-user-123'};
  const details={username:'planuser',name:'Plan User',role:'Teacher',country:'IN',headline:'Lessons'};
  await user('account','POST',creds);
  const quote=await user('checkout','POST',{plan:'starter',method:'upi',details});
  await user('upi/submit','POST',{id:quote.id,name:'Plan User',phone:'+91 9876543210',utr:'123456789012'});
  await reviewer('admin/login','POST',admin);
  await reviewer('admin/review','POST',{id:quote.id,decision:'approve'});

  const sess=await user('session');
  assert.equal(sess.paid,true);
  assert.equal(sess.plan,'starter');

  const richPublish={
    approved:true,
    profile:{
      name:'Plan User',
      headline:'Lessons',
      calendar:'https://calendly.com/planuser/intro',
      services:[
        {id:'s1',title:'First Call',priceType:'fixed',priceAmount:1500,currency:'INR'},
        {id:'s2',title:'Second Package',priceType:'fixed',priceAmount:3000,currency:'INR'},
        {id:'s3',title:'Third Package',priceType:'fixed',priceAmount:4500,currency:'INR'},
        {id:'s4',title:'Fourth Package',priceType:'fixed',priceAmount:6000,currency:'INR'}
      ],
      videos:[{id:'v1',title:'Intro',youtubeUrl:'https://youtu.be/abcdefghijk',featured:true}],
      portfolioItems:[{id:'p1',title:'Case Study',summary:'Results'}],
      credentials:[{label:'Certified',detail:'2024'}],
      processSteps:[{step:'1',title:'Step 1',detail:'Start'}],
      guarantees:[{title:'Guarantee',detail:'Refunds'}],
      resultsList:[{client:'Client',timeframe:'2w',outcome:'Done'}],
      guides:[{title:'Guide',summary:'Summary',steps:'Step 1'}]
    }
  };

  // Launch account saves rich payload -> server caps at 3 programs and strips disallowed tiers cleanly
  const putRes=await user('owner/planuser','PUT',richPublish);
  assert.equal(putRes.plan,'starter');

  const pubStarter=await guest('public/planuser');
  assert.equal(pubStarter.plan,'starter');
  assert.equal(pubStarter.services.length,3);
  assert.deepEqual(pubStarter.services.map(s=>s.title),['First Call','Second Package','Third Package']);
  assert.equal(pubStarter.calendar,undefined);
  assert.deepEqual(pubStarter.videos,[]);
  assert.deepEqual(pubStarter.portfolioItems,[]);
  assert.deepEqual(pubStarter.credentials,[]);
  assert.deepEqual(pubStarter.resultsList,[]);

  // Admin rejects invalid plan or unpaid account upgrade
  await reviewer('admin/upgrade-plan','POST',{owner:sess.id,plan:'invalid'},400);
  await guest('admin/upgrade-plan','POST',{owner:sess.id,plan:'growth'},401);

  // Admin upgrades paid Launch account to Complete, then Growth
  const upComplete=await reviewer('admin/upgrade-plan','POST',{owner:sess.id,plan:'complete'});
  assert.equal(upComplete.plan,'complete');
  assert.equal((await user('owner')).plan,'complete');

  const putComplete=await user('owner/planuser','PUT',richPublish);
  assert.equal(putComplete.plan,'complete');
  const pubComplete=await guest('public/planuser');
  assert.equal(pubComplete.plan,'complete');
  assert.equal(pubComplete.services.length,4);
  assert.equal(pubComplete.calendar,'https://calendly.com/planuser/intro');
  assert.equal(pubComplete.videos.length,1);
  assert.equal(pubComplete.portfolioItems.length,1);

  const upGrowth=await reviewer('admin/upgrade-plan','POST',{owner:sess.id,plan:'growth'});
  assert.equal(upGrowth.plan,'growth');
  assert.equal((await user('session')).plan,'growth');
});
