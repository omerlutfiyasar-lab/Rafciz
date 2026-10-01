import test from 'node:test';
import assert from 'node:assert/strict';
import {isAppAdmin} from '../lib/admin-access.ts';
import {harness} from './helpers/workflow-harness.mjs';

test('admin allowlist requires an exact authenticated email',()=>{
 for(const email of ['omerlutfiyasar@gmail.com','omerr_ank@hotmail.com','OMERR_ANK@HOTMAIL.COM']) assert.equal(isAppAdmin(email),true);
 for(const email of [null,undefined,'','other@example.test','omerr_ank@hotmail.com.evil.test']) assert.equal(isAppAdmin(email),false);
});

test('both admins can manage products and approvals; ordinary users cannot',async()=>{
 const h=await harness();try{
  for(const email of ['omerlutfiyasar@gmail.com','omerr_ank@hotmail.com']){
   h.state.user={id:email,email,displayName:'Admin'};
   assert.equal((await (await h.profile.GET()).json()).role,'owner');
   assert.equal((await (await h.subscriptions.GET()).json()).admin,true);
   assert.equal((await h.moderation.GET()).status,200);
   assert.equal((await h.materialMarket.GET()).status,200);
   const response=await h.products.PUT(new Request('http://test',{method:'PUT',headers:{'content-type':'application/json'},body:JSON.stringify({id:'admin-test',name:email,width:80,height:90,depth:60,price:1000,active:true})}));
   assert.equal(response.status,200);
   assert.equal(h.db.prepare("SELECT name FROM products WHERE id='admin-test'").get().name,email);
  }
  h.state.user=h.user('stranger');
  assert.equal((await h.moderation.GET()).status,403);
  assert.equal((await h.products.PUT(new Request('http://test',{method:'PUT'}))).status,403);
  assert.equal((await h.subscriptions.PATCH(new Request('http://test',{method:'PATCH'}))).status,403);
  h.state.user=null;
  assert.equal((await h.moderation.GET()).status,403);
 }finally{await h.close()}
});
