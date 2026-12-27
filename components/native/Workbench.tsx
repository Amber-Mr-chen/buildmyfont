'use client';
import {PrimaryAction} from "../Layout";
import {useEffect,useState} from 'react';
import {design,describe,letter,type Design} from './font';
import {trace,normalize,bounds,infer,type Shape,type Outline} from './trace';
import type {UiStrings} from '../../lib/ui-strings';
function pathData(paths:Outline){return paths.map(row=>'M'+row.map(p=>`${p.x},${p.y}`).join('L')+'Z').join('')}
function Proof({text,d}:{text:string;d:Design}){
 let x=0;
 const glyphs=[...text].map((c,i)=>{const g=letter(c,d),left=x;x+=g.advance+(d.pairs[text.slice(i,i+2)]||0);return <path key={i} transform={`translate(${left},0)`} d={pathData(g.paths)}/>});
 return <svg className="ink" role="img" aria-label={text} viewBox={`-10 -900 ${x+20} 1200`}><title>{text}</title><g fill="currentColor" transform="scale(1,-1)">{glyphs}</g></svg>
}
type Draft={d:Design;shapes:Shape[];matched:string[];unknown:string[];text:string;second:string};
const valid=(s:string)=>/^[ -~]+$/.test(s)&&!!s.trim();
export function Workbench({id,u}:{id:string;u:UiStrings}){
 const home=id==='build-font',desktop=id==='desktop-font',logo=id==='logo-font';
 const [source,S]=useState(home||desktop?'style':logo?'logo':id==='hand-font'?'hand':'image');
 const image=source!=='style', [file,F]=useState<File>(),[name,N]=useState('Market'),[text,T]=useState('NIGHT MARKET'),[style,P]=useState('bold narrow'),[second,B]=useState('WAVE'),[order,O]=useState(''),[revision,V]=useState('');
 const [draft,D]=useState<Draft>(),[history,H]=useState<Draft[]>([]),[selected,A]=useState<number[]>([]),[focus,G]=useState(''),[error,E]=useState(''),[busy,W]=useState(false),[threshold,Q]=useState(150),[invert,I]=useState(false);
 const missing=image?!file:!style.trim(),d=draft?.d;
 const [saved,Save]=useState<Draft[]>([]),[notice,Notify]=useState(''),[layout,L]=useState('wide');
 useEffect(()=>{try{const list=JSON.parse(localStorage.getItem('bmf.designs.1')||'[]');if(Array.isArray(list))Save(list)}catch{Notify(u.saveFail)}},[]);
 function save(){if(!draft)return;try{const next=[draft,...saved];localStorage.setItem('bmf.designs.1',JSON.stringify(next));Save(next);Notify(`${u.savedText}: ${draft.d.name} ${draft.text}`)}catch{Notify(u.saveFail)}}
 function pick(f?:File){if(!f)return;F(f);if(!image)S('image');E('')}
 function change(next:Draft){if(draft)H([...history.slice(-29),draft]);D(next);A([]);E('')}
 function edit(props:Partial<Design>){if(draft)change({...draft,d:{...draft.d,...props}})}
 async function run(sample=false){
 if(busy)return;
 const headline=sample?'NIGHT MARKET':home||desktop?text:logo?revision:order;
 if(!sample&&missing||!valid(headline)||desktop&&!valid(second)){E(u.invalidDraft);return}
 W(true);E('');try{
 await new Promise(r=>setTimeout(r,40));
 const shapes=!sample&&image&&file?await trace(file,threshold,invert):[];
 if(!sample&&image&&!shapes.length)throw Error();
 const desc=describe(sample?'bold narrow':image?'':style),model=design(sample?'Market':name,desc.matched);
 if(!sample&&image)Object.assign(model,infer(shapes));
 for(const c of new Set(headline+(desktop?second:'')))letter(c,model);
 change({d:model,shapes,text:headline,second:desktop?second:'',...desc});G(headline.trim()[0]);
 }catch{E(u.invalidDraft)}finally{W(false)}
 }
 function map(){if(!draft)return;
 const chars=[...order];if(!valid(order)||order.includes(' ')||chars.length!==draft.shapes.length||new Set(chars).size!==chars.length){E(u.mapError);return}
 const originals=Object.fromEntries(chars.map((c,i)=>[c,normalize(draft.shapes[i])]));
 const next={...draft.d,originals,locked:{},redraw:{}};try{chars.forEach(c=>letter(c,next));edit(next);G(chars[0])}catch{E(u.mapError)}
 }
 function combine(remove=false){if(!draft||selected.length<(remove?1:2))return;
 const merged=bounds(selected.flatMap(i=>draft.shapes[i].paths));
 change({...draft,shapes:draft.shapes.flatMap((s,i)=>!selected.includes(i)?[s]:i===Math.min(...selected)&&!remove?[merged]:[])})}
 const state=busy?'working':error?'error':draft?'result':'idle';
 const chars=draft?[...new Set(draft.text+draft.second+Object.keys(draft.d.originals).join(''))].filter(c=>c!==' '):[];
 const c=chars.includes(focus)?focus:chars[0];
 const field=(label:string,key:string,value:string,set:(s:string)=>void)=><label>{label}<input data-tool-input={key} maxLength={100} value={value} onChange={e=>{set(e.target.value);E('')}}/></label>;
 return <div className="studio" data-operation={id} data-capability={id} data-state={state}>
 <fieldset disabled={busy} className="inputs">
 {home&&<><label>{u.sourceLabel}<select data-tool-input="bmsource" value={source} onChange={e=>S(e.target.value)}>{['style','image','logo','hand','test'].map((k,i)=><option value={k} key={k}>{[u.styleSource,u.imageSource,u.logoSource,u.handSource,u.testSource][i]}</option>)}</select></label>{field(u.nameLabel,'bmname',name,N)}</>}
 {!desktop&&<label className="pick" onDragOver={e=>e.preventDefault()} onDrop={e=>{e.preventDefault();if(e.dataTransfer.files[0])pick(e.dataTransfer.files[0])}}>{u.chooseImage}<input type="file" accept="image/png,image/jpeg,image/webp" data-tool-input="bmfile" onChange={e=>pick(e.target.files?.[0])}/>{image&&file?.name}</label>}
 {image?<>
 {field(u.orderLabel,'bmorder',order,O)}<details><summary>{u.moreInk}</summary><label>{u.thresholdLabel} <output>{threshold}</output><input type="range" min="1" max="254" value={threshold} onChange={e=>Q(+e.target.value)}/></label><label><input type="checkbox" checked={invert} onChange={e=>I(e.target.checked)}/>{u.invertInk}</label></details></>:field(u.styleLabel,'bmstyle',style,P)}
 {(home||desktop)&&field(u.headLabel,home?'headline':'first',text,T)}{desktop&&field(u.secondLabel,'second',second,B)}{logo&&field(u.reviseLabel,'revision',revision,V)}
 </fieldset>
 <PrimaryAction className="ss-button" data-tool-primary="true" data-tool-run={id} aria-disabled={busy||missing||undefined} onClick={()=>run()}>{busy?u.workingInk:missing?image?u.chooseImage:u.styleLabel:u.startInk}</PrimaryAction>
 {home&&!draft&&<button type="button" data-shipsite-sample="" data-shipsite-example="" disabled={busy} onClick={()=>run(true)}>{u.sampleType}</button>}
 {error&&<p role="alert">{error}</p>}
 <div data-tool-output={id} data-state={state}>{draft&&d&&<>
 <div className="specimen" data-layout={layout}><Proof text={draft.text} d={d}/>{draft.second&&<Proof text={draft.second} d={d}/>}</div>
 <p role="status">{draft.text} {draft.second} {draft.matched.join(', ')} {draft.unknown.length>0&&u.ignoredInk+draft.unknown.join(', ')}</p>
 {draft.shapes.length>0&&<><p>{draft.shapes.length} {u.shapesCount}, {Object.keys(d.originals).length} {u.mappedCount}, {Object.keys(d.locked).length} {u.lockedCount}</p>
 <div className="shapes">{draft.shapes.map((s,i)=><button key={i} data-shape={i} aria-label={`${u.shapeLabel} ${i+1}`} aria-pressed={selected.includes(i)} onClick={()=>A(selected.includes(i)?selected.filter(j=>i!==j):[...selected,i])}><svg width="40" height="50" viewBox={`${s.x} ${s.y} ${s.w} ${s.h}`}><path fill="currentColor" d={pathData(s.paths)}/></svg></button>)}</div>
 <button disabled={selected.length<2} onClick={()=>combine()}>{u.combineInk}</button><button disabled={!selected.length} onClick={()=>combine(true)}>{u.discardInk}</button><button onClick={map}>{u.mapInk}</button><button disabled={!Object.keys(d.originals).length} onClick={()=>edit({locked:{...d.locked,...Object.fromEntries(Object.keys(d.originals).map(k=>[k,letter(k,d)]))}})}>{u.lockInk}</button></>}
 <div className="axes">{(['weight','width','slant','spacing'] as const).map((k,i)=><label key={k}>{[u.weightLabel,u.widthLabel,u.slantLabel,u.spaceLabel][i]} <output>{d[k]}</output><input type="range" min={[12,65,-24,20][i]} max={[65,160,24,240][i]} value={d[k]} onChange={e=>edit({[k]:+e.target.value})}/></label>)}</div>
 <label>{u.pickLetter}<select value={c} onChange={e=>G(e.target.value)}>{chars.map(x=><option key={x}>{x}</option>)}</select></label>
 <button onClick={()=>{const locked={...d.locked};if(locked[c])delete locked[c];else locked[c]=letter(c,d);edit({locked})}}>{d.locked[c]?u.unlockLabel:u.lockLabel}</button>
 <button disabled={!!d.locked[c]} onClick={()=>edit({redraw:{...d.redraw,[c]:(d.redraw[c]||0)+1}})}>{u.redrawLabel}</button>
 <button disabled={!history.length} onClick={()=>{D(history.at(-1));H(history.slice(0,-1));A([]);E('')}}>{u.undoLabel}</button>
 <label>{u.sceneLabel}<select value={layout} onChange={e=>L(e.target.value)}><option value="wide">{u.wideLabel}</option><option value="square">{u.squareLabel}</option><option value="portrait">{u.portraitLabel}</option></select></label>
 <button onClick={()=>L('wide')}>{u.resetLabel}</button>
 <button onClick={save}>{u.saveText}</button>
 <button onClick={async()=>{try{await navigator.clipboard.writeText(draft.text);Notify(`${u.copiedText}: ${draft.text}`)}catch{Notify(u.copyFail)}}}>{u.copyText}</button>
 </>}</div>
 {saved.length>0&&<details><summary>{u.saveList}</summary>{saved.map((v,i)=><button key={i} onClick={()=>{change(v);N(v.d.name);T(v.text);B(v.second);Notify(`${u.restoreText}: ${v.d.name}`)}}>{u.restoreText} {v.d.name}: {v.text}</button>)}</details>}
 {notice&&<p role="status">{notice}</p>}</div>
}
