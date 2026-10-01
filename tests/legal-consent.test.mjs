import test from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './helpers/workflow-harness.mjs';

test('personal data forms require consent and store its timestamp',async()=>{
 const h=await harness();try{
  const order={productId:'dolap',productName:'Dolap',customerName:'Ada Usta',phone:'05551234567',width:80,height:210,depth:55,color:'Kaşmir',quantity:1,estimatedPrice:12000};
  let response=await h.orders.POST(new Request('http://test/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(order)}));
  assert.equal(response.status,400);
  response=await h.orders.POST(new Request('http://test/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...order,legalAccepted:true})}));
  assert.equal(response.status,200);const storedOrder=h.db.prepare('SELECT legal_accepted_at,estimated_price FROM orders').get();assert.ok(Date.parse(storedOrder.legal_accepted_at)>0);assert.equal(storedOrder.estimated_price,0,'client-supplied price must not become a quote');
  response=await h.orders.POST(new Request('http://test/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...order,legalAccepted:true,width:Infinity})}));
  assert.equal(response.status,400);
  const now=new Date().toISOString();
  for(const [key,value] of [['suntalam_m2',1000],['back_m2',500],['pvc_1_m',20],['hinge_soft',100],['confirmat_screw',3],['cut_piece',10],['labor_hour',100],['labor_hours_per_m2',.2],['installation',250],['transport',300]])h.db.prepare('INSERT INTO pricing_settings(key,value,updated_at) VALUES(?,?,?)').run(key,value,now);
  const priced=await h.pricing.POST(new Request('http://test/api/pricing',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify(order)}));
  const expected=await priced.json();
  assert.equal(expected.configured,true,JSON.stringify(expected.missingPrices));
  response=await h.orders.POST(new Request('http://test/api/orders',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({...order,estimatedPrice:999999,legalAccepted:true})}));
  assert.equal(response.status,200);
  const saved=await response.json();
  assert.equal(h.db.prepare('SELECT estimated_price FROM orders WHERE id=?').get(saved.id).estimated_price,Math.round(expected.price));

  h.state.user=h.user('customer');
  const project=new FormData();project.set('title','Salon dolabı');project.set('city','Ankara');project.set('photo',new File([new Uint8Array([1,2,3,4])],'oda.png',{type:'image/png'}));
  response=await h.projects.POST(new Request('http://test/api/customer-projects',{method:'POST',body:project}));assert.equal(response.status,400);
  project.set('legalAccepted','on');response=await h.projects.POST(new Request('http://test/api/customer-projects',{method:'POST',body:project}));assert.equal(response.status,200);
  assert.ok(Date.parse(h.db.prepare('SELECT legal_accepted_at FROM customer_projects').get().legal_accepted_at)>0);
 }finally{await h.close()}
});
