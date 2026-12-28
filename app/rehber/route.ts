import { database,status,getRow,validId,esc,html,articleBody,origin,path } from "../../lib/hayalet-editorial";
export const runtime="nodejs";
export const dynamic="force-dynamic";
export async function GET(req:Request){
 try{
 const u=new URL(req.url),id=u.searchParams.get("id"),db=database(false);
 if(id!==null){
 if(!validId(id)||!db)return html("Yazı bulunamadı","","<h1>Yazı bulunamadı veya yayında değil.</h1>",404);
 try{
 const r=getRow(db,id);if(!r||status(r)!=="publish")return html("Yazı bulunamadı","","<h1>Yazı bulunamadı veya yayında değil.</h1>",404);
 if(u.searchParams.get("mode")==="cover")return r.cover?new Response(new Uint8Array(r.cover),{headers:{"Content-Type":"image/jpeg","X-Content-Type-Options":"nosniff","Cache-Control":"no-store"}}):new Response(null,{status:404});
 const d=JSON.parse(r.payload),url=origin+path+"?id="+encodeURIComponent(id);
 let content='<a href="/rehber">Tüm yazılar</a><article class="full"><h1>'+esc(d.title)+'</h1><p class="lead">'+esc(d.excerpt)+'</p>'+(r.cover?'<img class="cover" src="/rehber?mode=cover&amp;id='+esc(id)+'" alt="'+esc(d.title)+'">':"")+articleBody(d.body);
 if(d.sources.length)content+='<h2>Kaynaklar</h2><ul>'+d.sources.map((s:string)=>'<li><a href="'+esc(s)+'" rel="noopener noreferrer">'+esc(s)+'</a></li>').join("")+'</ul>';
 return html(d.seo_title||d.title,d.excerpt,content+'<a class="share" href="https://wa.me/?text='+encodeURIComponent(d.social_text+"\n"+url)+'">WhatsApp ile paylaş</a></article>',200,url);
 }finally{db.close();}
 }
 let rows:any[]=[];if(db){try{rows=db.prepare("SELECT id,payload,status,at,cover IS NOT NULL AS has_cover FROM articles WHERE status='publish' OR (status='future' AND at<=?) ORDER BY at DESC LIMIT 60").all(Date.now());}finally{db.close();}}
 if(u.searchParams.get("mode")==="latest")return Response.json({articles:rows.slice(0,3).map(r=>{const d=JSON.parse(r.payload);return {title:d.title,excerpt:d.excerpt,url:"/rehber?id="+encodeURIComponent(r.id),image:r.has_cover?"/rehber?mode=cover&id="+encodeURIComponent(r.id):null,date:new Date(r.at+10800000).toISOString().slice(0,10)};})},{headers:{"Cache-Control":"no-store","X-Content-Type-Options":"nosniff"}});
 const grid=rows.map(r=>{const d=JSON.parse(r.payload);return '<article class="card"><a href="/rehber?id='+esc(r.id)+'">'+(r.has_cover?'<img src="/rehber?mode=cover&amp;id='+esc(r.id)+'" alt="">':"")+'<div><h2>'+esc(d.title)+'</h2><p>'+esc(d.excerpt)+'</p><strong>Yazıyı oku</strong></div></a></article>'}).join("");
 return html("Mobilya rehberi","Mobilya tasarımı, ölçü, üretim ve usta seçimi üzerine yazılar.",'<section class="hero"><h1>Mobilya rehberi</h1><p>Doğru ölçüden üretime; ustalar ve tasarım meraklıları için özgün yazılar.</p></section><section class="grid">'+(grid||"<p>İlk yazılar hazırlanıyor.</p>")+"</section>");
 }catch{return html("Mobilya rehberi","","<h1>İçerik merkezi şu anda hazır değil.</h1>",503)}
}
