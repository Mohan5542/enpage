import {chromium} from 'playwright';
import {readFile} from 'node:fs/promises';
import assert from 'node:assert/strict';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']});
const baseURL='http://127.0.0.1:3158';
const context=await browser.newContext({baseURL,viewport:{width:1024,height:576}});
const page=await context.newPage();
page.setDefaultTimeout(45000);
const errors=[];
page.on('pageerror',error=>{console.error(error);errors.push(error.message)});
await context.route('**/*',r=>r.request().url().startsWith(baseURL)?r.continue():r.abort());
try{
  await page.goto('/enpage/signin/#up');
  await page.fill('#cname','Test Studio');
  await page.fill('#signupUsername','test-studio');
  await page.fill('#email','test@example.test');
  await page.fill('#pass','test-account-123');
  await page.locator('#authForm button[type=submit]').click();
  await page.waitForURL('**/dashboard/');
  await page.waitForSelector('#epShare')
  await page.evaluate(async()=>{
    const key = window.__enpageDashboardCtx.getUsername();
    const current = await EnpageStore.getCreator(key);
    await EnpageStore.saveCreator(key,{...current,headline:'Design for teams',website:'https://example.test',
      services:[{id:'design',title:'Design workshop',priceType:'custom',active:true}],
      videos:[{duration:'3:20',youtubeUrl:''}]});
    await window.__enpageRenderLiveWorkspace();
  });
  await page.click('#epShare');
  const downloading=page.waitForEvent('download');
  await page.click('#exportPublic');
  const data=JSON.parse(await readFile(await (await downloading).path(),'utf8'));
  assert.equal(data.username,'test-studio');
  assert.equal(data.profile.services[0].title,'Design workshop');
  assert.ok(!JSON.stringify(data).includes('test@example.test'));
  await page.click('.ep-share summary');
  await page.check('.ep-share input[required]');
  await page.click('.ep-share form button');
  await page.waitForSelector('.ep-share img');
  const url=await page.inputValue('.ep-share [readonly]');
  assert.ok(url.startsWith(baseURL+'/enpage/creator/?u='));
  const src=await page.locator('.ep-share img').getAttribute('src');
  const {PNG}=await import('pngjs');
  const {default:jsQR}=await import('jsqr');
  const png=PNG.sync.read(Buffer.from(src.split(',')[1],'base64'));
  assert.equal(jsQR(png.data,png.width,png.height).data,url);
  const guest=await browser.newPage({viewport:{width:375,height:667}});
  guest.on('pageerror',e=>errors.push(e.message));
  await guest.route('**/*',r=>r.request().url().startsWith(baseURL)?r.continue():r.abort());
  await guest.goto(url);
  await guest.waitForSelector('.pf-hero h1');
  assert.equal(await guest.innerText('.pf-hero h1'),'Design for teams');
  assert.equal(await guest.locator('[data-play-vid],.pf-owner-sec-btn,#pfLeadForm').count(),0);
  assert.doesNotMatch(await guest.innerText('body'),/test@example.test|Signature Program|3:20|Verified Specialist|4.2x ROI/);
  await guest.click('a[href="#services"]');
  assert.equal(guest.url(),url);
  await guest.reload();
  await guest.waitForSelector('.pf-hero h1');
  await guest.evaluate(()=>toggleChat());
  await guest.locator('#chat .quick button').first().click();
  await guest.locator('#msgs').getByText(/Design workshop/).waitFor();
  for(const [width,height] of [[320,568],[512,288],[1024,576],[1920,1080]]){
    await guest.setViewportSize({width,height});
    await guest.evaluate(()=>window.scrollTo({top:900,behavior:'instant'}));
    await guest.waitForTimeout(350);
    assert.ok(await guest.evaluate(()=>{
      const head=document.querySelector('.chat-head');
      const {x,y}=head.getBoundingClientRect();
      return y>=0 && head.contains(document.elementFromPoint(x+32,y+24)) &&
        document.querySelector('#cin').getBoundingClientRect().bottom<=innerHeight &&
        document.documentElement.scrollWidth<=innerWidth;
    }),String(width));
  }
  assert.deepEqual(errors,[]);
  console.log('QR, clean profile, reload, chat and responsive checks passed');
} finally {await browser.close()}
