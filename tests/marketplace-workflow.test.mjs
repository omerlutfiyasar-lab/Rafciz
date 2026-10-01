import test from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './helpers/workflow-harness.mjs';
test('real SQL job lifecycle enforces participants, transitions and one review',async()=>{
 const h=await harness();try{
 for(const id of ['pro','second','expired'])h.db.prepare("INSERT INTO memberships(user_id,email,role,plan,status,verification_status,specialties,trial_ends_at,created_at,updated_at) VALUES(?,?,'pro','pro','active','approved','Elektrik',?,'2026-01-01','2026-01-01')").run(id,`${id}@example.test`,id==='expired'?'2000-01-01':'2099-01-01');
 h.db.prepare("INSERT INTO memberships(user_id,email,role,plan,status,verification_status,specialties,trial_ends_at,created_at,updated_at) VALUES('plumber','plumber@example.test','pro','pro','active','approved','Su Tesisatı','2099-01-01','2026-01-01','2026-01-01')").run();
 assert.equal((await h.call(null,{action:'job'})).status,401);
 assert.equal((await h.call('customer',{title:'',city:'X',description:'test'})).status,400);
 const create=await h.call('customer',{title:'Elektrik işi',city:'Ankara',category:'Elektrik',description:'Priz değişimi',budget:500});assert.equal(create.status,200);const jobId=create.body.id;
 assert.equal((await h.call('plumber',{action:'offer',jobId,price:400,message:'Yanlış meslek teklifi'})).status,403);
 assert.equal((await h.call('expired',{action:'offer',jobId,price:400,message:'Malzeme dahil'})).status,403);
 assert.equal((await h.call('pro',{action:'offer',jobId,price:-1,message:'Geçersiz tutar'})).status,400);
 assert.equal((await h.call('pro',{action:'offer',jobId,price:400,message:'Kalem toplamı yanlış',priceLines:{material:300,hardware:200}})).status,400);
 assert.equal((await h.call('pro',{action:'offer',jobId,price:400,message:'Malzeme dahil',priceLines:{material:200,hardware:75,labor:100,transport:25}})).status,200);
 assert.deepEqual(JSON.parse(h.db.prepare("SELECT price_lines FROM job_offers WHERE pro_id='pro'").get().price_lines),{material:200,hardware:75,labor:100,transport:25});
 assert.equal((await h.call('pro',{action:'offer',jobId,price:400,message:'Tekrar teklif'})).status,409);
 assert.equal((await h.call('second',{action:'offer',jobId,price:450,message:'Başka ustanın teklifi'})).status,200);
 assert.deepEqual(JSON.parse(h.db.prepare("SELECT price_lines FROM job_offers WHERE pro_id='second'").get().price_lines),{});
 assert.equal(h.db.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id='customer' AND kind='new_offer' AND entity_id=?").get(jobId).n,2);
 const chosen=h.db.prepare("SELECT id FROM job_offers WHERE pro_id='pro'").get().id;
 assert.equal((await h.call('stranger',{action:'accept',jobId,offerId:chosen})).status,409);
 assert.equal((await h.call('customer',{action:'accept',jobId,offerId:chosen})).status,200);
 assert.equal(h.db.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id='pro' AND kind='offer_accepted' AND entity_id=?").get(jobId).n,1);
 assert.equal(h.db.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id='second' AND kind='offer_rejected' AND entity_id=?").get(jobId).n,1);
 let j=h.db.prepare('SELECT * FROM marketplace_jobs WHERE id=?').get(jobId);assert.equal(j.status,'awaiting_contract');assert.equal(j.assigned_pro_id,'pro');assert.equal(j.agreed_price,400);assert.equal(j.commission_rate,0);
 const contract=h.db.prepare('SELECT * FROM job_contracts WHERE job_id=?').get(jobId);assert.equal(contract.status,'awaiting_signatures');assert.equal(contract.terms_hash.length,64);assert.equal(JSON.parse(contract.terms_snapshot).priceLines.hardware,75);assert.equal(h.db.prepare('SELECT SUM(amount) total FROM job_milestones WHERE job_id=?').get(jobId).total,400);
 assert.equal(h.db.prepare("SELECT status FROM job_offers WHERE pro_id='second'").get().status,'rejected');
 assert.equal((await h.call('customer',{action:'review',jobId,rating:5,comment:'Henüz erken'})).status,409);
 assert.equal((await h.call('customer',{action:'request_complete',jobId})).status,409);
 assert.equal((await h.call('pro',{action:'accept_contract',jobId})).status,200);assert.equal(h.db.prepare('SELECT status FROM marketplace_jobs WHERE id=?').get(jobId).status,'awaiting_contract');assert.equal(h.db.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id='customer' AND kind='contract_accepted' AND entity_id=?").get(jobId).n,1);
 assert.equal((await h.call('customer',{action:'accept_contract',jobId})).status,200);j=h.db.prepare('SELECT * FROM marketplace_jobs WHERE id=?').get(jobId);assert.equal(j.status,'in_progress');assert.equal(h.db.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id='pro' AND kind='contract_accepted' AND entity_id=?").get(jobId).n,1);
 assert.equal((await h.call('pro',{action:'request_complete',jobId})).status,200);assert.equal(h.db.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id='customer' AND kind='completion_requested' AND entity_id=?").get(jobId).n,1);
 assert.equal((await h.call('pro',{action:'complete',jobId})).status,409);
 assert.equal((await h.call('customer',{action:'reopen',jobId})).status,200);assert.equal(h.db.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id='pro' AND kind='job_reopened' AND entity_id=?").get(jobId).n,1);
 assert.equal((await h.call('pro',{action:'request_complete',jobId})).status,200);
 assert.equal((await h.call('customer',{action:'complete',jobId})).status,200);assert.equal(h.db.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id='pro' AND kind='job_completed' AND entity_id=?").get(jobId).n,1);
 assert.equal((await h.call('stranger',{action:'review',jobId,rating:5,comment:'Benim işim değil'})).status,409);
 assert.equal((await h.call('customer',{action:'review',jobId,rating:6,comment:'Geçersiz puan'})).status,400);
 assert.equal((await h.call('customer',{action:'review',jobId,rating:5,comment:'Zamanında tamamladı'})).status,200);assert.equal(h.db.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id='pro' AND kind='new_review' AND entity_id=?").get(jobId).n,1);
 assert.equal((await h.call('customer',{action:'review',jobId,rating:1,comment:'Yeniden yorum'})).status,409);
 assert.equal(h.db.prepare('SELECT COUNT(*) n FROM pro_reviews').get().n,1);
 assert.ok(h.db.prepare("SELECT COUNT(*) n FROM audit_logs WHERE entity_id=?").get(jobId).n>=7);
 h.state.user=h.user('stranger');const data=await (await h.api.GET()).json();assert.equal(data.offers.length,0);assert.equal(data.mine.length,0);assert.equal(data.jobs.length,0);assert.equal(data.reviews.length,1);
 }finally{await h.close()}
});
test('community likes are idempotent, comments persist, messages stay private',async()=>{
 const h=await harness();try{
 assert.equal((await h.call('customer',{action:'post',body:'Merhaba ustalar'},h.social)).status,200);const postId=h.db.prepare('SELECT id FROM community_posts').get().id;
 for(let n=0;n<2;n++)assert.equal((await h.call('reader',{action:'like',postId,liked:true},h.social)).status,200);
 assert.equal(h.db.prepare('SELECT COUNT(*) n FROM community_likes').get().n,1);
 assert.equal((await h.call('reader',{action:'comment',postId,body:'Kolay gelsin'},h.social)).status,200);
 h.state.user=h.user('reader');const feed=await (await h.social.GET(new Request('http://test/api/social'))).json();assert.equal(feed.posts[0].like_count,1);assert.equal(feed.posts[0].liked,1);assert.equal(feed.posts[0].comment_count,1);
 await h.call('reader',{action:'like',postId,liked:false},h.social);assert.equal(h.db.prepare('SELECT COUNT(*) n FROM community_likes').get().n,0);
 h.db.prepare("INSERT INTO conversations(id,customer_id,customer_name,pro_id,pro_name,created_at,updated_at) VALUES('chat','customer','Customer','pro','Pro','2026-01-01','2026-01-01')").run();
 assert.equal((await h.call('stranger',{action:'message',conversationId:'chat',body:'İzinsiz'},h.social)).status,403);
 assert.equal((await h.call('customer',{action:'message',conversationId:'chat',body:'Merhaba'},h.social)).status,200);
 h.state.user=h.user('stranger');assert.equal((await h.messages.GET(new Request('http://test'),{params:Promise.resolve({id:'chat'})})).status,403);
 h.state.user=h.user('pro');const thread=await (await h.messages.GET(new Request('http://test'),{params:Promise.resolve({id:'chat'})})).json();assert.equal(thread.messages[0].body,'Merhaba');
 }finally{await h.close()}
});
test('project quotes become private tracked jobs; profile cannot grant Pro; moderation is owner-only',async()=>{
 const h=await harness();try{
 h.db.prepare("INSERT INTO customer_projects(id,customer_id,customer_name,title,city,photo_key,visibility,status,created_at,updated_at) VALUES('p','customer','Customer','Özel dolap','Ankara','private-photo','private','collecting','2026-01-01','2026-01-01')").run();
 for(const id of ['q1','q2'])h.db.prepare("INSERT INTO project_quotes(id,project_id,pro_id,pro_name,amount,visibility,note,status,created_at) VALUES(?,'p',?,'Usta',1000,'private','Malzeme dahil','pending','2026-01-01')").run(id,id==='q1'?'pro':'second');
 assert.equal((await h.call('stranger',{action:'accept_quote',projectId:'p',quoteId:'q1'},h.projects)).status,409);
 assert.equal((await h.call('customer',{action:'accept_quote',projectId:'p',quoteId:'q1'},h.projects)).status,200);
 assert.equal((await h.call('customer',{action:'accept_quote',projectId:'p',quoteId:'q2'},h.projects)).status,409);
 assert.equal(h.db.prepare("SELECT assigned_pro_id FROM marketplace_jobs WHERE id='project-p'").get().assigned_pro_id,'pro');
 assert.equal(h.db.prepare("SELECT status FROM project_quotes WHERE id='q1'").get().status,'accepted');assert.equal(h.db.prepare("SELECT status FROM project_quotes WHERE id='q2'").get().status,'rejected');
 h.state.user=h.user('customer');let r=await h.profile.PATCH(new Request('http://test',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({displayName:'Customer Name',role:'pro',paidUntil:'2099-01-01',city:'Ankara'})}));assert.equal(r.status,200);assert.equal(h.db.prepare("SELECT role FROM memberships WHERE user_id='customer'").get().role,'customer');
 assert.equal((await h.call('customer',{action:'hide',id:'fake'},h.moderation)).status,403);
 }finally{await h.close()}
});
test('usta applicants cannot offer work until an owner approves a real document',async()=>{
 const h=await harness();try{
  h.state.user=h.user('candidate');
  const form=new FormData();form.set('city','Ankara');form.set('specialties','Mobilya & Marangoz');form.set('legalName','Örnek Mobilya');form.set('taxNumber','1234567890');form.set('document',new File([new Uint8Array([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])],'belge.png',{type:'image/png'}));
  const missingConsent=await h.profile.POST(new Request('http://test/api/membership',{method:'POST',body:form}));assert.equal(missingConsent.status,400);form.set('legalAccepted','true');
  const application=await h.profile.POST(new Request('http://test/api/membership',{method:'POST',body:form}));assert.equal(application.status,200);
  assert.equal(h.db.prepare("SELECT role FROM memberships WHERE user_id='candidate'").get().role,'pro_candidate');
  assert.equal((await h.call('candidate',{action:'offer',jobId:'missing',price:500,message:'Teklif açıklaması'})).status,403);
  const verification=h.db.prepare("SELECT id,legal_accepted_at FROM pro_verifications WHERE user_id='candidate'").get(),verificationId=verification.id;assert.ok(Date.parse(verification.legal_accepted_at)>0);
  h.state.user=h.user('stranger');let review=await h.verification.PATCH(new Request('http://test/api/verification',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({id:verificationId,action:'approve'})}));assert.equal(review.status,403);
  h.state.user={id:'owner',email:'omerlutfiyasar@gmail.com',displayName:'Owner'};review=await h.verification.PATCH(new Request('http://test/api/verification',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({id:verificationId,action:'approve'})}));assert.equal(review.status,200);
  const member=h.db.prepare("SELECT role,status,verification_status,trial_ends_at FROM memberships WHERE user_id='candidate'").get();assert.equal(member.role,'pro');assert.equal(member.status,'active');assert.equal(member.verification_status,'approved');assert.ok(Date.parse(member.trial_ends_at)>Date.now());
 }finally{await h.close()}
});
test('cancellation and disputes notify only the affected parties',async()=>{
 const h=await harness();try{
  h.db.prepare("INSERT INTO marketplace_jobs(id,customer_id,customer_email,category,title,country,city,description,budget,currency,status,assigned_pro_id,created_at) VALUES('active-job','customer','customer@example.test','Elektrik','Aktif elektrik işi','Türkiye','Ankara','Devam eden iş',1000,'TRY','in_progress','pro','2026-01-01')").run();
  assert.equal((await h.call('stranger',{action:'open_dispute',jobId:'active-job',reason:'Gecikme',description:'İş planlanan tarihte başlamadı.'})).status,409);
  assert.equal((await h.call('pro',{action:'open_dispute',jobId:'active-job',reason:'Müşteri onayı',description:'Müşteri aşama onayını vermedi.'})).status,200);
  assert.equal(h.db.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id='customer' AND kind='dispute_opened' AND entity_id='active-job'").get().n,1);
  assert.equal((await h.call('pro',{action:'open_dispute',jobId:'active-job',reason:'Tekrar',description:'Aynı kayıt yeniden açılmamalı.'})).status,409);
  assert.equal(h.db.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id='customer' AND kind='dispute_opened' AND entity_id='active-job'").get().n,1);
  h.db.prepare("INSERT INTO marketplace_jobs(id,customer_id,customer_email,category,title,country,city,description,budget,currency,status,created_at) VALUES('open-job','customer','customer@example.test','Elektrik','İptal edilecek iş','Türkiye','Ankara','Açık iş',500,'TRY','open','2026-01-01')").run();
  for(const id of ['pro','second'])h.db.prepare("INSERT INTO job_offers(id,job_id,pro_id,pro_email,price,message,status,created_at) VALUES(?, 'open-job', ?, ?, 500, 'Teklif', 'pending', '2026-01-01')").run(`offer-${id}`,id,`${id}@example.test`);
  assert.equal((await h.call('customer',{action:'cancel',jobId:'open-job'})).status,200);
  assert.equal(h.db.prepare("SELECT COUNT(*) n FROM notifications WHERE kind='job_cancelled' AND entity_id='open-job'").get().n,2);
  assert.equal((await h.call('stranger',{action:'cancel',jobId:'open-job'})).status,409);
  assert.equal(h.db.prepare("SELECT COUNT(*) n FROM notifications WHERE kind='job_cancelled' AND entity_id='open-job'").get().n,2);
 }finally{await h.close()}
});
test('general service request stores location, photo and matching-pro notification',async()=>{
 const h=await harness();try{
  h.db.prepare("INSERT INTO memberships(user_id,email,role,plan,status,verification_status,specialties,country,city,trial_ends_at,created_at,updated_at) VALUES('electrician','electrician@example.test','pro','pro','active','approved','Elektrik','Türkiye','Ankara','2099-01-01','2026-01-01','2026-01-01')").run();
  h.db.prepare("INSERT INTO memberships(user_id,email,role,plan,status,verification_status,specialties,country,city,trial_ends_at,created_at,updated_at) VALUES('expired-electrician','expired@example.test','pro','pro','active','approved','Elektrik','Türkiye','Ankara','2000-01-01','2026-01-01','2026-01-01')").run();
  h.state.user=h.user('customer');const form=new FormData();form.set('category','Elektrik');form.set('title','Mutfak prizi değişecek');form.set('country','Türkiye');form.set('city','Ankara');form.set('district','Pursaklar');form.set('preferredDate','2099-01-20');form.set('description','Priz çalışmıyor ve yenisiyle değişmesi gerekiyor.');form.set('budget','750');form.set('currency','TRY');form.set('photo',new File([new Uint8Array([0x89,0x50,0x4e,0x47,0x0d,0x0a,0x1a,0x0a])],'is.png',{type:'image/png'}));
  const created=await h.jobRequests.POST(new Request('http://test/api/job-requests',{method:'POST',body:form}));assert.equal(created.status,200);const jobId=(await created.json()).id;
  const job=h.db.prepare('SELECT category,city,district,preferred_date FROM marketplace_jobs WHERE id=?').get(jobId);assert.equal(job.category,'Elektrik');assert.equal(job.city,'Ankara');assert.equal(job.district,'Pursaklar');assert.equal(job.preferred_date,'2099-01-20');assert.equal(h.db.prepare('SELECT COUNT(*) n FROM job_media WHERE job_id=?').get(jobId).n,1);assert.equal(h.db.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id='electrician' AND entity_id=?").get(jobId).n,1);assert.equal(h.db.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id='expired-electrician' AND entity_id=?").get(jobId).n,0);
  h.state.user=h.user('unrelated-customer');assert.equal((await h.jobMedia.GET(new Request('http://test'),{params:Promise.resolve({id:jobId})})).status,403);
  h.state.user=h.user('electrician');let list=await (await h.notifications.GET()).json();assert.equal(list.unread,1);const image=await h.jobMedia.GET(new Request('http://test'),{params:Promise.resolve({id:jobId})});assert.equal(image.status,200);assert.equal(image.headers.get('content-type'),'image/png');const market=await (await h.api.GET()).json();assert.equal(market.jobs[0].district,'Pursaklar');assert.equal(market.jobs[0].preferred_date,'2099-01-20');assert.ok(market.jobs[0].media_id);await h.notifications.PATCH(new Request('http://test',{method:'PATCH',headers:{'content-type':'application/json'},body:JSON.stringify({all:true})}));list=await (await h.notifications.GET()).json();assert.equal(list.unread,0);
 }finally{await h.close()}
});
