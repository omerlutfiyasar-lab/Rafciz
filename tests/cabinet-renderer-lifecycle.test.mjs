import assert from 'node:assert/strict';
import test from 'node:test';
import {createServer} from 'vite';
import {fileURLToPath} from 'node:url';

// Run the real component's effects with a renderer stub so repeated edits can
// be exercised without creating a GPU context in the test runner.
test('cabinet edits reuse one renderer and release it only when leaving the workshop', async()=>{
 const root=fileURLToPath(new URL('..',import.meta.url));
 const original={document:globalThis.document,devicePixelRatio:globalThis.devicePixelRatio,ResizeObserver:globalThis.ResizeObserver,requestAnimationFrame:globalThis.requestAnimationFrame,cancelAnimationFrame:globalThis.cancelAnimationFrame};
 const children=[];
 const el={clientWidth:1000,clientHeight:600,classList:{add(){},remove(){}},appendChild(node){children.push(node);node.parentNode=this}};
 globalThis.__cabHooks={refs:[],effects:[],cursor:0,el};
 globalThis.__cabGpu={created:0,disposed:0,lost:0};
 const context=new Proxy({}, {get:()=>()=>{}});
 globalThis.document={createElement:()=>({getContext:()=>context})};
 globalThis.devicePixelRatio=1;
 globalThis.ResizeObserver=class{observe(){} disconnect(){}};
 globalThis.requestAnimationFrame=()=>1;
 globalThis.cancelAnimationFrame=()=>{};
 const vite=await createServer({root,configFile:false,appType:'custom',server:{middlewareMode:true},plugins:[{
  name:'cabinet-effect-harness',enforce:'pre',
  transform(code,id){if(id.endsWith('/app/three-cabinet.tsx'))return code.replace('from "react"','from "cab-react"').replace('from "three"','from "cab-three"')},
  resolveId(id,importer){if(importer?.endsWith('/app/three-cabinet.tsx')){if(id==='cab-react')return '\0cab-react';if(id==='cab-three')return '\0cab-three'}},
  load(id){if(id==='\0cab-react')return `
   export const forwardRef=fn=>fn;
   export function useRef(value){const h=globalThis.__cabHooks,i=h.cursor++;return h.refs[i]??=( {current:i===0?h.el:value} )}
   export function useImperativeHandle(ref,create){ref.current=create()}
   export function useEffect(fn,deps){const h=globalThis.__cabHooks,i=h.cursor++,old=h.effects[i];if(!old||deps.some((v,n)=>!Object.is(v,old.deps[n]))){old?.cleanup?.();h.effects[i]={deps,run:fn}}}
   export function createElement(){return null}
   export default {createElement};`;
   if(id==='\0cab-three')return `
    export * from '/node_modules/three/build/three.module.js';
    export class WebGLRenderer{
     constructor(){globalThis.__cabGpu.created++;this.shadowMap={};this.capabilities={getMaxAnisotropy:()=>1};this.domElement={style:{},parentNode:null,addEventListener(){},removeEventListener(){},remove(){const h=globalThis.__cabHooks;h.el;this.parentNode=null}}}
     setSize(){} setPixelRatio(){} render(){} dispose(){globalThis.__cabGpu.disposed++} forceContextLoss(){globalThis.__cabGpu.lost++}
    }`;
  }
 }]});
 try{
  const {default:Cabinet}=await vite.ssrLoadModule('/app/three-cabinet.tsx');
  const handle={current:null};
  const props={w:180,h:240,d:60,sections:2,shelves:4,shelfLevels:[20,40,60,80],drawerGroups:[{id:1,qty:2,section:1,level:2}],hanger:false,door:'hinged',open:false,tone:'#b8aa99',glassTone:'#dddddd'};
  function edit(p){const h=globalThis.__cabHooks;h.cursor=0;Cabinet(p,handle);for(const effect of h.effects){if(effect?.run){const fn=effect.run;delete effect.run;effect.cleanup=fn()}}}
  edit(props);
  for(let i=0;i<100;i++)edit({...props,shelfLevels:[10+i%70,40,60,80],drawerGroups:[{id:1,qty:1+i%3,section:1+i%2,level:i%70}]});
  // An invalid narrow opening omits drawer parts: preview must not dereference them.
  edit({...props,w:5});
  assert.equal(globalThis.__cabGpu.created,1);
  assert.equal(globalThis.__cabGpu.disposed,0);
  assert.equal(children.length,1);
  handle.current.fit();
  for(const effect of globalThis.__cabHooks.effects)effect?.cleanup?.();
  assert.equal(globalThis.__cabGpu.disposed,1);
  assert.equal(globalThis.__cabGpu.lost,1);
 }finally{
  await vite.close();Object.assign(globalThis,original);delete globalThis.__cabHooks;delete globalThis.__cabGpu;
 }
});
