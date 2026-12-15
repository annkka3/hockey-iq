/* Build a self-contained Hockey IQ document. Install esbuild@0.25.12 and
   fflate@0.8.2 in the build tool directory, then run with source root as argument.
   All exercises and the original localStorage schema are unchanged. */
import fs from 'node:fs/promises';
import path from 'node:path';
import { gzipSync } from 'node:zlib';
import { build } from 'esbuild';
import { gunzipSync, strFromU8 } from 'fflate';

const root=path.resolve(process.argv[2]||'src');
const out=path.resolve(process.argv[3]||'out');
const data=await fs.readFile(path.join(root,'data/content.json'));
const packed=gzipSync(data,{level:9}).toString('base64');
if(strFromU8(gunzipSync(Buffer.from(packed,'base64')))!==data.toString('utf8'))throw Error('Embedded training data verification failed');
// Side-effect modules execute before entry body; initialize embedded content in
// its own module, which precedes the app module in the entry's import order.
const virtualData=`import {gunzipSync,strFromU8} from 'fflate';window.__HK_CONTENT=JSON.parse(strFromU8(gunzipSync(Uint8Array.from(atob(${JSON.stringify(packed)}),c=>c.charCodeAt(0)))));`;
const result=await build({
 stdin:{contents:"import './config.js'; import 'hk-embedded-content'; import './js/main.js';",resolveDir:root,sourcefile:'mobile-entry.js'},
 absWorkingDir:root,bundle:true,write:false,format:'iife',target:'safari13',minify:true,legalComments:'inline',
 plugins:[{name:'mobile-single-document',setup(b){
  b.onResolve({filter:/^hk-embedded-content$/},()=>({path:'embedded',namespace:'embedded'}));
  b.onLoad({filter:/.*/,namespace:'embedded'},()=>({contents:virtualData,loader:'js',resolveDir:root}));
  // Optional Firebase is deliberately separate; this deployed config is local-only.
  b.onResolve({filter:/^\.\.\/store\.js$/},()=>({path:'./store.js',external:true}));
  b.onLoad({filter:/(sprites|shot)\.js$/},async args=>{
    const s=await fs.readFile(args.path,'utf8');
    return {contents:s.replaceAll("../../img/sprites/","img/sprites/").replaceAll("import.meta.url","document.baseURI"),loader:'js',resolveDir:path.dirname(args.path)};
  });
 }}],
});
const js=result.outputFiles[0].text.replace(/<\/script/gi,'<\\/script');
const css=(await Promise.all(['style','shot','drills','eyes','catalog','vision'].map(n=>fs.readFile(path.join(root,'css',n+'.css'),'utf8')))).join('\n').replaceAll('../fonts/','fonts/');
let html=await fs.readFile(new URL('./mobile-template.html',import.meta.url),'utf8');
html=html.replace(/  <link rel="preload"[^\n]*\n/g,'').replace(/  <link rel="stylesheet"[^\n]*\n/g,'').replace(/  <script src="config\.js"><\/script>\n/,'').replace('</head>','<style>\n'+css+'\n</style>\n</head>');
const initStart=html.indexOf('  <script>\n    (function(){');
if(initStart<0)throw Error('Missing startup template');
html=html.slice(0,initStart)+`<script>
(function(){
 var status=document.getElementById('iq-startup-text');
 window.iqStartupFailed=function(){if(status&&document.getElementById('iq-startup'))status.textContent='Не удалось запустить тренировку. Нажми «Повторить запуск». Прогресс остаётся на устройстве.'};
 document.getElementById('iq-retry').textContent='Повторить запуск';
 document.getElementById('iq-retry').onclick=function(){location.reload()};
 setTimeout(function(){if(document.getElementById('iq-startup'))status.textContent='Запуск ещё не завершён. Можно повторить запуск.'},15000);
})();
</script>
<script>
try{
${js}
}catch(error){console.error('Hockey IQ: bundled startup',error);window.iqStartupFailed();}
</script>
<script>
// Register the offline worker only after the actual interface has rendered;
// never reload the document in response to a worker update.
(function(){
 if(!('serviceWorker' in navigator)||location.protocol!=='https:')return;
 function registerWhenReady(){
  if(document.getElementById('iq-startup'))return;
  navigator.serviceWorker.register('sw.js',{updateViaCache:'none'}).catch(function(e){console.warn('Offline cache unavailable',e)});
 }
 setTimeout(registerWhenReady,2500);
})();
</script>
</body>
</html>
`;
await fs.mkdir(out,{recursive:true});
await fs.writeFile(path.join(out,'play.html'),html);
await fs.writeFile(path.join(out,'index.html'),html);
console.log('Verified embedded content bytes:',data.length,'packed base64:',packed.length,'JS bytes:',Buffer.byteLength(js),'HTML bytes:',Buffer.byteLength(html),'gzip bytes:',gzipSync(html).length);
