import { chromium } from 'playwright';
import {unzipSync,strFromU8} from 'fflate';
import {readFile} from 'node:fs/promises';
import Papa from 'papaparse';
const browser=await chromium.launch();
function measure(name,value,target){const ok=value===target;console.log('MEASURE '+JSON.stringify({name,ok,value,unit:'rows',detail:'expected '+target}));if(!ok)process.exitCode=1}
try{
 const p=await browser.newPage({acceptDownloads:true});await p.goto(process.env.SHIPSITE_URL,{waitUntil:'networkidle'});
 const products=Array.from({length:40},(_,i)=>String(i+1).padStart(5,'0'));
 const skuCsv='SKU,Title\r\n'+products.map(k=>`${k},"Cotton, ${k}"`).join('\r\n')+'\r\nL,Large\r\nL,Long\r\nM,Regular\r\nM-2,Medium';
 const files=products.slice(0,37).map((k,i)=>k+['.jpg','-2.jpg','_04.jpg',' (3).jpg'][i%4]);
 const jpeg=Buffer.from(await p.evaluate(()=>document.createElement('canvas').toDataURL('image/jpeg').split(',')[1]),'base64');
 await p.setInputFiles('#catalog',{name:'cotton.csv',mimeType:'text/csv',buffer:Buffer.from(skuCsv)});
 await p.setInputFiles('#photos',[...files,'L.jpg','M-2.jpg','3.jpg'].map(name=>({name,mimeType:'image/jpeg',buffer:jpeg})));
 await p.waitForSelector('.pair');const wait=p.waitForEvent('download');await p.click('[data-tool-run]');
 const zip=unzipSync(await readFile(await (await wait).path()));
 const [yes,no]=['confirmed-matches','needs-review'].map(name=>Papa.parse(strFromU8(zip[name+'.csv']),{header:true,skipEmptyLines:true}).data);
 measure('Confirmed',yes.length,37);measure('Correct source rows with original leading zeros and CSV quoting',yes.filter(row=>{const i=files.indexOf(row.Image);return i>=0&&row.SKU===products[i]&&row.Product==='Cotton, '+products[i]&&+row['CSV row']===i+2}).length,37);
 measure('Unresolved files (duplicate, ambiguous, unknown)',new Set(no.map(r=>r.Image).filter(Boolean)).size,3);
 measure('Products without a confirmed image',new Set(no.filter(r=>!r.Image).map(r=>r['CSV row'])).size,7);
}finally{await browser.close()}
