import test from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './helpers/workflow-harness.mjs';
import {createElement} from 'react';
import {renderToStaticMarkup} from 'react-dom/server';

test('customer can design while measured tools require a verified active Usta Pro package',async()=>{
 const h=await harness();try{
  h.state.user=null;assert.deepEqual(await h.measurementAccess.GET().then(r=>r.json()),{signedIn:false,allowed:false,reason:'signin'});
  h.state.user=h.user('customer');let response=await h.measurementAccess.GET();assert.equal((await response.json()).allowed,false);
  response=await h.measurementAccess.POST();assert.equal(response.status,403);
  h.db.prepare("INSERT INTO usage_rights(user_id,measurement_uses,measurement_started_at,updated_at) VALUES('customer',1,'2026-09-01','2026-09-01')").run();
  assert.equal((await h.measurementAccess.GET().then(r=>r.json())).allowed,false,'old free usage no longer grants Pro tools');
  h.db.prepare("INSERT INTO memberships(user_id,email,role,plan,status,verification_status,paid_until,created_at,updated_at) VALUES('pro','pro@example.test','pro','monthly','active','approved','2099-01-01','2026-01-01','2026-01-01')").run();
  h.state.user=h.user('pro');assert.equal((await h.measurementAccess.GET().then(r=>r.json())).allowed,true);
  h.db.prepare("UPDATE memberships SET paid_until='2000-01-01' WHERE user_id='pro'").run();assert.equal((await h.measurementAccess.GET().then(r=>r.json())).allowed,false);
 }finally{await h.close()}
});

test('customer dashboard renders a direct design entry with the package condition',async()=>{
 const h=await harness();try{
  const {default:CustomerDesk}=await h.vite.ssrLoadModule('/app/musteri/customer-desk.tsx');
  const html=renderToStaticMarkup(createElement(CustomerDesk,{email:'customer@example.test'}));
  assert.match(html,/href="\/oda-tasarim"[^>]*>Tasarım alanını aç/);
  assert.match(html,/Kesin ölçü düzenleme ve render indirme için aktif Usta Pro erişimi gerekir/);
 }finally{await h.close()}
});

test('direct cut and cabinet entry uses the same server-side Pro entitlement',async()=>{
 const h=await harness();try{
  const {default:ProToolGate}=await h.vite.ssrLoadModule('/components/pro-tool-gate.tsx');
  h.state.user=h.user('customer');
  let html=renderToStaticMarkup(await ProToolGate({title:'Kesim',children:createElement('p',null,'paid tool')}));
  assert.match(html,/Usta Pro erişimini incele/);assert.doesNotMatch(html,/paid tool/);
  h.db.prepare("INSERT INTO memberships(user_id,email,role,plan,status,verification_status,paid_until,created_at,updated_at) VALUES('pro','pro@example.test','pro','monthly','active','approved','2099-01-01','2026-01-01','2026-01-01')").run();
  h.state.user=h.user('pro');
  html=renderToStaticMarkup(await ProToolGate({title:'Kesim',children:createElement('p',null,'paid tool')}));
  assert.match(html,/paid tool/);
 }finally{await h.close()}
});
