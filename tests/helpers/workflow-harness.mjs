import {DatabaseSync} from 'node:sqlite';
import {createServer} from 'vite';
import {readFile,readdir} from 'node:fs/promises';
export async function harness(){
 const db=new DatabaseSync(':memory:');for(const file of (await readdir('drizzle')).filter(f=>f.endsWith('.sql')).sort())db.exec(await readFile(`drizzle/${file}`,'utf8'));
 const bind=(sql,args=[])=>({bind:(...a)=>bind(sql,a),async first(){return db.prepare(sql).get(...args)||null},async all(){return {results:db.prepare(sql).all(...args)}},async run(){const r=db.prepare(sql).run(...args);return {success:true,meta:{changes:Number(r.changes)}}}});
 const adapter={prepare:sql=>bind(sql),async batch(statements){db.exec('BEGIN');try{const results=[];for(const s of statements)results.push(await s.run());db.exec('COMMIT');return results}catch(e){db.exec('ROLLBACK');throw e}}};
 const vite=await createServer({configFile:false,appType:'custom',server:{middlewareMode:true,hmr:false},plugins:[{name:'isolated-workflow-env',enforce:'pre',resolveId(id){if(id==='cloudflare:workers'||id.endsWith('chatgpt-auth')||id==='virtual:workflow-state')return '\0workflow-state'},load(id){if(id==='\0workflow-state')return 'export const env={};export const state={user:null};export async function getChatGPTUser(){return state.user}';}}]});
 const mod=await vite.ssrLoadModule('virtual:workflow-state');mod.env.DB=adapter;const media=new Map();mod.env.MEDIA={async put(key,bytes,options){media.set(key,{bytes:new Uint8Array(bytes),type:options?.httpMetadata?.contentType})},async delete(key){media.delete(key)},async get(key){const item=media.get(key);return item?{body:item.bytes,writeHttpMetadata(headers){headers.set('content-type',item.type)}}:null}};
 const designs=await vite.ssrLoadModule('/app/api/designs/route.ts'),designPhotos=await vite.ssrLoadModule('/app/api/designs/photo/route.ts');
 const projects=await vite.ssrLoadModule('/app/api/customer-projects/route.ts'),moderation=await vite.ssrLoadModule('/app/api/moderation/route.ts'),verification=await vite.ssrLoadModule('/app/api/verification/route.ts');
 const api=await vite.ssrLoadModule('/app/api/jobs/route.ts'),social=await vite.ssrLoadModule('/app/api/social/route.ts'),messages=await vite.ssrLoadModule('/app/api/messages/[id]/route.ts'),profile=await vite.ssrLoadModule('/app/api/membership/route.ts'),pricing=await vite.ssrLoadModule('/app/api/pricing/route.ts');
 const user=id=>({id,email:`${id}@example.test`,displayName:id});
 const call=async(actor,body,route=api)=>{mod.state.user=actor?user(actor):null;const r=await route.POST(new Request('http://test/api',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(body)}));return {status:r.status,body:await r.json()}};
 return {db,media,designs,designPhotos,api,projects,moderation,verification,social,messages,profile,pricing,state:mod.state,user,call,close:async()=>{await vite.close();db.close()}};
}
