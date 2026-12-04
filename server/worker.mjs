import {api} from './api.mjs';
import {assetPath,assetResponse} from './static.mjs';
import files from 'voltbyte:public';

export default {
  async fetch(request,env) {
    const url=new URL(request.url);
    if(url.pathname.startsWith('/api/'))return api(request,env.DB,{clientId:env.GOOGLE_CLIENT_ID,clientAddress:request.headers.get("CF-Connecting-IP")});
    const path=assetPath(url.pathname);
    const data=files[path];
    const bytes=typeof data==='string'?Uint8Array.from(atob(data),c=>c.charCodeAt(0)):null;
    return assetResponse(request,bytes,path);
  }
};
