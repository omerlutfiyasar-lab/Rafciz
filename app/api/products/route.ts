import { isAppAdmin } from "../../../lib/admin-access";
import {env} from "cloudflare:workers";
import {getChatGPTUser} from "../../chatgpt-auth";

type ProductRow={id:string;name:string;width:number;height:number;depth:number;price:number;image:string;active:number|boolean};
const defaults=[
 {id:"ceviz-kitaplik-80",name:"Ceviz Kitaplık",width:80,height:200,depth:30,price:6950,image:"/products/ceviz-kitaplik-premium.png",active:true},
 {id:"magaza-rafi-90",name:"Mağaza Teşhir Rafı",width:90,height:220,depth:35,price:8450,image:"/products/magaza-teshir-rafi-premium.png",active:true},
 {id:"iki-kapakli-dolap",name:"Kaşmir İki Kapaklı Dolap",width:100,height:210,depth:55,price:12450,image:"/products/kasmir-dolap-premium.png",active:true}
];
export async function GET(){try{const rows=await env.DB.prepare("SELECT id,name,width,height,depth,price,image,active FROM products").all() as {results:ProductRow[]};const edits=new Map(rows.results.map(x=>[x.id,{...x,active:Boolean(x.active)}]));return Response.json(defaults.map(x=>edits.get(x.id)||x).concat([...edits.values()].filter(x=>!defaults.some(d=>d.id===x.id))))}catch{return Response.json({error:"Ürünler şu anda yüklenemedi. Lütfen tekrar deneyin."},{status:503})}}
export async function PUT(req:Request){const user=await getChatGPTUser();if(!user||!isAppAdmin(user.email))return Response.json({error:"Bu işlem yalnızca yöneticilere açık."},{status:403});const x=await req.json();if(!x.id||!x.name)return Response.json({error:"Ürün bilgisi eksik."},{status:400});await env.DB.prepare("INSERT INTO products(id,name,width,height,depth,price,image,active,updated_at) VALUES(?,?,?,?,?,?,?,?,?) ON CONFLICT(id) DO UPDATE SET name=excluded.name,width=excluded.width,height=excluded.height,depth=excluded.depth,price=excluded.price,image=excluded.image,active=excluded.active,updated_at=excluded.updated_at").bind(String(x.id),String(x.name),Number(x.width),Number(x.height),Number(x.depth),Number(x.price),String(x.image||"/products/ceviz-kitaplik.jpg"),x.active?1:0,new Date().toISOString()).run();return Response.json({ok:true})}
