import {HeroTool,Brand,Header,Footer,Container,Section,Faq,Points,Plans,PlanCard} from '../Layout';
import type {NativeRouteProps} from './registry';
import {Contact} from './Contact';
import type {ReactNode} from 'react';
function links(text:string){return text.split(/(\[[^\]]+\]\([^)]+\))/g).map((part,i)=>{const m=part.match(/^\[(.+)\]\((.+)\)$/);return m?<a key={i} href={m[2]}>{m[1]}</a>:part})}
import {AccountArea} from '../AccountArea';
export function SiteHeader({config,route}:NativeRouteProps){return <Header brand={<Brand name={config.brandName} logo={config.brandLogo}/>} links={<>{config.nav.map(a=><a key={a.href} href={a.href} aria-current={route.path===a.href?'page':undefined}>{a.label}</a>)}<AccountArea/></>}/>}
export function SiteFooter({config}:NativeRouteProps){return <Footer smallprint={config.footerNote}>{config.footerGroups?.map(g=><div key={g.title}><strong>{g.title}</strong>{g.links.map(a=><a key={a.href} href={a.href}>{a.label}</a>)}</div>)}</Footer>}
export function Page(props:NativeRouteProps & {children?:ReactNode}){const {content:c,children}=props;const tool=children&&props.route.path!=='/contact/';return <><SiteHeader {...props}/><main id="main"><HeroTool id="tool" title={c.h1} intro={!tool?links(c.heroText):undefined}>{children}</HeroTool>
{tool?<Container><p>{links(c.heroText)}</p></Container>:null}
{c.sections.map(s=><Section key={s.id} id={s.id} title={s.title}><p>{links(s.body)}</p>{s.items&&(s.id==='plans'?<Plans>{s.items.map((item,i)=><PlanCard key={item.title} name={item.title} price={item.body.split('. ')[0]} features={[links(item.body)]} action={i?'Coming soon':<a href="/">Make a test font</a>}/>)}</Plans>:<Points items={s.items.map(t=>({title:t.title,text:links(t.body)}))}/>)}{s.steps&&<Points ordered items={s.steps.map(t=>({title:t.title,text:links(t.body)}))}/>}{s.table&&<div className="ss-scroll"><table style={{whiteSpace:"nowrap"}}><caption>{s.table.caption}</caption><thead><tr>{s.table.columns.map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{s.table.rows.map(({cells},i)=><tr key={i}>{cells.map((x,j)=><td key={j}>{links(x)}</td>)}</tr>)}</tbody></table></div>}</Section>)}
{c.faq?.length?<Section title="Frequently asked questions"><Faq items={c.faq.map(q=>({...q,answer:links(q.answer)}))}/></Section>:null}<Container>{c.ctas.map(a=><p key={a.label}><a href={a.href}>{a.label}</a></p>)}</Container></main><SiteFooter {...props}/></>}
export function Pricing(p:NativeRouteProps){return <Page {...p}><Workbench id="build-font" u={uiStringsFor("en")}/></Page>}
export function Support(p:NativeRouteProps){return <Page {...p}><Contact/></Page>}
export function Refund(p:NativeRouteProps){return <Page {...p}><Contact refund/></Page>}
export function About(p:NativeRouteProps){return <Page {...p}/>}
export function Terms(p:NativeRouteProps){return <Page {...p}/>}
export function Privacy(p:NativeRouteProps){return <Page {...p}/>}
export function Cookies(p:NativeRouteProps){return <Page {...p}/>}
export function Refunds(p:NativeRouteProps){return <Page {...p}/>}
import {Workbench} from './Workbench';
import {Checker} from './Checker';
import {uiStringsFor} from '../../lib/ui-strings';
function taskPage(id:string){return function Task(p:NativeRouteProps){const u=uiStringsFor('en');return <Page {...p}>{id==='check-font'?<Checker u={u}/>:<Workbench id={id} u={u}/>}</Page>}}
export const FromImage=taskPage('sheet-font');
export const Desktop=taskPage('desktop-font');
export const Sheet=taskPage('sheet-font');
export const Logo=taskPage('logo-font');
export const Hand=taskPage('hand-font');
export const TestFont=taskPage('check-font');
export const Studio=taskPage('build-font');
