import { createHash,timingSafeEqual } from "node:crypto";
import { existsSync,readFileSync,realpathSync } from "node:fs";
import { join,isAbsolute,resolve,sep } from "node:path";
import { DatabaseSync } from "node:sqlite";
export const project="furnecto",origin="https://furnecto.com",path="/rehber";
export const hash=(v:string|Uint8Array)=>createHash("sha256").update(v).digest("hex");
type Draft={id:string;project:string;title:string;body:string;excerpt:string;seo_title:string;social_text:string;cover_brief:string;tags:string[];sources:string[]};
type Row={id:string;rid:number;payload:string;fingerprint:string;status:string;at:number|null;cover:Uint8Array|null;cover_hash:string|null};
export function base(){
 const raw=process.env.FURNECTO_DATA_DIR;
 if(!raw||!isAbsolute(raw))throw Error("Özel veri dizini hazır değil.");
 const d=realpathSync(raw),root=realpathSync(process.cwd());
 if(d===root||d.startsWith(root+sep))throw Error("Veri dizini uygulama dışında olmalıdır.");
 return d;
}
export function authorize(req:Request){
 const token=req.headers.get("x-hayalet-key")??"";
 if(!/^hes1_[a-f0-9]{64}$/.test(token))return false;
 try{
  const config=JSON.parse(readFileSync(join(base(),"hayalet-connection.json"),"utf8"));
  return config.project===project&&/^[a-f0-9]{64}$/.test(config.hash)&&timingSafeEqual(Buffer.from(config.hash,"hex"),Buffer.from(hash(token),"hex"));
 }catch{return false}
}
export function database(create=false):DatabaseSync|null {
 const file=join(base(),"hayalet-editorial.sqlite");
 if(!create&&!existsSync(file))return null;
 const db=new DatabaseSync(file);db.exec("PRAGMA busy_timeout=5000");
 if(create)db.exec("CREATE TABLE IF NOT EXISTS articles (id TEXT PRIMARY KEY,rid INTEGER NOT NULL,payload TEXT NOT NULL,fingerprint TEXT NOT NULL,status TEXT NOT NULL,at INTEGER,cover BLOB,cover_hash TEXT)");
 return db;
}
export function validId(v:unknown):v is string{return typeof v==="string"&&/^[a-z0-9][a-z0-9_-]{0,99}$/.test(v)}
export function validate(raw:any):Draft{
 if(!raw||raw.project!==project||!validId(raw.id))throw Error("Yanlış site veya kimlik.");
 const out:any={id:raw.id,project};
 for(const [k,max] of Object.entries({title:600,body:60000,excerpt:3500,seo_title:600,social_text:7000,cover_brief:1200})){
 const v=raw[k]??"";if(typeof v!=="string"||Buffer.byteLength(v)>max)throw Error("Geçersiz içerik.");out[k]=v.trim();}
 if(!out.title||!out.body)throw Error("Başlık ve metin zorunlu.");
 for(const [k,n,max] of [["tags",12,150],["sources",20,2048]] as const){const v=raw[k]??[];if(!Array.isArray(v)||v.length>n||v.some(x=>typeof x!=="string"||Buffer.byteLength(x)>max))throw Error("Geçersiz liste.");out[k]=v;}
 for(const s of out.sources){const u=new URL(s);if(!["https:","http:"].includes(u.protocol)||u.username||u.password)throw Error("Geçersiz kaynak.");}
 return out;
}
export function getRow(db:DatabaseSync,id:string){return db.prepare("SELECT * FROM articles WHERE id=?").get(id) as Row|undefined}
export function status(row:Row,now=Date.now()){return row.status==="future"&&row.at!==null&&row.at<=now?"publish":row.status}
export function result(row:Row){const st=status(row);return{ok:true,id:row.rid,status:st,cover:!!row.cover,scheduled_at:st==="future"&&row.at?new Date(row.at).toISOString():null,url:st==="publish"?origin+path+"?id="+encodeURIComponent(row.id):null}}
export function schedule(v:unknown,now=Date.now()){
 if(typeof v!=="string"||!/^\d{4}-\d\d-\d\dT\d\d:\d\d$/.test(v))throw Error("Geçersiz tarih.");
 const t=Date.parse(v+":00+03:00");if(!Number.isFinite(t)||t<now+120000||new Date(t+10800000).toISOString().slice(0,16)!==v)throw Error("Geçerli ileri tarih gerekli.");
 return t;
}
export function jpeg(raw:unknown,mime:unknown){
 if(typeof raw!=="string"||raw.length>2100000||mime!=="image/jpeg"||!/^[A-Za-z0-9+/]+={0,2}$/.test(raw))throw Error("Geçersiz JPEG.");
 const b=Buffer.from(raw,"base64");
 if(b.length>1500000||b.length<100||b[0]!==255||b[1]!==216||b.at(-2)!==255||b.at(-1)!==217)throw Error("JPEG boyutu veya biçimi geçersiz.");
 // Check SOF dimensions without decoding or using an external fetch.
 let i=2,found=false;
 while(i+4<b.length){if(b[i++]!==255)break;while(b[i]===255)i++;const m=b[i++];if(m===218||m===217)break;const len=b.readUInt16BE(i);if(len<2||i+len>b.length)break;
 if([192,193,194,195,197,198,199,201,202,203,205,206,207].includes(m)&&len>=8){const h=b.readUInt16BE(i+3),w=b.readUInt16BE(i+5);if(w<100||h<100||w>4000||h>4000)throw Error("JPEG boyutları geçersiz.");found=true;break;}i+=len;}
 if(!found)throw Error("JPEG boyutları okunamadı.");
 return b;
}
export function mutate(db:DatabaseSync,data:any){
 const action=data?.action;if(!["draft","cover","status","publish","schedule"].includes(action))throw Error("Geçersiz işlem.");
 const d=validate(data.draft),payload=JSON.stringify(d),fingerprint=hash(payload);
 db.exec("BEGIN IMMEDIATE");try{
 let row=getRow(db,d.id);
 if(action==="draft"){
 if(!row){db.prepare("INSERT INTO articles (id,rid,payload,fingerprint,status) VALUES (?,?,?,?, 'draft')").run(d.id,parseInt(hash(d.id).slice(0,12),16)||1,payload,fingerprint);row=getRow(db,d.id)!;}
 else if(row.fingerprint!==fingerprint)throw Error("Mevcut kayıt korunuyor.");
 }else if(!row)throw Error("Yazı bulunamadı.");
 else if(action!=="status"){
 if(row.fingerprint!==fingerprint)throw Error("Mevcut kayıt korunuyor.");
 if(action==="cover"){
 if(status(row)!=="draft")throw Error("Yalnız taslağa kapak yüklenebilir.");
 const bytes=jpeg(data.image,data.mime),digest=hash(bytes);
 if(row.cover&&row.cover_hash!==digest)throw Error("Mevcut kapak korunuyor.");
 if(!row.cover)db.prepare("UPDATE articles SET cover=?,cover_hash=? WHERE id=?").run(bytes,digest,d.id);
 }else if(status(row)==="draft"){
 if(/\[\[[^\]]+\]\]/u.test(d.title+"\n"+d.body))throw Error("Şablon alanı var.");
 db.prepare("UPDATE articles SET status=?,at=? WHERE id=?").run(action==="schedule"?"future":"publish",action==="schedule"?schedule(data.schedule_at):Date.now(),d.id);
 }
 }
 const after=getRow(db,d.id)!;db.exec("COMMIT");return result(after);
 }catch(e){db.exec("ROLLBACK");throw e;}
}
export const esc=(v:unknown)=>String(v??"").replace(/[&<>"']/g,c=>({"&":"&amp;","<":"&lt;",">":"&gt;",'"':"&quot;","'":"&#39;"}[c]!));
export function articleBody(s:string){return s.split(/\r?\n/).filter(l=>l.trim()).map(l=>{const h=l.match(/^#{2,3}\s+(.+)/);return h?"<h2>"+esc(h[1])+"</h2>":l.startsWith("- ")?"<p>• "+esc(l.slice(2))+"</p>":"<p>"+esc(l)+"</p>"}).join("");}
export const css="*{box-sizing:border-box}body{margin:0;background:#f3f5f8;color:#172b38;font:16px/1.65 system-ui,sans-serif}header,footer{max-width:1150px;margin:auto;display:flex;justify-content:space-between;align-items:center;padding:22px 24px;gap:16px}header>a{font-weight:800;font-size:25px}nav{display:flex;gap:16px;flex-wrap:wrap}a{color:inherit;text-decoration:none}main{max-width:1150px;margin:auto;padding:10px 24px 45px}.hero{padding:44px 32px;background:#163441;color:#fff;border-radius:20px;margin-bottom:27px}.hero h1{font-size:clamp(32px,5vw,55px);line-height:1.1;margin:0}.grid{display:grid;grid-template-columns:repeat(auto-fit,minmax(min(100%,320px),1fr));gap:20px}.card,article.full{background:white;border:1px solid #dbe1e8;border-radius:16px;overflow:hidden}.card img{width:100%;aspect-ratio:16/9;object-fit:cover}.card div{padding:24px}h1{font-size:clamp(30px,5vw,48px);line-height:1.13}h2{line-height:1.3}.card h2{font-size:23px;margin:0 0 10px}article.full{max-width:830px;margin:24px auto;padding:clamp(20px,4vw,48px)}.lead{font-size:20px;color:#536570}.cover{width:100%;border-radius:12px;max-height:450px;object-fit:cover}.share{display:inline-block;background:#174d5d;color:#fff;padding:12px 18px;border-radius:8px}li{overflow-wrap:anywhere}@media(max-width:600px){header,footer{padding:16px}main{padding:8px 14px 32px}.hero{padding:30px 20px}nav{font-size:14px}}";
export function html(title:string,desc:string,content:string,code=200,canonical=origin+path){
 return new Response('<!doctype html><html lang="tr"><meta charset="utf-8"><meta name="viewport" content="width=device-width,initial-scale=1"><title>'+esc(title)+' | Furnecto</title><meta name="description" content="'+esc(desc)+'"><link rel="canonical" href="'+esc(canonical)+'"><style>'+css+'</style><header><a href="/">Furnecto</a><nav><a href="/">Ana sayfa</a><a href="/rehber">Mobilya rehberi</a></nav></header><main>'+content+'</main><footer><a href="/">Furnecto</a> · Tasarla, planla, üret.</footer></html>',{status:code,headers:{"Content-Type":"text/html; charset=utf-8","Cache-Control":"no-store","X-Content-Type-Options":"nosniff",...(code!==200?{"X-Robots-Tag":"noindex"}:{})}});
}
