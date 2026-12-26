import Papa from 'papaparse';
import { strToU8, zipSync } from 'fflate';
export type Product = {sku:string; title:string; row:number};
export type Pair = {name:string; choices:{product:Product; reason:string}[]; selected:number|null; manual:boolean; duplicate:boolean};
export const example = {csv:'SKU,Title\r\n0012,Linen shirt\r\nTOTE,Canvas bag\r\nTOTE-2,Small bag', names:['0012_1.jpg','TOTE-2.jpg','scarf.png']};
export type Labels = Record<string,string>;
export function readCatalog(text:string,u:Labels){
 const {data,errors}=Papa.parse<string[]>(text.replace(/^\uFEFF/,''),{delimiter:',',skipEmptyLines:false});
 if(errors.length) throw Error(u.badCsv);
 const head=data.shift()?.map(h=>h.trim().toLowerCase())??[];
 const key=head.indexOf('sku'), title=head.findIndex(h=>['title','name','product name'].includes(h));
 if(key===-1 || head.lastIndexOf('sku')!==key)throw Error(u.badHeader);
 const products:Product[]=[];
 data.forEach((r,i)=>{
  if(!r.some(c=>c.trim()))return;
  if(r.length!==head.length || !r[key].trim())throw Error(`${u.badRow} ${i+2}.`);
  products.push({row:i+2,sku:r[key].trim(),title:r[title]?.trim()||''});
 });
 if(!products.length)throw Error(u.noItems);
 if(products.length>200)throw Error(u.rowLimit);
 return products;
}
export function match(products:Product[],names:string[],u:Labels):Pair[]{
 return names.map(name=>{
  const stem=name.replace(/\.[^.]+$/,''),base=stem.replace(/(?:[-_ ]\d+| ?\(\d+\))$/,'');
  const choices=products.filter(p=>p.sku===stem||p.sku===base).map(product=>({product,reason:product.sku===stem?u.full:u.numbered}));
  const duplicate=names.indexOf(name)!==names.lastIndexOf(name);
  return {name,choices,duplicate,selected:choices.length===1&&!duplicate?choices[0].product.row:null,manual:false};
 });
}
export function missing(products:Product[],pairs:Pair[]){
 const paired=new Set(pairs.map(p=>p.selected));return products.filter(p=>!paired.has(p.row));
}
export function exportLists(products:Product[],pairs:Pair[],u:Labels){
 const header=['Image','SKU','CSV row','Product','Reason'];
 const confirmed:(string|number)[][]=[header],review:(string|number)[][]=[header];
 for(const p of pairs){
  if(p.selected!==null){
   const {product,reason}=p.choices.find(c=>c.product.row===p.selected)!;
   confirmed.push([p.name,product.sku,product.row,product.title,p.manual?`${u.manual}: ${reason}`:reason]);
  }else{
   const why=p.duplicate?u.duplicate:p.manual?u.undone:p.choices.length?u.ambiguous:u.noMatch;
   review.push([p.name,p.choices.map(c=>c.product.sku).join(' | '),p.choices.map(c=>c.product.row).join(' | '),p.choices.map(c=>c.product.title).join(' | '),[why,...p.choices.map(c=>c.reason)].join('; ')]);
  }
 }
 for(const product of missing(products,pairs))review.push(['',product.sku,product.row,product.title,u.missing]);
 const csv=(rows:(string|number)[][])=>strToU8('\uFEFF'+Papa.unparse(rows,{escapeFormulae:true})+'\r\n');
 return new Blob([new Uint8Array(zipSync({'confirmed-matches.csv':csv(confirmed),'needs-review.csv':csv(review)}))],{type:'application/zip'});
}
