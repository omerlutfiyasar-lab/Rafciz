import test from "node:test";
import assert from "node:assert/strict";
import {readFileSync} from "node:fs";
import {transform} from "esbuild";

// Load the pure TypeScript geometry module without requiring a TS runtime loader.
const source=readFileSync(new URL("../lib/manufacturing/back-panel.ts",import.meta.url),"utf8");
const compiled=await transform(source,{loader:"ts",format:"esm"});
const {backPanelDimensions:calculate}=await import("data:text/javascript;base64,"+Buffer.from(compiled.code).toString("base64"));

test("4 mm overlay back uses finished body dimensions",()=>{
 const p=calculate(190,80,1.8,.4);
 assert.equal(p.mount,"overlay");assert.equal(p.h,190);assert.equal(p.w,80);
});
test("8 mm grooved back respects 9 mm grooves",()=>{
 const p=calculate(190,80,1.8,.8);
 assert.equal(p.mount,"grooved");
 assert.ok(Math.abs(p.h-187.2)<1e-9);
 assert.ok(Math.abs(p.w-78.2)<1e-9);
});
test("18 mm inset back fits inside 18 mm carcass",()=>{
 const p=calculate(190,80,1.8,1.8);
 assert.equal(p.mount,"inset");
 assert.ok(Math.abs(p.h-186.4)<1e-9);
 assert.ok(Math.abs(p.w-76.4)<1e-9);
});
