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

test('temporary free access opens tools and pauses paid requests while preserving verification', async () => {
 const h = await harness();
 const previous = process.env.FURNECTO_FREE_ACCESS;
 try {
  process.env.FURNECTO_FREE_ACCESS = '1';
  const { hasActivePro } = await h.vite.ssrLoadModule('/lib/pro-access.ts');
  const { default: ProToolGate } = await h.vite.ssrLoadModule('/components/pro-tool-gate.tsx');
  const expired = { role: 'pro', status: 'active', verificationStatus: 'not_submitted', paidUntil: '2000-01-01', freeAccessUntil: '2099-01-01' };
  assert.equal(hasActivePro(expired), true);
  assert.equal(hasActivePro({ ...expired, freeAccessUntil: '2000-01-01' }), false);
  assert.equal(hasActivePro({ ...expired, status: 'suspended' }), false);
  assert.equal((await (await h.measurementAccess.GET()).json()).allowed, false);
  h.db.prepare("INSERT INTO memberships (user_id,email,created_at,updated_at,free_access_until) VALUES ('customer','customer@example.test','2026-01-01','2026-01-01','2099-01-01')").run();
  h.state.user = h.user('customer');
  assert.equal((await (await h.measurementAccess.GET()).json()).unlimited, true);
  const profile = new FormData();
  profile.set('city', 'Ankara'); profile.set('specialties', 'Mobilya & Marangoz'); profile.set('legalAccepted', 'true');
  const registration = await h.profile.POST(new Request('http://test/api/membership', { method: 'POST', body: profile }));
  assert.equal(registration.status, 200);
  assert.equal(h.db.prepare("SELECT verification_status FROM memberships WHERE user_id='customer'").get().verification_status, 'not_submitted');
  assert.match(renderToStaticMarkup(await ProToolGate({title:'Kesim',children:createElement('p',null,'cut tool')})), /cut tool/);

  h.db.prepare("INSERT INTO memberships(user_id,email,role,plan,status,verification_status,paid_until,created_at,updated_at,free_access_until) VALUES('pro','pro@example.test','pro','monthly','active','not_submitted','2000-01-01','2026-09-01','2026-09-01','2099-01-01')").run();
  assert.equal((await h.call('customer', { action: 'conversation', proId: 'pro' }, h.social)).status, 200);
  const response = await h.call('pro', { plan: 'monthly' }, h.subscriptions);
  assert.equal(response.status, 409);
  assert.equal(h.db.prepare("SELECT COUNT(*) AS count FROM subscription_requests").get().count, 0);
  process.env.FURNECTO_FREE_ACCESS = '0';
  assert.equal(hasActivePro(expired), false);
  h.state.user = h.user('customer');
  assert.equal((await (await h.measurementAccess.GET()).json()).allowed, false);
 } finally {
  if (previous === undefined) delete process.env.FURNECTO_FREE_ACCESS;
  else process.env.FURNECTO_FREE_ACCESS = previous;
  await h.close();
 }
});

test('the calendar-month account access date is written once', async () => {
 const h = await harness();
 try {
  const { initializeFreeAccess } = await h.vite.ssrLoadModule('/lib/account-access.ts');
  const account = { id: 'new-account', email: 'new@example.test', name: 'New' };
  const start = new Date('2027-08-31T12:00:00Z');
  await Promise.all([initializeFreeAccess(account, start), initializeFreeAccess(account, start)]);
  await initializeFreeAccess(account, new Date('2028-03-01T12:00:00Z'));
  const row = h.db.prepare("SELECT free_access_until FROM memberships WHERE user_id=?").get(account.id);
  assert.equal(row.free_access_until, '2028-02-29T12:00:00.000Z');
 } finally {
  await h.close();
 }
});
