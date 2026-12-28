import { authorize,database,mutate,project } from "../../../lib/hayalet-editorial";
export const runtime="nodejs";
export const dynamic="force-dynamic";
const json=(v:unknown,status=200)=>Response.json(v,{status,headers:{"Cache-Control":"no-store"}});
export async function POST(req:Request){
 if(process.env.FURNECTO_RUNTIME!=="hostinger"||!authorize(req))return json({ok:false,error:"Bağlantı reddedildi."},403);
 try{
 const stream=req.body?.getReader();if(!stream)return json({ok:false},400);let data="",size=0;const decoder=new TextDecoder();
 try{while(true){const r=await stream.read();if(r.done)break;size+=r.value.length;if(size>2300000){void stream.cancel();return json({ok:false},413);}data+=decoder.decode(r.value,{stream:true});}data+=decoder.decode();}finally{stream.releaseLock();}
 const value=JSON.parse(data);
 if(value.action==="ping")return json({ok:true,version:"1.3.0",scope:"hayalet_articles_only",project,covers:true});
 const db=database(true)!;try{return json(mutate(db,value));}finally{db.close();}
 }catch{return json({ok:false,error:"İşlem doğrulanamadı; mevcut içerik korunuyor."},409)}
}
