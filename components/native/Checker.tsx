'use client';
import {PrimaryAction} from "../Layout";
import {useState} from 'react';
import type {UiStrings} from '../../lib/ui-strings';
export function Checker({u}:{u:UiStrings}){
 const [file,F]=useState<File>(),[text,T]=useState(''),[state,S]=useState('idle'),[error,E]=useState(''),[result,R]=useState<string[]>([]);
 const busy=state==='working';
 async function check(){
 if(busy)return;
 if(!file||!text.trim())return E(!file?u.pick:u.typeCopy);
 if([...text].length>500)return E(u.tooLong);
 E('');S('working');
 const engine=await import('fontkit').catch(()=>null);
 if(!engine){S('error');return E(u.parser)}
 try{
 const font=engine.create(new Uint8Array(await file.arrayBuffer()));
 if('fonts' in font)throw Error();
 const flags:string[]=[];
 const canvas=document.createElement('canvas');canvas.width=canvas.height=512;
 const ctx=canvas.getContext('2d',{willReadFrequently:true})!;
 const scale=140/font.unitsPerEm;
 const chars=[...text];
 for(const [i,c] of chars.entries()){
 if(!font.hasGlyphForCodePoint(c.codePointAt(0)!)){flags.push(`${u.missing} ${c} ${u.position} ${i+1}`);continue}
 if(!i||!font.hasGlyphForCodePoint(chars[i-1].codePointAt(0)!))continue;
 const pair=font.layout(chars[i-1]+c);
 if(pair.glyphs.length!==2)continue;
 ctx.resetTransform();ctx.clearRect(0,0,512,512);ctx.translate(200,300);ctx.scale(scale,-scale);
 ctx.translate(-pair.positions[0].xAdvance,0);
 pair.glyphs.forEach((g,j)=>{const p=pair.positions[j];ctx.save();ctx.translate(p.xOffset,p.yOffset);ctx.fillStyle=j?'#0f0':'#f00';ctx.globalCompositeOperation='lighter';ctx.fill(new Path2D(g.path.toSVG()));ctx.restore();ctx.translate(p.xAdvance,p.yAdvance)});
 const a=ctx.getImageData(0,0,512,512).data;
 for(let k=0;k<a.length;k+=4)if(a[k]>180&&a[k+1]>180){flags.push(`${u.collision} ${chars[i-1]+c} ${u.position} ${i}–${i+1}`);break}
 }
 R(flags.length?flags:[u.clean]);S('result');
 }catch{E(u.badFont);S('error')}
 }
 return <div className="studio" data-operation="check-font" data-capability="check-font" data-state={state}>
 <label>{u.fileLabel}<input disabled={busy} data-tool-input="font" type="file" accept=".ttf,.otf,.woff2" onChange={e=>{F(e.target.files?.[0]);E('');S('idle')}}/></label>
 <label>{u.copyLabel}<input disabled={busy} data-tool-input="copy" value={text} onChange={e=>{T(e.target.value);E('');S('idle')}}/></label>
 <PrimaryAction className="ss-button" data-tool-primary="true" data-tool-run="check-font" aria-disabled={busy||!file||!text.trim()||undefined} onClick={check}>{busy?u.checking:!file?u.pick:!text.trim()?u.typeCopy:u.check}</PrimaryAction>
 {error&&<p role="alert">{error}</p>}
 <div role="status" data-tool-output="check-font" data-state={state}>{result.map(x=><p key={x}>{x}</p>)}</div></div>
}
