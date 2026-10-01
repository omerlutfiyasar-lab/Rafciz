import test from 'node:test';
import assert from 'node:assert/strict';
import {harness} from './helpers/workflow-harness.mjs';
import {addUtcMonths} from '../lib/subscription.ts';

const jsonRequest=(method,body)=>new Request('http://test/api/subscriptions',{method,headers:{'content-type':'application/json'},body:JSON.stringify(body)});

test('calendar membership periods preserve month boundaries',()=>{
 assert.equal(addUtcMonths(new Date('2026-01-31T12:00:00.000Z'),1).toISOString(),'2026-02-28T12:00:00.000Z');
 assert.equal(addUtcMonths(new Date('2024-02-29T08:00:00.000Z'),12).toISOString(),'2025-02-28T08:00:00.000Z');
});

test('verified pros request one package and only owner can activate it',async()=>{
 const h=await harness();try{
  h.db.prepare("INSERT INTO memberships(user_id,email,role,plan,status,verification_status,trial_ends_at,created_at,updated_at) VALUES('candidate','candidate@example.test','pro_candidate','pro','pending_verification','pending',NULL,'2026-01-01','2026-01-01')").run();
  h.state.user=h.user('candidate');let response=await h.subscriptions.POST(jsonRequest('POST',{plan:'monthly'}));assert.equal(response.status,403);
  h.db.prepare("INSERT INTO memberships(user_id,email,role,plan,status,verification_status,trial_ends_at,created_at,updated_at) VALUES('expired','expired@example.test','pro','pro','active','approved','2000-01-01','2026-01-01','2026-01-01')").run();
  h.state.user=h.user('expired');response=await h.subscriptions.POST(jsonRequest('POST',{plan:'six_month'}));assert.equal(response.status,200);const request=await response.json();assert.equal(request.amount,5000);
  response=await h.subscriptions.POST(jsonRequest('POST',{plan:'yearly'}));assert.equal(response.status,409);
  h.state.user=h.user('stranger');response=await h.subscriptions.PATCH(jsonRequest('PATCH',{id:request.id,action:'approve'}));assert.equal(response.status,403);
  h.state.user={id:'owner',email:'omerlutfiyasar@gmail.com',displayName:'Owner'};response=await h.subscriptions.PATCH(jsonRequest('PATCH',{id:request.id,action:'approve'}));assert.equal(response.status,200);const result=await response.json();assert.ok(Date.parse(result.paidUntil)>Date.now());
  const member=h.db.prepare("SELECT plan,status,paid_until FROM memberships WHERE user_id='expired'").get();assert.equal(member.plan,'six_month');assert.equal(member.status,'active');assert.equal(member.paid_until,result.paidUntil);
  assert.equal(h.db.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id='expired' AND kind='subscription_approved' AND entity_id=?").get(request.id).n,1);
  assert.equal(h.db.prepare("SELECT status FROM subscription_requests WHERE id=?").get(request.id).status,'approved');
 }finally{await h.close()}
});

test('rejected package requests do not grant access and notify the pro',async()=>{
 const h=await harness();try{
  h.db.prepare("INSERT INTO memberships(user_id,email,role,plan,status,verification_status,trial_ends_at,created_at,updated_at) VALUES('pro','pro@example.test','pro','pro','active','approved','2000-01-01','2026-01-01','2026-01-01')").run();
  h.state.user=h.user('pro');let response=await h.subscriptions.POST(jsonRequest('POST',{plan:'monthly'}));const request=await response.json();
  h.state.user={id:'owner',email:'omerlutfiyasar@gmail.com',displayName:'Owner'};response=await h.subscriptions.PATCH(jsonRequest('PATCH',{id:request.id,action:'reject',note:'Ödeme kaydı bulunamadı.'}));assert.equal(response.status,200);
  assert.equal(h.db.prepare("SELECT paid_until FROM memberships WHERE user_id='pro'").get().paid_until,null);
  assert.equal(h.db.prepare("SELECT COUNT(*) n FROM notifications WHERE user_id='pro' AND kind='subscription_rejected'").get().n,1);
 }finally{await h.close()}
});
