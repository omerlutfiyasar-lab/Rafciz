import assert from 'node:assert/strict';
import test from 'node:test';
import {createServer} from 'vite';

test('rack view follows unequal gaps, thickness and base from the cut model',async()=>{
 const vite=await createServer({configFile:false,server:{middlewareMode:true,hmr:false},appType:'custom'});
 try{
  const {rackViewLayout}=await vite.ssrLoadModule('/lib/rack-view.ts');
  const {compileRackManufacturing}=await vite.ssrLoadModule('/lib/manufacturing/rack.ts');
  for(const t of [1.8,2.5])for(const plinthH of [0,10]){
   const shelves=[{gap:24,angle:0},{gap:45,angle:12}];
   const view=rackViewLayout(200,t,plinthH,shelves);
   const cuts=compileRackManufacturing({kind:'single',w:80,h:200,d:35,t,back:true,plinth:plinthH>0,plinthH,shelves});
   assert.ok(Math.abs(view.levels[0].center-(plinthH+24+1.5*t))<1e-8);
   assert.ok(Math.abs(view.levels[1].center-view.levels[0].center-(45+t))<1e-8);
   assert.equal(view.levels[1].angle,12);
   assert.deepEqual(view.openings.map(o=>Math.round(o.height*10)),cuts.parts.filter(p=>p.id.startsWith('back-')).map(p=>p.height));
  }
 }finally{await vite.close()}
});
