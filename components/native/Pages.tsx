import {HeroTool,Brand,Header,Footer,Container,Section,Faq,Points,Plans,PlanCard} from '../Layout';
import type {NativeRouteProps} from './registry';
import {Contact} from './Contact';
import type {ReactNode} from 'react';
function links(text:string){return text.split(/(\[[^\]]+\]\([^)]+\))/g).map((part,i)=>{const m=part.match(/^\[(.+)\]\((.+)\)$/);return m?<a key={i} href={m[2]}>{m[1]}</a>:part})}
const nav=['pricing','about','contact','privacy','terms','refunds','cookies','refund'].map(p=><a key={p} href={`/${p}/`}>{p==='refund'?'Request refund':p[0].toUpperCase()+p.slice(1)}</a>);
export function Page({content:c,children}:NativeRouteProps & {children?:ReactNode}){return <><Header brand={<Brand name="BuildMyFont"/>} links={<><a href="/#generator">Generator</a>{nav.slice(0,3)}</>}/><main id="main"><HeroTool title={c.h1} lead={c.eyebrow} intro={links(c.heroText)}>{children}</HeroTool>
{c.sections.map(s=><Section key={s.id} id={s.id} title={s.title}><p>{links(s.body)}</p>{s.items&&(s.id==='plans'?<Plans>{s.items.map((item,i)=><PlanCard key={item.title} name={item.title} price={item.body.split('. ')[0]} features={[links(item.body)]} action={i?'Coming soon':<a href="/">Make a test font</a>}/>)}</Plans>:<Points items={s.items.map(t=>({title:t.title,text:links(t.body)}))}/>)}{s.steps&&<Points ordered items={s.steps.map(t=>({title:t.title,text:links(t.body)}))}/>}{s.table&&<div className="ss-scroll"><table style={{whiteSpace:"nowrap"}}><caption>{s.table.caption}</caption><thead><tr>{s.table.columns.map(x=><th key={x}>{x}</th>)}</tr></thead><tbody>{s.table.rows.map(({cells},i)=><tr key={i}>{cells.map((x,j)=><td key={j}>{links(x)}</td>)}</tr>)}</tbody></table></div>}</Section>)}
{c.faq?.length?<Section title="Frequently asked questions"><Faq items={c.faq.map(q=>({...q,answer:links(q.answer)}))}/></Section>:null}<Container>{c.ctas.map(a=><p key={a.label}><a href={a.href}>{a.label}</a></p>)}</Container></main><Footer smallprint="BuildMyFont">{nav}</Footer></>}
export function Pricing(p:NativeRouteProps){return <Page {...p}><strong>Free personal testing is available now. Paid plans and commercial licenses are coming soon.</strong></Page>}
export function Support(p:NativeRouteProps){return <Page {...p}><Contact/></Page>}
export function Refund(p:NativeRouteProps){return <Page {...p}><Contact refund/></Page>}
export function About(p:NativeRouteProps){return <Page {...p}/>}
export function Terms(p:NativeRouteProps){return <Page {...p}/>}
export function Privacy(p:NativeRouteProps){return <Page {...p}/>}
export function Cookies(p:NativeRouteProps){return <Page {...p}/>}
export function Refunds(p:NativeRouteProps){return <Page {...p}/>}
