import {chromium} from 'playwright';
import assert from 'node:assert/strict';
import {PNG} from 'pngjs';
import jsQR from 'jsqr';
const root=process.env.ROOT || 'http://127.0.0.1:3158/enpage/';
const browser=await chromium.launch({executablePath:process.env.CHROMIUM,args:['--no-sandbox']});
try {
  const page=await browser.newPage({viewport:{width:1024,height:576}});
  const errors=[];
  page.on('pageerror',e=>errors.push(e.message));
  await page.route('**/*',r=>r.request().url().startsWith(root)?r.continue():r.abort());
  const address=root+'creator/mohan';
  const response=await page.goto(address,{timeout:90000});
  assert.equal(response.status(),200);
  await page.waitForSelector('.ep-public h1');
  assert.equal(await page.innerText('.ep-public h1'),'Mohan');
  assert.match(await page.innerText('#creatorRoot'),/Beauty & Makeup Educator/);
  assert.equal(await page.locator('#pfLeadForm,[data-owner-edit-profile]').count(),0);
  for (const width of [1024,375]) {
    await page.setViewportSize({width,height:width===375?740:576});
    await page.screenshot({path:'/tmp/profile'+width+'.png'});
    assert.equal(await page.evaluate(()=>document.documentElement.scrollWidth),width);
  }
  await page.click('.pf-hero-actions button');
  assert.equal(await page.inputValue('.ep-share input[readonly]'),address);
  const src=await page.locator('.ep-share img').getAttribute('src');
  const png=PNG.sync.read(Buffer.from(src.split(',')[1],'base64'));
  assert.equal(jsQR(png.data,png.width,png.height).data,address);
  await page.goto(root+'creator/?u=mohan');
  await page.waitForURL(address+'/');
  await page.goto(root+'signin/#up');
  await page.fill('#cname','Same Name');
  await page.fill('#signupUsername','MoHaN');
  await page.fill('#email','other@example.test');
  await page.fill('#pass','test-unique-pass');
  await page.click('#authForm button[type=submit]');
  await page.getByText(/Username already taken/).waitFor();
  assert.deepEqual(errors,[]);
  console.log('Short URL, QR, old address, responsive layout and duplicate username passed');
} finally {await browser.close()}
