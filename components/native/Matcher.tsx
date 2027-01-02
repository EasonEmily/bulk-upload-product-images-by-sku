'use client';
import {useState,useRef} from 'react';
import {Dropzone,PrimaryAction,ToolFrame} from '../Layout';
import {match,readCatalog,example,missing,exportLists,type Product,type Pair} from './match';
import type {UiStrings} from '@/lib/ui-strings';

type Batch={products:Product[],csv:string,names:string[],pairs:Pair[]};
const blank:Batch={products:[],csv:'',names:[],pairs:[]};
const today=()=>new Date().toDateString();
export default function Matcher({t}:{t:UiStrings}){
 const [batch,setBatch]=useState(blank), [demo,setDemo]=useState<Batch|null>(null);
 const [over,setOver]=useState(''),[issue,setIssue]=useState({where:'',text:''});
 const [working,setWorking]=useState(false),[done,setDone]=useState(false);
 const queue=useRef(Promise.resolve()), latest=useRef(blank), delivered=useRef(false);
 const {products,names,csv,pairs}=demo||batch;
 const open=missing(products,pairs), count=pairs.filter(p=>p.selected!==null).length;
 const ready=!!pairs.length;
 const reset=()=>{setDone(false);setIssue({where:'',text:''})};
 function sample(){reset();if(demo){setDemo(null);return}
 const items=readCatalog(example.csv,t);setDemo({csv:'sample.csv',products:items,names:example.names,pairs:match(items,example.names,t)})}
 function load(files:File[],field:string){
  if(!files.length)return;
  setWorking(true);
  queue.current=queue.current.then(async()=>{
  reset();setWorking(true);
  try{
   const next={...latest.current};
   if(field==='catalog'){
    if(files.length!==1||!files[0].name.toLowerCase().endsWith('.csv'))throw Error(t.badCsv);
    let text='';try{text=new TextDecoder('utf-8',{fatal:true}).decode(await files[0].arrayBuffer())}catch{throw Error(t.badCsv)}
    next.products=readCatalog(text,t);next.csv=files[0].name;
   }else{
    if(files.length>200)throw Error(t.photoLimit);
    if(files.some(f=>!/^.+\.(png|jpe?g|gif|avif|webp)$/i.test(f.name)))throw Error(t.badPhotos);
    next.names=files.map(f=>f.name);
   }
   if(next.products.length&&next.names.length){await new Promise(r=>setTimeout(r,70));next.pairs=match(next.products,next.names,t)}
   latest.current=next;setBatch(next);delivered.current=false;
  }catch(e){setIssue({where:field,text:e instanceof Error?e.message:t.badCsv})}
  finally{setWorking(false)}
  });
 }
 function select(i:number,row:number|null){
  reset();const edited={...(demo||batch),pairs:pairs.map((p,j)=>i===j?{...p,selected:row,manual:true}:p)};
  if(demo)setDemo(edited);else {latest.current=edited;setBatch(edited)}
 }
 function download(){
  if(working)return;
  if(!ready){const where=!products.length?'catalog':'photos';setIssue({where,text:!products.length?t.needCsv:t.needImages});document.getElementById(where)?.focus();return}
  reset();
  try{
   if(!demo&&!delivered.current&&localStorage.getItem('skuDay')===today()){setIssue({where:'download',text:t.daily});return}
   const blob=exportLists(products,pairs,t);const href=URL.createObjectURL(blob);
   const a=document.createElement('a');a.href=href;a.download=demo?'sample.zip':'sku-matches.zip';document.body.append(a);a.click();a.remove();setTimeout(()=>URL.revokeObjectURL(href),30000);
   if(!demo){delivered.current=true;localStorage.setItem('skuDay',today());setDone(true)}
  }catch{setIssue({where:'download',text:t.downloadError})}
 }
 function picker(field:string){const first=field==='catalog',choice=first?t.chooseCsv:t.chooseImages;
 return <div className="pick" onDragOver={e=>{e.preventDefault();if(!demo)setOver(field)}} onDragLeave={()=>setOver('')} onDrop={e=>{e.preventDefault();setOver('');if(!demo)void load(Array.from(e.dataTransfer.files),field)}}>
 <Dropzone over={over===field} choose={choice} file={demo?null:<input type="file" id={field} aria-label={choice} data-tool-input={field} accept={first?'.csv':'.jpeg,.jpg,.png,.gif,.avif,.webp'} multiple={!first} onChange={e=>{void load(Array.from(e.target.files||[]),field);e.target.value=''}}/>}>
 <strong>{first?t.csv:t.photos}</strong><span>{first?csv?`${csv} (${products.length} ${t.rows})`:t.csvHint:names.length?`${names[0]} (${names.length} ${t.images})`:t.photoHint}</span>
 </Dropzone>{issue.where===field&&<p role="alert">{issue.text}</p>}</div>}
 const samplePair=match(readCatalog(example.csv,t),example.names,t)[0];
 return <div data-capability="sku-match" data-operation="sku-match" data-state={demo?'idle':working?'working':issue.text?'error':ready?'result':'idle'} data-error={issue.text?'invalid_input':undefined} data-tool-id="sku-match" data-shipsite-sample={demo?'':undefined}>
 <ToolFrame label={t.tool} id="tool" className={ready?'loaded':'empty'} state={demo?'idle':working?'working':issue.text?'error':ready?'result':'idle'} error="invalid_input">
 {demo&&<strong>{t.sample}</strong>}
 <div className="pickers">{picker('catalog')}{picker('photos')}</div>
 <PrimaryAction data-jtbd-action="sku-match" data-tool-run="sku-match" aria-disabled={!ready||working} onClick={download}>{working?t.running:ready?t.download:csv?t.needImages:names.length?t.needCsv:t.needBoth}</PrimaryAction>
 {issue.where==='download'&&<p role="alert">{issue.text}</p>}
 {done&&<p role="status">{t.delivered} <a href="/contact/">{t.feedback}</a></p>}
 {working&&<progress aria-label={t.running}/>}
 {ready&&<div className="report" data-tool-output="sku-match" data-state="result">
 <div className="counts" role="status"><strong>{count} {t.confirmed}</strong><strong>{pairs.length-count+open.length} {t.review}</strong></div>
 <div className="ledger" tabIndex={0} role="region" aria-label={t.tool}>
 {pairs.map((p,i)=><div className="pair" key={i}><strong>{p.name}</strong><div className="choices">
 {p.duplicate?t.duplicate:!p.choices.length?t.noMatch:p.choices.filter(c=>p.selected===null||p.selected===c.product.row).map(({product:q,reason})=><div className="tag" key={q.row}><span><b>{q.sku}</b> {q.title} ({t.row} {q.row})<small>{reason}</small></span><button className="link" onClick={()=>select(i,p.selected===null?q.row:null)}>{p.selected===null?t.confirm:t.undo}</button></div>)}
 </div></div>)}
 {!!open.length&&<details><summary>{t.missingLabel} ({open.length})</summary>{open.map(q=><p key={q.row}>{q.sku} {q.title} ({t.row} {q.row})</p>)}</details>}
 </div></div>}
 {demo?<button className="link" onClick={sample}>{t.resume}</button>:csv||names.length?<button className="link" disabled={working} onClick={()=>{reset();latest.current=blank;setBatch(blank)}}>{t.reset}</button>:<small>{t.hint}</small>}
 </ToolFrame>
 {!demo&&<div id="sample-batch" className="example" data-shipsite-sample=""><strong>{t.sample}</strong><span>{samplePair.name} : {samplePair.choices[0].product.sku} ({samplePair.choices[0].reason})</span><button className="link" disabled={working} onClick={()=>{sample();document.getElementById('tool')?.scrollIntoView()}}>{t.trySample}</button></div>}
 </div>
}
