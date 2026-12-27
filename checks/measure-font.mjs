import {buildSync} from 'esbuild';
import {createRequire} from 'node:module';
import {create} from 'fontkit';
import {mkdirSync} from 'node:fs';
mkdirSync('.cache',{recursive:true});
buildSync({entryPoints:['components/native/font.ts'],bundle:true,packages:'external',platform:'node',outfile:'.cache/font-test.cjs'});
const f=createRequire(import.meta.url)('../.cache/font-test.cjs');
function check(name,ok,value,detail){console.log('MEASURE '+JSON.stringify({name,ok,value,unit:'font units',detail}));if(!ok)process.exitCode=1}
const widths=[];
for(const style of [['bold','narrow'],['square','italic'],['light','wide']]){
 const bytes=Buffer.from(f.build(style,{AV:-20},1)),font=create(bytes);
 const glyphs=[...f.alphabet].map(c=>font.glyphForCodePoint(c.charCodeAt(0)));
 const width=font.layout('AV').advanceWidth;
 check(style.join(' '),bytes.readUInt32BE()===65536&&font.numGlyphs===96&&glyphs.every((g,i)=>g.id===i+1&&g.advanceWidth>0&&(!i||g.path.commands.length>2))&&width===glyphs[33].advanceWidth+glyphs[54].advanceWidth-20,width,'TTF readback: 95 ASCII mappings, outlines, advance and AV pair');widths.push(width);
}
check('distinct styles',new Set(widths).size===3,widths[1]-widths[0],'AV widths must differ');
for(const [format,magic] of [['ttf',65536],['otf',0x4f54544f],['woff2',0x774f4632]]){
 const bytes=Buffer.from(await f.compileAsync(f.design('Market',['bold']),1,f.coverage,format));
 const font=create(bytes);
 check(format,bytes.readUInt32BE()===magic&&font.numGlyphs===70&&[...f.coverage].every(c=>{const g=font.glyphForCodePoint(c.charCodeAt(0));return g.id&&g.advanceWidth>0&&(c===' '||g.path.commands.length>2)}),font.numGlyphs,'69 supported characters and .notdef');
}
