// Local emulators only. Never use real accounts or transfer money in this test.
import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import express from 'express';
import {readFileSync} from 'node:fs';
import {build} from 'esbuild';
if(!process.env.FIRESTORE_EMULATOR_HOST||!process.env.FIREBASE_AUTH_EMULATOR_HOST) throw Error('Start Firebase emulators');
const app=express();
const code=readFileSync('assets/firebase-db.js','utf8')
  .replace(/import\(`\$\{CDN_BASE\}\/firebase-(\w+).js`\)/g,"import('firebase/$1')")
  .replace('const db = getFirestore(app, config.firestoreDatabaseId);',`
    const db=getFirestore(app);
    authMod.connectAuthEmulator(auth,'http://127.0.0.1:9099',{disableWarnings:true});
    fsMod.connectFirestoreEmulator(db,'127.0.0.1',8080);
    window.dbTest={fsMod,db};
  `);
const {outputFiles}=await build({stdin:{contents:code,resolveDir:process.cwd()},bundle:true,format:'esm',write:false});
app.get('/assets/firebase-db.js',(req,res)=>res.type('js').send(outputFiles[0].text));
app.get('/firebase-applet-config.json',(req,res)=>res.json({apiKey:'demo-key',projectId:'demo-enpage',firestoreDatabaseId:'(default)',appId:'demo-id'}));
app.use(express.static('.'));
const server=app.listen(0,'127.0.0.1');
await new Promise(resolve=>server.once('listening',resolve));
const baseURL='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({args:['--no-sandbox']});
async function open(){
 const p=await browser.newPage({baseURL,viewport:{width:375,height:760},serviceWorkers:'block'});
 p.setDefaultTimeout(14000);
 await p.route('**/*',r=>r.request().url().startsWith('http://127.0.0.1:')?r.continue():r.abort());
 p.on('pageerror',e=>console.log(e.message));
 p.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,300));});
 return p;
}
const password='emulator-only-pass',adminEmail='saimohan5942@gmail.com',email='customer@example.test';
for(const id of [adminEmail,email]){
 const r=await fetch('http://127.0.0.1:9099/identitytoolkit.googleapis.com/v1/projects/demo-enpage/accounts',{method:'POST',headers:{authorization:'Bearer owner','Content-Type':'application/json'},body:JSON.stringify({email:id,password,emailVerified:true})});
 if(!r.ok)throw Error(await r.text());
}
const admin=await open(),p=await open();
try{
 await admin.goto('/admin/');
 admin.on('response',r=>{if(r.status()>=400)console.log('Admin response',new URL(r.url()).pathname,r.status());});
 await admin.waitForSelector('#googleAdmin');
 await admin.fill('#adminMail',adminEmail);
 await admin.fill('#adminPass',password);
 await admin.click('#adminLogin button[type=submit]');
 await admin.waitForSelector('#panel');
 await p.goto('/');
 assert.equal(await p.locator('.journey li').count(),3);
 assert.ok(await p.evaluate(()=>document.documentElement.scrollWidth<=innerWidth));
 await p.goto('/signin/');
 await p.fill('#email',email);
 await p.fill('#pass',password);
 await p.click('#authForm button[type=submit]');
 await p.waitForSelector('#payClock');
 await admin.getByText(email).waitFor();
 assert.ok((await admin.innerText('#requests')).includes('password'));
 await p.selectOption('#roleSelect','Yoga Instructor');
 for(let i=2;i<=5;i++){await p.click('#wizNextBtn');await p.waitForSelector('#step'+i);}
 await p.click('[data-plan-pick=starter]');
 await p.click('#payPublishBtn');
 await p.waitForFunction(()=>document.querySelector('#upiQR svg') || document.querySelector('#paymentNotice').textContent.includes('could not'));
 if(!await p.locator('#upiQR svg').count())throw Error('Quote failed');
 await p.waitForSelector('#upiQR svg');
 const uri=new URL(await p.getAttribute('#upiLink','href'));
 assert.equal(uri.searchParams.get('am'),'19160.00');
 assert.equal(uri.searchParams.get('pa'),'7093320572@kotakbank');
 await p.fill('#upiPhone','+91 9876543210');
 await p.fill('#upiReference','123456789012');
 await p.click('#sendReference');
 await p.waitForSelector('#reviewHold');
 assert.equal(await p.evaluate(async()=>{
   const {db,fsMod:f}=window.dbTest;
   const uid=window.EnpageFirebase.currentUser().uid;
   const actions=[f.getDocs(f.collection(db,'manualPayments')),f.getDocs(f.collection(db,'users')),f.updateDoc(f.doc(db,'manualPayments',uid),{state:'approved',reviewed:f.serverTimestamp()})];
   return (await Promise.allSettled(actions)).every(r=>r.reason?.code==='permission-denied');
 }),true);
 await admin.getByText('123456789012').waitFor();
 admin.on('dialog',d=>d.accept());
 await admin.getByText('Reject reference').click();
 await p.waitForSelector('#step5');
 await p.click('#payPublishBtn');
 await p.waitForSelector('#upiQR svg');
 await p.fill('#upiPhone','+91 9876543210');
 await p.fill('#upiReference','123456789012');
 await p.click('#sendReference');
 await p.waitForFunction(()=>document.querySelector('#paymentNotice').textContent.includes('Could not submit'));
 await p.fill('#upiReference','123456789013');
 await p.click('#sendReference');
 await p.waitForSelector('#reviewHold');
 await admin.getByText('123456789013').waitFor();
 await admin.getByText('Previous references (1)').waitFor();
 await admin.getByText('Approve payment').click();
 await p.waitForSelector('#epShare');
 await p.evaluate(async()=>{const fb=window.EnpageFirebase; const u=window.enpageReservedSlug;await fb.publishCreator(u,await fb.getCreatorForOwner(u));});
 const guest=await open();
 await guest.goto('/creator/?u=customer');
 await guest.waitForSelector('.ep-public h1');
 console.log('Firebase admin login, private records, unpaid onboarding, UPI and approval passed');
} catch(e){
 for(const page of [admin,p]) console.log((await page.innerText('body')).slice(0,650),await page.locator('#paymentNotice').allTextContents());
 throw e;
} finally{await browser.close();server.close();}
