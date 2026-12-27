import * as ot from 'opentype.js';
import {Font, woff2} from 'fonteditor-core';
/** The supported English coverage: 26 capitals, 26 lowercase letters, 10 digits, space and six basic punctuation marks. */
export const coverage = "ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789 .,!?'-";
export const alphabet=Array.from({length:95},(_,i)=>String.fromCharCode(i+32)).join('');
// Five columns, nine rows. Points encoded as x,y; spaces lift the pen.
const skeleton:Record<string,string>={};
function map(chars:string,paths:string){const list=paths.split('|');if(list.length!==chars.length)throw Error(chars);[...chars].forEach((c,i)=>skeleton[c]=list[i])}
map('ABCDEFGHIJKLMNOPQRSTUVWXYZ','0602204246 0343|06003041423303 3344453606|4130100105163645|06002041452606|40000646 0333|400006 0333|41301001051636454323|0006 0343 4046|0040 2026 0646|104045361605|0006 400346|000646|0600234046|06004640|103041453616050110|06003041423303|103041453616050110 2446|06003041423303 2346|413010010213334445361605|0040 2026|000516364540|0004264440|000616234640|0046 4006|002340 2326|00400646');
map('abcdefghijklmnopqrstuvwxyz','0312324346 4414051646|0006 0312324345361605|4332120305163645|4046 4332120305163645|04444332120305163645|302126 1232|42471808 4332120305163645|0006 0312324346|2020 2226|3030 32372818|0006 420446|202536|0602262226 22324346|0206 0312324346|123243453616050312|0208 0312324345361605|4248 4332120305163645|0206 031242|423212031434453606|10152636 0232|0205163645 4246|022642|020616244642|0246 0642|022642 261808|02420646');
map('0123456789','103041453616050110 0531|012026 0646|01103041420646|0040233344453606|4046 300444|400003334445361606|30020305163645433303|004016|13334241301001021304051636454433|1606454130100102133342');
map(alphabet.slice(0,16),'|2024 2626|1012 3032|2016 4036 0242 0444|41311102133344351505 2026|0640 0010110100 3545463635|463420100102463616050443|2022|30212536|10212516|0242 1034 1430|0343 2125|2517|0343|2626|0640');
map(':;<=>?@','2222 2525|2222 2517|410345|0242 0444|014305|01103041422324 2626|35332325354541301001051636');
map('[\\]^_`','30202636|0046|10202616|022042|0646|1021');map('{|}~','30212213242536|2026|10212233242516|0413243342');
export type Pairs=Record<string,number>;
// OpenType PairPos format 1, DFLT script, xAdvance on the first glyph.
function positioning(pairs:Pairs,chars:string){
 const groups=new Map<number,number[]>();
 for(const pair of Object.keys(pairs).sort()){
  const id=chars.indexOf(pair[0]);groups.set(id,[...(groups.get(id)||[]),chars.indexOf(pair[1]),pairs[pair]])
 }
 const n=groups.size, sets:number[]=[],offsets:number[]=[];
 for(const set of groups.values()){offsets.push(10+2*n+2*sets.length);sets.push(set.length/2,...set)}
 const words=[1,0,10,30,44,1,0x4446,0x4c54,8,4,0,0,65535,1,0,1,0x6b65,0x726e,8,0,1,0,1,4,2,0,1,8,1,10+2*n+sets.length*2,4,0,n,...offsets,...sets,1,n,...groups.keys()];
 return words.flatMap(x=>[(x>>8)&255,x&255]);
}
import {union,bounds,type Outline} from './trace';
export type Settings={width:number;weight:number;slant:number;spacing:number;rounded:boolean};
export type Letter={paths:Outline;advance:number};
export type Design=Settings & {name:string;originals:Record<string,Outline>;locked:Record<string,Letter>;redraw:Pairs;baseline:Pairs;pairs:Pairs};
export function describe(prompt:string){
 const words=prompt.toLowerCase().match(/[\p{L}0-9]+/gu)||[];
 const axes=[['light','bold'],['narrow','wide'],['upright','italic'],['square','rounded']];
 const matched=axes.map(axis=>words.filter(w=>axis.includes(w)).at(-1)).filter(Boolean) as string[];
 return {matched,unknown:words.filter(w=>!axes.flat().includes(w))};
}
export function design(name:string,style:string[]):Design{
 return {name,weight:style.includes('light')?26:style.includes('bold')?56:41,width:style.includes('wide')?138:style.includes('narrow')?82:108,slant:style.includes('italic')?18:0,rounded:!style.includes('square'),spacing:90,originals:{},locked:{},redraw:{},baseline:{},pairs:{}};
}
function stroke(c:string,d:Design){
 const variant=(d.redraw[c]||0)%4,step=d.width*[1,.88,1.12,.96][variant],radius=d.weight;
 const paths=(c==='\0'?'0006464000':skeleton[c]).split(' ').filter(Boolean);
 const points=paths.map(path=>Array.from({length:path.length/2},(_,i)=>{
 const row=Number(path[2*i+1]);const y=660-100*row+(row===3?[0,50,-45,25][variant]:0);return [step*Number(path[2*i]),y]}));
 return points.flatMap(path=>path.slice(1).map(([x,y],i)=>{
 const [a,b]=path[i],angle=Math.atan2(y-b,x-a),steps=(variant===3?!d.rounded:d.rounded)?8:1;
 return [0,1].flatMap(end=>Array.from({length:steps+1},(_,j)=>{
 const theta=angle+Math.PI*(.5-end-j/steps),r=steps===1?radius*Math.SQRT2:radius,t=steps===1?angle+Math.PI*(.25-end-j*.5):theta;
 return {x:Math.round((end?a:x)+r*Math.cos(t)),y:Math.round((end?b:y)+r*Math.sin(t)),onCurve:true};
 }))}));
}
export function letter(c:string,d:Design):Letter{
 if(c===' ')return {paths:[],advance:220+d.spacing};
 if(d.locked[c])return d.locked[c];
 const original=d.originals[c]&&!d.redraw[c];
 const raw=original?d.originals[c]:stroke(c,d);
 const paths=union(raw.map(path=>path.map(p=>({...p,x:Math.round(p.x+p.y*d.slant/100),y:p.y+(d.baseline[c]||0)}))));
 const box=bounds(paths);if(!(box.h>0&&box.w>0))throw Error(c);
 for(const path of paths)for(const p of path)p.x+=Math.floor(d.spacing/2)-box.x;
 return {paths,advance:box.w+d.spacing};
}
export function compile(d:Design,version:number,coverage:string,format:'ttf'|'otf'|'woff'='ttf'){
 const font=Font.create(),data=font.get(),family=`${d.name.trim().slice(0,36)||'BuildMyFont'} V${version}`;
 Object.assign(data.name,{fontFamily:family,fontSubFamily:'Regular',fullName:family,uniqueSubFamily:family,postScriptName:family.replace(/[^A-Za-z0-9-]/g,''),version:`Version ${version}.000`});
 Object.assign(data.head,{unitsPerEm:1000,created:1704067200000,modified:1704067200000});Object.assign(data.hhea,{ascent:840,descent:-260});
 const chars='\0 '+[...alphabet.slice(1)].filter(c=>coverage.includes(c)).join('');
 data.glyf=[...chars].map((c,index)=>{
 const {paths:contours,advance:advanceWidth}=letter(c,d),b=bounds(contours);
 const [xMin,xMax,yMin,yMax]=contours.length?[b.x,b.x+b.w,b.y,b.y+b.h]:[0,0,0,0];
 return {name:index?'uni'+c.charCodeAt(0).toString(16).padStart(4,'0'):'.notdef',unicode:index?[c.charCodeAt(0)]:[],advanceWidth,leftSideBearing:xMin,contours,xMin,xMax,yMin,yMax};
 });
 const pairs=Object.fromEntries(Object.entries(d.pairs).filter(([p])=>p.length===2&&[...p].every(c=>chars.includes(c))));
 if(Object.keys(pairs).length)Object.assign(data,{GPOS:positioning(pairs,chars)});
 if(format==='otf'){
  const glyphs=data.glyf.map((g,i)=>{
   const path=new ot.Path();
   for(const contour of g.contours){
    contour.forEach(({x,y},j)=>j?path.lineTo(x,y):path.moveTo(x,y));path.close();
   }
   return new ot.Glyph({name:g.name,unicode:i?chars.charCodeAt(i):undefined,path,advanceWidth:g.advanceWidth});
  });
  return new ot.Font({familyName:family,styleName:'Regular',unitsPerEm:1000,ascender:840,descender:-260,glyphs}).toArrayBuffer();
 }
 const type=format;
 return font.write({type,kerning:true,toBuffer:false}) as ArrayBuffer;
}
export async function compileAsync(d:Design,version:number,coverage:string,format:'ttf'|'otf'|'woff'|'woff2'='ttf'){
 if(format==='woff2'){
  await woff2.init('/woff2.wasm');
  const ttf=compile(d,version,coverage,'ttf');
  return new Uint8Array(woff2.encode(ttf)).buffer;
 }
 return compile(d,version,coverage,format);
}
export function build(style:string[],pairs:Pairs,version:number){return compile({...design('',style),pairs},version,alphabet)}
