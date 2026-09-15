import test from 'node:test';
import assert from 'node:assert/strict';
import {createServer} from 'vite';
test('Pro access respects expiry, payment, suspension and role',async()=>{
 const vite=await createServer({configFile:false,server:{middlewareMode:true}});
 try{const {hasActivePro}=await vite.ssrLoadModule('/lib/pro-access.ts');const now=Date.parse('2026-09-09T12:00:00Z'),base={role:'pro',status:'active',verificationStatus:'approved'};
 for(const m of [null,base,{...base,trialEndsAt:'invalid'},{...base,trialEndsAt:new Date(now).toISOString()},{...base,trialEndsAt:'2026-09-08'},{...base,status:'suspended',paidUntil:'2027-01-01'},{...base,role:'customer',paidUntil:'2027-01-01'}])assert.equal(hasActivePro(m,now),false);
 assert.equal(hasActivePro({...base,verificationStatus:'pending',trialEndsAt:'2026-09-10'},now),false);
 assert.equal(hasActivePro({...base,trialEndsAt:'2026-09-10'},now),true);
 assert.equal(hasActivePro({...base,trialEndsAt:'2026-09-08',paidUntil:'2026-10-01'},now),true);
 }finally{await vite.close()}
});
