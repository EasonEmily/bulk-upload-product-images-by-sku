import { chromium, webkit } from 'playwright';
import {readFileSync} from 'node:fs';
import path from 'node:path';
import {unzipSync,strFromU8} from 'fflate';
import assert from 'node:assert/strict';
const url=process.env.SHIPSITE_URL, engine=process.env.SHIPSITE_BROWSER, browser=await ({chromium,webkit})[engine].launch();
const result={controls:[],downloads:[],realInput:[],overflow:[],consoleErrors:[],failedRequests:[]};
function check(name,ok,detail){result.controls.push({name,ok,detail});assert.ok(ok,`${name}: ${detail}`)}
async function visit(mobile=false){
 const p=await browser.newPage({viewport:mobile?{width:390,height:844}:{width:1440,height:900},isMobile:mobile,hasTouch:mobile,acceptDownloads:true});
 if(mobile)await p.addInitScript(()=>{delete Navigator.prototype.gpu});
 p.on('console',msg=>{if(msg.type()==='error'&&!/report.only/i.test(msg.text()))result.consoleErrors.push(msg.text())});
 p.on('pageerror',e=>result.consoleErrors.push(e.message));
 p.on('requestfailed',r=>{if(r.url().startsWith(url))result.failedRequests.push(r.url()+': '+r.failure()?.errorText)});
 p.on('response',r=>{if(r.url().startsWith(url)&&r.status()>=400)result.failedRequests.push(r.url()+': '+r.status())});
 await p.goto(url,{waitUntil:'networkidle'});return p;
}
async function overflow(p){const [w,screen]=await p.evaluate(()=>[document.documentElement.scrollWidth,innerWidth]);if(w>screen)result.overflow.push([p.url(),w,screen])}
const csv=text=>({name:'stock.csv',mimeType:'text/csv',buffer:Buffer.from('SKU,Title\r\n'+text)});
async function save(p,name){const wait=p.waitForEvent('download');await p.click('[data-tool-run]');const d=await wait;const file=readFileSync(await d.path());assert.equal(file.readUInt32LE(),0x04034b50);const zipped=unzipSync(file);const rows=['confirmed-matches','needs-review'].map(x=>strFromU8(zipped[x+'.csv']));for(const list of rows)assert.match(list,/Image,SKU,CSV row,Product,Reason/);result.downloads.push({name,ok:true,type:'PK ZIP (2 CSV)',bytes:file.length});return rows}
try{
 if(engine==='chromium'){
 const p=await visit(),manifest=JSON.parse(readFileSync(process.env.SHIPSITE_FIXTURES,'utf8')),id='photo-water-lilies',photo=manifest.fixtures[id];
 const start=Date.now();await p.setInputFiles('#photos',path.join(process.cwd(),manifest.dir,photo.file));await p.setInputFiles('#catalog',csv('water-lilies,Water lilies print'));
 await p.locator('.pair').waitFor({timeout:480000});assert.match(await p.innerText('.pair'),/Water lilies print/);const [matches]=await save(p,'real catalog');assert.match(matches,/water-lilies.jpg,water-lilies,2,Water lilies print/);result.realInput.push({tool:'sku-match',fixtures:[id],ok:true,finished:true,seconds:(Date.now()-start)/1000,detail:'Water lilies print matched on source row 2 and exported'});await p.waitForTimeout(1800);await p.close();
 }
 for(const mobile of [false,true]){
 const p=await visit(mobile);await overflow(p);
 const photos=await p.evaluate(async()=>{const c=document.createElement('canvas');c.width=500;c.height=400;const ctx=c.getContext('2d');ctx.fillStyle='teal';ctx.fillRect(0,0,500,400);ctx.fillStyle='white';ctx.font='52px Arial';ctx.fillText('Bags  •  Linen',45,190);return c.toDataURL().split(',')[1]});
 await p.setInputFiles('#catalog',csv('BAG,Canvas tote\r\nBAG-2,Linen tote\r\nSTAND,Oak stand'));
 await p.setInputFiles('#photos',['BAG-2.png','STAND_3.png','LOST.png'].map(name=>({name,mimeType:'image/png',buffer:Buffer.from(photos,'base64')})));
 await p.waitForSelector('.pair');await overflow(p);
 if(!mobile){const outside=await p.locator('.pickers,[data-tool-run],.report,.pair:first-child button').evaluateAll(list=>list.filter(el=>el.getBoundingClientRect().bottom>innerHeight||el.getBoundingClientRect().top<0).map(el=>el.className));check('desktop fit',outside.length===0,JSON.stringify(outside))}
 const choose=p.locator('.pair').first().locator('button');check('two possible rows',await choose.count()===2,await p.innerText('.pair'));
 await choose.last().click();check('confirm exact SKU',await choose.count()===1&&(await p.innerText('.pair')).includes('Linen tote'),'row 3');await choose.first().press('Enter');check('undo',await choose.count()===2,'both candidates return');await choose.first().click();
 await p.locator('.ledger summary').click();check('missing product',(await p.innerText('.ledger details')).includes('Linen tote'),'row 3 needs an image');await p.locator('.ledger summary').click();
 await p.click('.example button');await p.waitForSelector('[data-capability][data-shipsite-sample]');const sample=await save(p,'sample');check('sample',sample[0].trim().split('\n').length>1,'confirmed rows');await p.locator('#tool button.link').last().click();await p.waitForSelector('#catalog',{state:'attached'});check('restore',(await p.innerText('.pair')).includes('Canvas tote'),'saved confirmation');
 const [yes,no]=await save(p,mobile?'phone':'desktop');check('export',yes.includes('BAG-2.png,BAG,2,Canvas tote')&&yes.includes('STAND_3.png,STAND,4')&&no.includes('LOST.png')&&no.includes(',BAG-2,3,Linen tote'),'manual and numbered matches, missing and orphan');
 await p.locator('#tool button.link').last().click();check('reset',await p.locator('.report').count()===0,'empty');
 await p.waitForTimeout(1800);
 for(const route of ['pricing','privacy','terms','refund','cookies','contact']){await p.goto(new URL('/'+route+'/',url).href,{waitUntil:'networkidle'});await overflow(p);await p.waitForTimeout(1500)}
 if(!mobile){await p.fill('[name=email]','qa@example.com');await p.fill('[name=message]','Automated contact form delivery check. No reply needed.');await p.click('form[data-shipsite-contact] button');await p.getByText(/Message received/).waitFor();check('contact',await p.inputValue('[name=message]')==='','receipt and reset')}
 await p.waitForTimeout(1800);await p.close();
 }
}catch(e){result.controls.push({name:'flow',ok:false,detail:String(e).slice(0,450)});process.exitCode=1}finally{await browser.close();if(result.consoleErrors.length||result.overflow.length||result.failedRequests.length)process.exitCode=1;console.log('VERIFY_LIVE '+JSON.stringify(result))}
