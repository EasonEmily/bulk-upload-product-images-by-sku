'use client';
import {usePathname} from 'next/navigation';
import type {SiteConfig} from '@/lib/site-config';
import {Header,Footer} from '../Layout';
import {uiStringsFor} from '@/lib/ui-strings';
export function Text({value}:{value?:string}){return <>{value?.split('\n\n').map((line,n)=><p key={n}>{line.split(/(\[[^\]]+\]\([^)]+\))/g).map((part,i)=>{let link=part.match(/^\[([^\]]+)\]\(([^)]+)\)$/);return link?<a key={i} href={link[2]}>{link[1]}</a>:part})}</p>)}</>}
type Props={config:SiteConfig;path?:string;currentPath?:string};
function Brand({config}:Props){return <a className="brand" href="/">{config.brandLogo&&<img src={config.brandLogo} alt="" width="38" height="38"/>}{config.brandName}</a>}
export function SiteHeader({config,currentPath,path}:Props){const pathname=usePathname();const active=currentPath??pathname??path;const t=uiStringsFor(config.language);return <><a className="skip" href="#main">{t.skipMain}</a><Header brand={<Brand config={config}/>} menuLabel={t.menuLabel} links={config.nav.map(link=><a key={link.href} href={link.href} aria-current={link.href.replace(/\/$/,'')===active?.replace(/\/$/,'')?'page':undefined}>{link.label}</a>)}/></>}
export function SiteFooter({config}:Props){const t=uiStringsFor(config.language);return <Footer smallprint={<>{config.footerNote} <a href="https://shipsite.ai">{t.madeBy}</a></>}><Brand config={config}/>{config.footerGroups?.map(group=><div key={group.title}><strong>{group.title}</strong>{group.links.map(link=><a key={link.href} href={link.href}>{link.label}</a>)}</div>)}</Footer>}
