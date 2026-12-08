import {readFile,writeFile} from 'node:fs/promises';
const root=new URL('../preview-build/',import.meta.url);
let html=await readFile(new URL('index.html',root),'utf8');
const script=html.match(/<script type="module" crossorigin src="\/([^"]+)"><\/script>/);
const css=html.match(/<link rel="stylesheet" crossorigin href="\/([^"]+)">/);
if(!script || !css) throw new Error('Standalone build asset tags not found');
const js=await readFile(new URL(script[1],root),'utf8');
const style=await readFile(new URL(css[1],root),'utf8');
html=html.replace(script[0],'').replace(css[0],()=>'<style>'+style+'</style>')
  .replace('</body>',()=>'<script type="module">'+js.replace(/<\/script/gi,'<\\/script')+'</script></body>');
await writeFile(new URL('event-desk-preview.html',root),html);
