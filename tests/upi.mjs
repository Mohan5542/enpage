import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import express from 'express';
import {createApi} from '../api.js';
import {fileURLToPath} from 'node:url';
const api=createApi(':memory:',{manual:{email:'admin@example.test',password:'test-review-pass',vpa:'test@bank',payee:'Test Payee'}});
const app=express();
app.use('/api',api);
app.use(express.static(fileURLToPath(new URL('../',import.meta.url))));
const server=app.listen(0,'127.0.0.1');
await new Promise(done=>server.once('listening',done));
const baseURL='http://127.0.0.1:'+server.address().port;
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']});
const errors=[];
async function open(){
  const page=await browser.newPage({baseURL,viewport:{width:375,height:760}});
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(baseURL)?r.continue():r.abort());
  return page;
}
try{
  const page=await open();
  await page.goto('/signin/#up');
  assert.equal(await page.locator('#expiryWarning').count(),0);
  assert.equal(await page.isVisible('#localInfo'),false);
  await page.fill('#cname','Test Studio');
  await page.fill('#signupUsername','test-studio');
  await page.fill('#email','test@example.test');
  await page.fill('#pass','test-account-123');
  await page.locator('#authForm button[type=submit]').click();
  await page.waitForSelector('#payClock');
  const first=await page.innerText('#payClock');
  await page.waitForFunction(old=>document.querySelector('#payClock').textContent!==old,first);
  await page.selectOption('#roleSelect','Yoga Instructor');
  for(let i=2;i<=5;i++){
    await page.click('#wizNextBtn');
    await page.waitForSelector('#step'+i);
  }
  await page.click('[data-plan-pick=starter]');
  await page.click('#payPublishBtn');
  await page.waitForSelector('#upiQR svg');
  const uri=new URL(await page.getAttribute('#upiLink','href'));
  assert.equal(uri.searchParams.get('pa'),'test@bank');
  assert.equal(uri.searchParams.get('am'),'19160.00');
  assert.equal(uri.searchParams.get('cu'),'INR');
  assert.ok(!(await page.innerText('#upiBox')).includes('test@bank'));
  await page.fill('#upiPhone','+91 9876543210');
  await page.fill('#upiReference','123456789012');
  await page.click('#sendReference');
  await page.waitForSelector('#reviewHold');
  assert.equal(await page.isVisible('#liveWorkspace'),false);
  const admin=await open();
  admin.on('console',m=>{if(m.type()==='error')console.log(m.text().slice(0,240))});
  await admin.goto('/');
  await admin.click('.ep-admin-link');
  await admin.fill('#adminMail','admin@example.test');
  await admin.fill('#adminPass','test-review-pass');
  await admin.click('#adminLogin button[type=submit]');
  await admin.getByText('123456789012').waitFor();
  admin.on('dialog',dialog=>dialog.accept());
  await admin.getByText('Approve payment').click();
  await admin.getByText(/Test Studio · approved/).waitFor();
  await page.waitForSelector('#epShare');
  assert.equal(await page.isVisible('#accessNotice'),false);
  assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();api.close();}
