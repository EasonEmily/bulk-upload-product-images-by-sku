import type {NativeRouteProps} from './registry';
import {HeroTool,Section,Faq} from '../Layout';
import {SiteHeader,SiteFooter,Text} from '../site/SiteChrome';
import Matcher from './Matcher';
import {uiStringsFor} from '@/lib/ui-strings';
export default function HomePage({config,content,route}:NativeRouteProps){
 const t=uiStringsFor(config.language);
 return <><SiteHeader config={config} path={route.path}/><main id="main"><HeroTool title={content.h1} id="match" intro={<Text value={content.heroText}/> }><Matcher t={t}/></HeroTool>
 {content.sections.map(s=><Section key={s.id} id={s.id} title={s.title} className={'copy '+s.id}><Text value={s.body}/>
 {s.steps?.length?<ol>{s.steps.map((step,i)=><li key={i}><strong>{step.title}</strong><Text value={step.body}/></li>)}</ol>:null}
 {s.id==='faq'&&<Faq items={content.faq||[]}/>}
 {s.id==='back-to-tool'&&<a className="ss-primary" href="#tool">{t.returnTool}</a>}
 </Section>)}</main><SiteFooter config={config}/></>
}
