import {Font} from 'fonteditor-core';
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
function positioning(pairs:Pairs){
 const groups=new Map<number,number[]>();
 for(const pair of Object.keys(pairs).sort()){
  const id=pair.charCodeAt(0)-31;groups.set(id,[...(groups.get(id)||[]),pair.charCodeAt(1)-31,pairs[pair]])
 }
 const n=groups.size, sets:number[]=[],offsets:number[]=[];
 for(const set of groups.values()){offsets.push(10+2*n+2*sets.length);sets.push(set.length/2,...set)}
 const words=[1,0,10,30,44,1,0x4446,0x4c54,8,4,0,0,65535,1,0,1,0x6b65,0x726e,8,0,1,0,1,4,2,0,1,8,1,10+2*n+sets.length*2,4,0,n,...offsets,...sets,1,n,...groups.keys()];
 return words.flatMap(x=>[(x>>8)&255,x&255]);
}
export function build(style:string[],pairs:Pairs,version:number){
 const font=Font.create(),data=font.get(),family=`BuildMyFont V${version}`;
 Object.assign(data.name,{fontFamily:family,fontSubFamily:'Regular',fullName:family,uniqueSubFamily:family,postScriptName:`BuildMyFont-V${version}`,version:`Version ${version}.000`});
 Object.assign(data.head,{unitsPerEm:1000,created:1704067200000,modified:1704067200000});Object.assign(data.hhea,{ascent:800,descent:-200});
 const step=style.includes('wide')?138:83, radius=style.includes('bold')?55:30, tilt=style.includes('italic')?.18:0;
 data.glyf=[...'\0'+alphabet].map((c,index)=>{
 const paths=(index?skeleton[c]:'0006464000').split(' ').filter(Boolean);
 const points=paths.map(path=>Array.from({length:path.length/2},(_,i)=>{const y=660-100*Number(path[2*i+1]);return [step*Number(path[2*i])+tilt*y,y]}));
 const xs=points.flat().map(p=>p[0]),left=Math.min(...xs),advanceWidth=paths.length?Math.ceil(Math.max(...xs)-left)+2*radius+90:300;
 const contours=points.flatMap(path=>path.slice(1).map(([x,y],i)=>{
 const [a,b]=path[i],angle=Math.atan2(y-b,x-a),steps=style.includes('rounded')?8:1;
 return [0,1].flatMap(end=>Array.from({length:steps+1},(_,j)=>{
 const theta=angle+Math.PI*(.5-end-j/steps),r=steps===1?radius*Math.SQRT2:radius,t=steps===1?angle+Math.PI*(.25-end-j*.5):theta;
 return {x:Math.round((end?a:x)-left+radius+45+r*Math.cos(t)),y:Math.round((end?b:y)+r*Math.sin(t)),onCurve:true};
 }))}));
 return {name:index?'uni'+(31+index).toString(16).padStart(4,'0'):'.notdef',unicode:index?[31+index]:[],advanceWidth,leftSideBearing:45,contours,xMin:45,xMax:advanceWidth-45,yMin:-195,yMax:715};
 });
 if(Object.keys(pairs).length)Object.assign(data,{GPOS:positioning(pairs)});
 return font.write({type:'ttf',kerning:true,toBuffer:false});
}
