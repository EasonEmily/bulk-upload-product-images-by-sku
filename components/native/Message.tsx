'use client';
import {useState} from 'react';
import type {UiStrings} from '@/lib/ui-strings';
import {PrimaryAction} from '../Layout';
export default function Message({t}:{t:UiStrings}){
 const [status,set]=useState('');const busy=status===t.sending;
 return <form className="message" data-shipsite-contact aria-busy={busy} onSubmit={async e=>{
 e.preventDefault(); if(busy)return; const form=e.currentTarget;set(t.sending);
 try{const response=await fetch('/api/_site/contact',{method:'POST',headers:{'Content-Type':'application/json'},body:JSON.stringify(Object.fromEntries(new FormData(form)))});if(!response.ok||!(await response.json()).ok)throw Error();form.reset();set(t.sent)}catch{set(t.failed)}
 }}>
 <label>{t.replyEmail}<input type="email" autoComplete="email" name="email" maxLength={254} required readOnly={busy}/></label>
 <label>{t.messageLabel}<textarea name="message" rows={6} maxLength={4000} required readOnly={busy}/></label>
 <PrimaryAction type="submit" disabled={busy}>{busy?t.sending:t.sendMessage}</PrimaryAction>
 <p data-shipsite-status role="status" aria-live="polite">{status}</p></form>
}
