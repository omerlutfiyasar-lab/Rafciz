import test from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './helpers/workflow-harness.mjs';

test('database failures do not appear as a healthy empty shop or dashboard',async()=>{
 const h=await harness();
 try{
  assert.equal((await h.products.GET()).status,200);
  h.state.user={id:'owner',email:'omerlutfiyasar@gmail.com',displayName:'Owner'};
  assert.equal((await h.orders.GET()).status,200);
  assert.equal((await h.materialMarket.GET()).status,200);
  const initialLikes=await (await h.templateLikes.GET()).json();
  assert.equal(initialLikes.kitaplik,0);
  assert.equal((await (await h.templateLikes.POST(new Request('http://test/api/template-likes',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({id:'kitaplik'})}))).json()).likes,1);
  h.db.exec('DROP TABLE products; DROP TABLE orders; DROP TABLE material_price_observations; DROP TABLE template_likes; DROP TABLE pricing_settings;');
  for(const endpoint of [h.products,h.orders,h.materialMarket,h.templateLikes]){
   const response=await endpoint.GET();
   assert.equal(response.status,503);
   assert.match((await response.json()).error,/yüklenemedi/);
  }
  assert.equal((await h.pricing.GET()).status,503);
  const priceResponse=await h.pricing.POST(new Request('http://test/api/pricing',{method:'POST',headers:{'content-type':'application/json'},body:JSON.stringify({width:80,height:200})}));
  assert.equal(priceResponse.status,503);
  assert.equal((await priceResponse.json()).configured,false);
 }finally{await h.close()}
});
