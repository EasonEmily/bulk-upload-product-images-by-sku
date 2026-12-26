import type {NativeRouteProps} from './registry';
import {Section,Faq} from '../Layout';
import {SiteHeader,SiteFooter,Text} from '../site/SiteChrome';
import {uiStringsFor} from '@/lib/ui-strings';

export default function RefundPage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} path={route.path}/><main id="main" className="inside refund">
 <header className="paperTitle"><h1>{content.h1}</h1><Text value={content.heroText}/></header>
 <article className="remedy">{content.sections.map(s=><Section key={s.id} title={s.title} id={s.id} className="paperPart"><Text value={s.body}/>{s.items?.map(i=><div key={i.title}><h3>{i.title}</h3><Text value={i.body}/></div>)}{s.id==='faq'&&<Faq items={content.faq||[]}/>}</Section>)}<a className="ss-primary" href="/contact/">{t.requestHelp}</a></article>
 <p className="returnLink"><a href="/">{t.returnTool}</a></p></main><SiteFooter config={config}/></>
}
