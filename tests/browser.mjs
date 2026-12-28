import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']});
import express from 'express';
import {createApi} from '../api.js';
import {fileURLToPath} from 'node:url';
let verify,order;
const api=createApi(':memory:',{payments:{
  methods:["upi","card"],
  onVerified:fn=>{verify=fn;},
  createCheckout:o=>{order=o;return 'https://checkout.example.test/';}
}});
const app=express();
app.use('/api',api);
app.get('/creator/:slug',(req,res)=>res.sendFile(fileURLToPath(new URL('../creator/index.html',import.meta.url))));
app.use(express.static(fileURLToPath(new URL('../',import.meta.url)),{index:'index.html'}));
const server=app.listen(0,'127.0.0.1');
await new Promise(done=>server.once('listening',done));
const baseURL='http://127.0.0.1:'+server.address().port;
const context=await browser.newContext({baseURL,viewport:{width:1024,height:576}});
const page=await context.newPage();
page.setDefaultTimeout(50000);
const errors=[];
page.on('pageerror',error=>{console.error(error);errors.push(error.message)});
await context.route('**/*',r=>r.request().url().startsWith(baseURL)?r.continue():r.abort());
try{
  for(const path of ['/','/features/','/pricing/','/faq/','/privacy/','/terms/','/contact/','/how-it-works/','/demo/#services']){
    await page.goto(path);
    await page.locator('h1').first().waitFor();
    assert.equal(await page.locator('h1').count(),1,path);
  }
  for(const [code,price,dial] of [['USD','$499','+1'],['INR','₹41,920','+91']]){
    await page.locator('.head-selects select').nth(1).evaluate((el,code)=>{
      el.value=code;
      el.dispatchEvent(new Event('change',{bubbles:true}));
    },code);
    assert.ok((await page.locator('.pf-svc-price').first().innerText()).includes(price));
    await page.locator('.pf-ask-btn').first().click();
    assert.ok((await page.locator('.pf-modal').last().innerText()).includes(price));
    await page.locator('#sdBuyBtn').click();
    await page.locator('#coDial').waitFor();
    assert.equal(await page.locator('#coDial').inputValue(),dial);
    assert.ok((await page.locator('.pf-co-total').last().innerText()).includes(price));
    await page.keyboard.press('Escape');
    await page.locator('.pf-modal').first().waitFor({state:'detached'});
  }
  await page.locator('#chatBtn').click();
  await page.locator('#chat .quick button').first().click();
  await page.getByText(/Current offers/).waitFor();
  assert.ok((await page.locator('.chat-head').boundingBox()).y>=0);
  await page.keyboard.press('Escape');
  await page.goto('/signin/#up');
  await page.fill('#cname','Test Studio');
  await page.fill('#signupUsername','test-studio');
  await page.fill('#email','test@example.test');
  await page.fill('#pass','test-account-123');
  await page.locator('#authForm button[type=submit]').click();
  await page.waitForURL('**/dashboard/');
  await page.waitForSelector('#step1');
  await page.selectOption('#roleSelect','Yoga Instructor');
  for(let i=2;i<=5;i++){
    await page.click('#wizNextBtn');
    await page.waitForSelector('#step'+i);
  }
  assert.equal(await page.locator('#epShare').count(),0);
  await page.route('https://checkout.example.test/**',r=>r.fulfill({contentType:'text/html',body:'Hosted checkout'}));
  await page.click('[data-plan-pick=starter]');
  await page.check('#methodOptions input[value=card]');
  await page.click('#payPublishBtn');
  await page.waitForURL('https://checkout.example.test/');
  assert.equal(order.method,'card');
  assert.equal(order.plan,'starter');
  await page.goto('/dashboard/?success=true');
  await page.waitForSelector('#step5');
  assert.equal(await page.locator('#epShare').count(),0);
  assert.equal(await page.innerText('#paymentBadge'),'Awaiting confirmation');
  assert.ok(verify(order));
  await page.waitForSelector('#epShare');
  assert.equal(await page.isVisible('#wizardWorkspace'),false);
  assert.equal(await page.locator('#modeSetupBtn,#dbEditStepsBtn').count(),0);
  await page.click('#dbPvEditProfile');
  await page.fill('#peEmail','studio@example.test');
  await page.fill('#pePhone','+91 9876543210');
  await page.click('.pf-modal form button[type=submit]');
  await page.waitForSelector('.pf-modal',{state:'detached'});
  await page.click('#editAnswers');
  await page.fill('#answer-botSchedule','By appointment');
  await page.click('.pf-modal form button[type=submit]');
  await page.waitForSelector('.pf-modal',{state:'detached'});
  await page.evaluate(async()=>{
    await EnpageStore.saveCreator('test-studio',{about:'Creative studio for teams',botIdeal:'Product teams',
      botHours:'Weekdays',botIncluded:'Design notes',services:[{id:'workshop',title:'Design workshop',priceType:'custom'}],
      credentials:[{label:'Design studies'}],resultsList:[{client:'Fixture client',outcome:'Fixture outcome'}],
      faqs:[{q:'Where?',a:'Online'}],portfolioItems:[{id:'work',title:'Workshop journal',summary:'Planning notes'}]});
    await window.__enpageRenderLiveWorkspace();
  });
  await page.locator('[data-db-tab=overview]').click();
  await page.check('#approveContent');
  await page.click('#approvePage');
  await page.locator('#dbShareInput').waitFor();
  const url=await page.inputValue('#dbShareInput');
  assert.equal(url,baseURL+'/creator/test-studio');
  const guest=await browser.newPage({viewport:{width:375,height:667}});
  await guest.goto(url);
  await guest.locator('.pf-hero h1').waitFor();
  assert.equal(await guest.locator('[data-play-vid],.pf-owner-bar,.pf-owner-sec-btn').count(),0);
  for(const text of ['Creative studio for teams','Product teams','Weekdays','Design notes','Design workshop','Design studies','Fixture outcome','Where?','Workshop journal']){
    assert.ok((await guest.innerText('#creatorRoot')).includes(text),text);
  }
  await guest.locator('.pf-hero-actions a[href="#services"]').click();
  assert.equal(guest.url(),url+'#services');
  assert.match(await guest.innerText('#book'),/studio@example.test/);
  assert.match(await guest.innerText('#book'),/9876543210/);
  assert.equal(await guest.locator('#epShare,#dashboardHelp').count(),0);
  assert.match(await guest.evaluate(()=>window.__enpageChatReply('Schedule')),/By appointment/);
  await page.goto('/dashboard/#setup');
  await page.locator('#epShare').waitFor();
  assert.equal(await page.isVisible('#wizardWorkspace'),false);
  assert.deepEqual(errors,[]);
}finally{await browser.close();server.close();api.close()}
