import Clipper from 'clipper-lib';
export type Outline={x:number;y:number;onCurve:boolean}[][];
export type Shape={x:number;y:number;w:number;h:number;paths:Outline};
export function union(paths:Outline, tolerance=0){
 const c=new Clipper.Clipper(), result:Clipper.Paths=[];
 c.AddPaths(paths.map(path=>path.map(({x,y})=>({X:x,Y:y}))),Clipper.PolyType.ptSubject,true);
 c.Execute(Clipper.ClipType.ctUnion,result,Clipper.PolyFillType.pftNonZero,Clipper.PolyFillType.pftNonZero);
 return (tolerance?Clipper.Clipper.CleanPolygons(result,tolerance):result).filter(p=>p.length>=3).map(path=>path.reverse().map(({X:x,Y:y})=>({x,y,onCurve:true})));
}
export function bounds(paths:Outline):Shape{
 let x=Infinity,y=Infinity,right=-Infinity,bottom=-Infinity;
 for(const path of paths)for(const p of path){x=Math.min(x,p.x);y=Math.min(y,p.y);right=Math.max(right,p.x);bottom=Math.max(bottom,p.y)}
 return {x,y,w:right-x,h:bottom-y,paths};
}
// Flood-fill connected ink, then union horizontal pixel runs to preserve counters.
export async function trace(file:File,threshold:number,inverted=false){
 const img=new Image(),url=URL.createObjectURL(file);img.src=url;
 try{await img.decode()}finally{URL.revokeObjectURL(url)}
 const canvas=document.createElement('canvas'),scale=Math.min(1,1400/Math.max(img.width,img.height));
 const w=canvas.width=Math.max(1,Math.round(img.width*scale)),h=canvas.height=Math.max(1,Math.round(img.height*scale));
 const ctx=canvas.getContext('2d')!;ctx.fillStyle=inverted?'black':'white';ctx.fillRect(0,0,w,h);ctx.drawImage(img,0,0,w,h);
 const rgba=ctx.getImageData(0,0,w,h).data,ink=new Uint8Array(w*h),queue=new Int32Array(w*h),shapes:Shape[]=[];
 for(let i=0;i<w*h;i++){const j=i*4;ink[i]=Number(((rgba[j]*.299+rgba[j+1]*.587+rgba[j+2]*.114)<threshold)!==inverted)}
 for(let i=0;i<ink.length;i++){
 if(ink[i]!==1)continue;
 let end=1;queue[0]=i;ink[i]=2;
 for(let n=0;n<end;n++){
 const p=queue[n],x=p%w;
 for(let dx=Math.max(-1,-x);dx<=Math.min(1,w-x-1);dx++)for(let dy=-w;dy<=w;dy+=w){const k=p+dx+dy;if(ink[k]===1){ink[k]=2;queue[end++]=k}}
 }
 if(end<Math.max(3,w*h/120000))continue;
 const paths:Outline=[];
 for(let n=0;n<end;n++){
 const p=queue[n],x=p%w,y=Math.floor(p/w);if(x&&ink[p-1]===2)continue;
 let r=x+1;while(r<w&&ink[y*w+r]===2)r++;
 paths.push([[x,y],[r,y],[r,y+1],[x,y+1]].map(([x,y])=>({x,y,onCurve:true})));
 }
 if(paths.length>14000)throw RangeError();
 const outlines=union(paths,.74);if(outlines.length)shapes.push(bounds(outlines));
 if(shapes.length>180)throw RangeError();
 }
 return shapes.sort((a,b)=>a.x-b.x||a.y-b.y);
}
export function normalize(s:Shape,baseline=0):Outline{
 const scale=Math.min(600/s.h,1000/s.w);
 return s.paths.map(path=>path.map(p=>({...p,x:Math.round((p.x-s.x)*scale),y:60+baseline+Math.round((s.y+s.h-p.y)*scale)})));
}
export function infer(shapes:Shape[]){
 const median=(ns:number[])=>ns.sort((a,b)=>a-b)[Math.floor(ns.length/2)];
 const ratio=median(shapes.map(s=>s.w/s.h).filter(n=>n>.3))||.65;
 const widths=shapes.flatMap(s=>{const result:number[]=[];for(let i=1;i<10;i++){
 const y=s.y+s.h*i/10,xs:number[]=[];
 for(const path of s.paths)path.forEach((p,j)=>{const q=path[(j+1)%path.length];if((p.y>y)!==(q.y>y))xs.push(p.x+(q.x-p.x)*(y-p.y)/(q.y-p.y))});
 xs.sort((a,b)=>a-b);for(let j=1;j<xs.length;j+=2)result.push((xs[j]-xs[j-1])*600/s.h)
 }return result});
 return {width:Math.round(Math.max(60,Math.min(155,150*ratio))),weight:Math.round(Math.max(14,Math.min(65,(median(widths)||80)/2)))};
}
