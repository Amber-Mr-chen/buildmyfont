'use client';
import {useState} from 'react';
export function Contact({refund=false}:{refund?:boolean}){
 const [status,set]=useState(''),[busy,lock]=useState(false);
 return <form data-shipsite-contact="" className="ss-stack" onSubmit={async e=>{
 e.preventDefault(); const form=e.currentTarget;lock(true);set('Sending…');
 try{const response=await fetch('/api/_site/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify({...Object.fromEntries(new FormData(form)),path:location.pathname})});
 const result=await response.json();if(!response.ok||!result.ok)throw Error();set('Message stored. Reference: '+result.id);form.reset();}catch{set('Storage not confirmed. Check your connection and try again.')}finally{lock(false)}
 }}><label>Name<input name="name" maxLength={120}/></label><label>Reply email<input name="email" type="email" required maxLength={254}/></label><label>{refund?'Refund request — include your order reference':'Message'}<textarea name="message" required rows={5} maxLength={6000}/></label><button className="ss-button" type="submit" disabled={busy}>{refund?'Request refund':'Send message'}</button><p data-shipsite-status="" role="status" aria-live="polite">{status}</p></form>
}
