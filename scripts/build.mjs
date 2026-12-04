import {build} from 'esbuild';
import {readdir,readFile,mkdir,copyFile} from 'node:fs/promises';
import {join} from 'node:path';

async function assets(root, prefix='') {
  const output={};
  for(const entry of await readdir(root,{withFileTypes:true})) {
    const file=join(root,entry.name);
    const key=prefix+'/'+entry.name;
    if(entry.isDirectory()) Object.assign(output,await assets(file,key));
    else output[key]=(await readFile(file)).toString('base64');
  }
  return output;
}
await build({
  entryPoints:['server/worker.mjs'],outfile:'dist/server/index.js',bundle:true,
  format:'esm',platform:'browser',target:'es2022',
  plugins:[{name:'public-assets',setup(build){
    build.onResolve({filter:/^voltbyte:public$/},()=>({path:'public',namespace:'storefront'}));
    build.onLoad({filter:/.*/,namespace:'storefront'},async()=>({contents:JSON.stringify(await assets('public')),loader:'json'}));
  }}]
});
await mkdir('dist/.openai',{recursive:true});
await copyFile('.openai/hosting.json','dist/.openai/hosting.json');
