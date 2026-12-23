type D1Like={prepare:(sql:string)=>{bind:(...values:(string|number)[])=>{first:<T>()=>Promise<T|null>}}};

export async function requestActor(req:Request,userId?:string){
 if(userId)return `user:${userId}`;
 const ip=req.headers.get("cf-connecting-ip")||req.headers.get("x-real-ip")||"unknown";
 const hash=await crypto.subtle.digest("SHA-256",new TextEncoder().encode(ip));
 return `ip:${Array.from(new Uint8Array(hash)).slice(0,12).map(v=>v.toString(16).padStart(2,"0")).join("")}`;
}

export async function enforceRequestLimit(db:D1Like,scope:string,actorKey:string,limit:number,windowSeconds:number,now=Date.now()){
 const windowStart=Math.floor(now/(windowSeconds*1000))*windowSeconds*1000,updatedAt=new Date(now).toISOString();
 const row=await db.prepare("INSERT INTO request_limits(scope,actor_key,window_start,request_count,updated_at) VALUES(?,?,?,1,?) ON CONFLICT(scope,actor_key) DO UPDATE SET window_start=excluded.window_start,request_count=CASE WHEN request_limits.window_start=excluded.window_start THEN request_limits.request_count+1 ELSE 1 END,updated_at=excluded.updated_at RETURNING request_count requestCount").bind(scope,actorKey,windowStart,updatedAt).first<{requestCount:number}>();
 return {allowed:Boolean(row&&Number(row.requestCount)<=limit),retryAfter:Math.max(1,Math.ceil((windowStart+windowSeconds*1000-now)/1000))};
}

export function limitedResponse(retryAfter:number){return Response.json({error:"Çok fazla işlem yapıldı. Lütfen biraz bekleyip tekrar deneyin."},{status:429,headers:{"retry-after":String(retryAfter)}})}

const mutationLimits: Record<string, [number, number]> = {
  "/api/membership": [5, 3600],
  "/api/verification": [30, 60],
  "/api/orders": [10, 3600],
  "/api/social": [90, 60],
  "/api/jobs": [45, 60],
  "/api/customer-projects": [30, 60],
  "/api/designs": [30, 60],
};

export function mutationLimit(pathname: string): [number, number] {
  return Object.hasOwn(mutationLimits, pathname) ? mutationLimits[pathname] : [120, 60];
}
