import {createServer} from 'node:http';
import {existsSync} from 'node:fs';
import {readFile} from 'node:fs/promises';
import {fileURLToPath} from 'node:url';
import {resolve} from 'node:path';
import {openDatabase} from './sqlite.mjs';
import {api} from './api.mjs';
import {assetPath,assetResponse} from './static.mjs';

const envFile = fileURLToPath(new URL('../.env',import.meta.url));
if (existsSync(envFile)) process.loadEnvFile(envFile);
const db = openDatabase(process.env.VOLTBYTE_DB || fileURLToPath(new URL('../data/voltbyte.sqlite',import.meta.url)));
const publicDir = fileURLToPath(new URL('../public/',import.meta.url));
const host=process.env.HOST || '127.0.0.1';
const server=createServer(async (incoming,outgoing)=>{
  try {
    const url=new URL(incoming.url,'http://'+incoming.headers.host);
    const chunks=[];
    let length=0;
    for await (const chunk of incoming) {
      length+=chunk.length;
      if (length>16384) {outgoing.writeHead(413).end();return;}
      chunks.push(chunk);
    }
    const request=new Request(url,{method:incoming.method,headers:incoming.headers,body:chunks.length?Buffer.concat(chunks):undefined});
    let response;
    if (url.pathname.startsWith('/api/')) response=await api(request,db,{clientId:process.env.GOOGLE_CLIENT_ID,clientAddress:incoming.socket.remoteAddress});
    else {
      const path=assetPath(url.pathname);
      let bytes;
      if (/^\/(?:assets\/)?[a-zA-Z0-9_-]+\.[a-z0-9]+$/.test(path)) {
        try {bytes=await readFile(resolve(publicDir,'.'+path));}
        catch(error){if(error.code!=='ENOENT')throw error;}
      }
      response=assetResponse(request,bytes,path);
    }
    outgoing.writeHead(response.status,Object.fromEntries(response.headers));
    outgoing.end(Buffer.from(await response.arrayBuffer()));
  } catch(error) {
    console.error('Voltbyte HTTP:',error.message);
    outgoing.writeHead(500).end();
  }
});
server.listen(Number(process.env.PORT||3000),host,()=>console.log('Voltbyte http://'+host+':'+server.address().port));
for(const signal of ['SIGINT','SIGTERM'])process.on(signal,()=>server.close(()=>{db.close();process.exit(0)}));
