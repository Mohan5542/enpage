import {chromium} from 'playwright';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']});
const baseURL=process.env.BASE_URL || 'http://localhost:3000';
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
  await page.waitForSelector('#epShare');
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
  await page.goto('/signin/?plan=starter#up');
  await page.locator('#step5').waitFor();
  assert.match(await page.innerText('#checkoutCurNote'),/Starter/);
  assert.deepEqual(errors,[]);
}finally{await browser.close()}
