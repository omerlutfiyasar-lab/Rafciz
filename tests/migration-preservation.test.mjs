import test from "node:test";
import assert from "node:assert/strict";
import {DatabaseSync} from "node:sqlite";
import {readFile,readdir} from "node:fs/promises";
test("zero commission migration preserves existing jobs and price observations",async()=>{
 const db=new DatabaseSync(":memory:");
 try{
   const migrations=(await readdir("drizzle")).filter(f=>f.endsWith(".sql")).sort();
   for(const file of migrations.filter(f=>f<"0020"))db.exec(await readFile(`drizzle/${file}`,"utf8"));
   db.exec("INSERT INTO marketplace_jobs(id,customer_id,customer_email,title,city,description,created_at) VALUES('kept','user','user@example.test','Eski iş','Ankara','Kayıt','2026-09-01')");
   db.exec("INSERT INTO material_price_observations(id,material_key,source_name,source_url,price_per_m2,observed_at,created_at) VALUES('price','mdf','Kaynak','https://example.test',100,'2026-09-01','2026-09-01')");
   const before=db.prepare("SELECT * FROM marketplace_jobs WHERE id='kept'").get();
   for(const file of migrations.filter(f=>f>="0020"))db.exec(await readFile(`drizzle/${file}`,"utf8"));
   assert.deepEqual(db.prepare("SELECT * FROM marketplace_jobs WHERE id='kept'").get(),before);
   assert.equal(db.prepare("SELECT COUNT(*) AS n FROM material_price_observations").get().n,1);
   db.exec("INSERT INTO marketplace_jobs(id,customer_id,customer_email,title,city,description,created_at) VALUES('new','user','user@example.test','Yeni iş','Ankara','Kayıt','2026-09-19')");
   assert.equal(db.prepare("SELECT commission_rate FROM marketplace_jobs WHERE id='new'").get().commission_rate,0);
   const indexes=db.prepare("PRAGMA index_list(marketplace_jobs)").all().map(x=>x.name);
   assert.ok(indexes.includes("idx_marketplace_jobs_location_category"));
 }finally{db.close()}
});
