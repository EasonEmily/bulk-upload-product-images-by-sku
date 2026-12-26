import type {NativeRouteProps} from './registry';
import {Section,Faq} from '../Layout';
import {SiteHeader,SiteFooter,Text} from '../site/SiteChrome';
import {uiStringsFor} from '@/lib/ui-strings';

export default function PricingPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} path={route.path}/><main id="main" className="inside pricing">
 <header className="paperTitle"><h1>{content.h1}</h1><Text value={content.heroText}/></header>
 {content.sections.map(s=><Section key={s.id} title={s.title} id={s.id} className="priceSection">
 {s.items&&<><strong className="paused">{t.paused}</strong><div className="ss-plans">{s.items.filter((i,j,a)=>a.findIndex(p=>p.title===i.title)===j).map((i,j)=><article key={i.title} className="tier"><h3>{i.title}</h3>{s.items!.filter(p=>p.title===i.title).map(p=>{const amount=p.body.match(/^\$[0-9]+(?:\.\d+)?/)?.[0];return <div key={p.body}><strong className="ss-plan-amount">{amount}</strong><Text value={p.body.slice(amount?.length).replace(/^\. /,'').replace(/~~/g,'')}/></div>})}{j===0&&<a className="ss-primary" href="/">{t.returnTool}</a>}</article>)}</div></>}
 <Text value={s.body}/>
 {s.table&&<div className="ss-scroll" tabIndex={0} role="region" aria-label={s.title}><table><caption>{s.table.caption}</caption><thead><tr>{s.table.columns.map(c=><th key={c} scope="col">{c}</th>)}</tr></thead><tbody>{s.table.rows.map(r=><tr key={r.cells[0]}>{r.cells.map((c,j)=>j===0?<th key={j} scope="row">{c}</th>:<td key={j}>{c}</td>)}</tr>)}</tbody></table></div>}
 {s.id==='faq'&&<Faq items={content.faq||[]}/>}
 </Section>)}
 </main><SiteFooter config={config}/></>
}
