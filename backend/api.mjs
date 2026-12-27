import {handleShipsiteAuth} from '../lib/shipsite-auth.mjs';
import {handleShipsiteRelay} from '../lib/shipsite-relay.mjs';
const json=(body,status=200)=>Response.json(body,{status,headers:{'Cache-Control':'no-store'}});
export async function api(request,env){
 const url=new URL(request.url), path=url.pathname;
 const mounted=await handleShipsiteAuth(request,env) || await handleShipsiteRelay(request,env);
 if(mounted)return mounted;
 if(path==="/api/auth/config")return json({sign_in_ready:false,email_link_ready:false});
 if(path==='/api/auth/me')return json({user:null,authenticated:false});
 if(path==='/api/auth/logout')return json({ok:true});
 if(path==='/api/pay/webhook')return json({error:'invalid_signature'},400);
 if(path==='/api/pay/status')return json({mode:'setup',keysBound:false,ready:false,project:env.SHIPSITE_PROJECT_ID,products:[]});
 if(path==='/api/pay/plan')return json({plan:'free',tier:'free',authenticated:false});
 if(path.startsWith('/api/pay/'))return json({error:'not_available'},503);
 if(path!=='/api/_site/contact'&&path!=='/api/_site/events')return json({error:'not_found'},404);
 if(request.method!=='POST')return json({error:'method'},405);
 if(request.headers.get('Origin') && request.headers.get('Origin')!==url.origin)return json({error:'origin'},403);
 if(Number(request.headers.get('Content-Length'))>32000)return json({error:'too_large'},413);
 const data=await request.json().catch(()=>null);
 if(path==='/api/_site/events'){
  const {name,path:page,props}=data??{};
  if(typeof name!=='string'||!/^[a-z][a-z0-9_]{1,39}$/.test(name)||['purchase','refund','paid_task','checkout_started','checkout_completed'].includes(name)||typeof page!=='string'||!/^\/[a-z0-9_/-]{0,150}$/i.test(page))return json({error:'invalid_event'},400);
  const clean={};
  for(const key of 'retry probe entrance referrer utm_source utm_medium utm_campaign utm_content site_version_id capability operation tool format plan tier offer moment variant experiment placement reason where error code duration seconds count track product'.split(' ')){
   const value=props?.[key];
   if(typeof value==='boolean'||Number.isFinite(value)||typeof value==='string'&&/^[a-z0-9_.: -]{1,100}$/i.test(value))clean[key]=value;
  }
  const qa=request.headers.get('x-shipsite-qa-visit');
  if(qa||request.headers.get('x-shipsite-probe')==='1')clean.probe=1;
  const hash=await crypto.subtle.digest('SHA-256',new TextEncoder().encode(qa||request.headers.get('CF-Connecting-IP')||'local'));
  const visitor='events:'+Array.from(new Uint8Array(hash)).join('-');
  const now=Date.now();
  await env.DB.prepare('DELETE FROM contact_limits WHERE expires < ?').bind(now).run();
  const rate=await env.DB.prepare('INSERT INTO contact_limits VALUES(?,?,1) ON CONFLICT(visitor) DO UPDATE SET hits=hits+1 RETURNING hits').bind(visitor,now+60000).first();
  if(rate.hits>240)return json({error:'rate_limit'},429);
  const id='evt_'+crypto.randomUUID().replaceAll('-','').slice(0,16);
  await env.DB.prepare('INSERT INTO shipsite_events(id,name,path,props,occurred_at,sid) VALUES(?,?,?,?,?,?)').bind(id,name,page,JSON.stringify(clean),new Date().toISOString(),'').run();
  return json({ok:true});
 }
 if(typeof data?.email!=='string'||!/^\S+@\S+\.\S+$/.test(data.email)||data.email.length>254||typeof data.message!=='string'||!data.message.trim()||data.message.length>6000)return json({error:'invalid_fields'},400);
 try{
 const visitor=Array.from(new Uint8Array(await crypto.subtle.digest('SHA-256',new TextEncoder().encode((env.SHIPSITE_ENVIRONMENT==='preview'&&request.headers.get('x-shipsite-qa-visit'))||request.headers.get('CF-Connecting-IP')||'local')))).join('-');
 const now=Date.now();
 await env.DB.prepare('DELETE FROM contact_limits WHERE expires < ?').bind(now).run();
 const rate=await env.DB.prepare('INSERT INTO contact_limits VALUES(?,?,1) ON CONFLICT(visitor) DO UPDATE SET hits=hits+1 RETURNING hits').bind(visitor,now+600000).first();
 if(rate.hits>10)return json({error:'rate_limit'},429);
 const id='msg_'+crypto.randomUUID().replaceAll('-','').slice(0,16);
 await env.DB.prepare('INSERT INTO shipsite_contact_messages(id,path,payload,created_at) VALUES(?,?,?,?)').bind(id,data.path==='/refund/'?'/refund/':'/contact/',JSON.stringify({name:typeof data.name==='string'?data.name.trim().slice(0,120):'',email:data.email.trim(),message:data.message.trim()}),new Date().toISOString()).run();
 return json({ok:true,id});
 }catch{return json({error:'storage_unavailable'},503)}
}
