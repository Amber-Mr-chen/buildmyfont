import {HeroTool,Brand,Header,Footer,Container,Section,Faq,Points,Plans,PlanCard} from '../Layout';
import type {NativeRouteProps} from './registry';
import {Contact} from './Contact';
import type {ReactNode} from 'react';
import {Workbench} from './Workbench';
import {Checker} from './Checker';
import {uiStringsFor} from '../../lib/ui-strings';

function inlineLinks(text:string){return text.split(/(\[[^\]]+\]\([^)]+\))/g).map((part,i)=>{const m=part.match(/^\[(.+)\]\((.+)\)$/);return m?<a key={i} href={m[2]}>{m[1]}</a>:part})}

export function SiteHeader({config,route}:NativeRouteProps){return <Header brand={<Brand name={config.brandName} logo={config.brandLogo}/>} links={<>{config.nav.map(a=><a key={a.href} href={a.href} aria-current={route.path===a.href?'page':undefined}>{a.label}</a>)}</>}/>}
export function SiteFooter({config}:NativeRouteProps){return <Footer smallprint={config.footerNote}>{config.footerGroups?.map(g=><div key={g.title}><strong>{g.title}</strong>{g.links.map(a=><a key={a.href} href={a.href}>{a.label}</a>)}</div>)}</Footer>}

function Table({table,u}:{table:NonNullable<NativeRouteProps['content']['sections'][number]['table']>;u:ReturnType<typeof uiStringsFor>}){return <div className="ss-scroll"><table><caption>{table.caption}</caption><thead><tr>{table.columns.map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{table.rows.map(({cells},i)=><tr key={i}>{cells.map((x,j)=><td key={j}>{inlineLinks(x)}</td>)}</tr>)}</tbody></table>{table.lastCheckedAt&&<time dateTime={table.lastCheckedAt}>{u.lastChecked.replace('{date}',table.lastCheckedAt)}</time>}</div>}

function SectionBody({section,u}:{section:NativeRouteProps['content']['sections'][number];u:ReturnType<typeof uiStringsFor>}){return <>
  <p>{inlineLinks(section.body)}</p>
  {section.items&&(section.id==='plans'?<div className="ss-stack">{section.items.map(item=><Plans key={item.title}><PlanCard name={item.title} price={item.body.split('. ')[0]} features={[<div key="description" className="ss-detail"><p>{inlineLinks(item.body)}</p></div>]} action={item.title === 'Free' ? <a href="#tool">Try the font maker</a> : <span className="ss-plan-note">Coming soon</span>}/></Plans>)}</div>:<Points items={section.items.map(item=>({title:item.title,text:inlineLinks(item.body)}))}/>)}
  {section.steps&&<Points ordered items={section.steps.map(item=>({title:item.title,text:inlineLinks(item.body)}))}/>}
  {section.table&&<Table table={section.table} u={u}/>} 
</>}

export function Page(props:NativeRouteProps & {children?:ReactNode}){
 const {content:c,children}=props;
 const hasTool=Boolean(children)&&props.route.path!=='/contact/'&&props.route.path!=='/refund/';
 return <><SiteHeader {...props}/><main id="main"><HeroTool id="tool" title={c.h1} intro={!hasTool?inlineLinks(c.heroText):undefined}>{children}</HeroTool>
 {hasTool&&<Container><p>{inlineLinks(c.heroText)}</p></Container>}
 {c.sections.map(section=><Section key={section.id} id={section.id} title={section.title}><SectionBody section={section} u={uiStringsFor('en')}/></Section>)}
 {c.faq?.length && !c.sections.some(section=>section.id==='faq')?<Section id="faq" title="FAQ"><Faq items={c.faq.map(q=>({...q,answer:inlineLinks(q.answer)}))}/></Section>:null}
 <Container className="ss-closing">{props.route.path==='/'?<><p>Try your own headline.</p><a className="ss-primary" href="#tool">{uiStringsFor('en').startInk}</a></>:c.ctas.filter(a=>a.action!=='checkout').map(a=><p key={a.label}><a href={a.href || '#tool'}>{a.label}</a></p>)}</Container>
 </main><SiteFooter {...props}/></>;
}
export function Pricing(p:NativeRouteProps){return <Page {...p}><Workbench id="build-font" u={uiStringsFor('en')}/></Page>}
export function Support(p:NativeRouteProps){return <Page {...p}><Contact/></Page>}
export function Refund(p:NativeRouteProps){return <Page {...p}><Contact refund/></Page>}
export function About(p:NativeRouteProps){return <Page {...p}/>}
export function Terms(p:NativeRouteProps){return <Page {...p}/>}
export function Privacy(p:NativeRouteProps){return <Page {...p}/>}
export function Cookies(p:NativeRouteProps){return <Page {...p}/>}
export function Refunds(p:NativeRouteProps){return <Page {...p}/>}
function taskPage(id:string){return function Task(p:NativeRouteProps){const u=uiStringsFor('en');return <Page {...p}>{id==='check-font'?<Checker u={u}/>:<Workbench id={id} u={u}/>}</Page>}}
export const FromImage=taskPage('sheet-font');
export const Desktop=taskPage('desktop-font');
export const Sheet=taskPage('sheet-font');
export const Logo=taskPage('logo-font');
export const Hand=taskPage('hand-font');
export const TestFont=taskPage('check-font');
export const Studio=taskPage('build-font');
