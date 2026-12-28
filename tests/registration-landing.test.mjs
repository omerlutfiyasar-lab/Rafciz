import test from "node:test";
import assert from "node:assert/strict";
import {createElement} from "react";
import {renderToStaticMarkup} from "react-dom/server";
import {harness} from "./helpers/workflow-harness.mjs";

test("visitor sees separate customer and Usta registration paths with current free access rules", async () => {
 const h=await harness();
 try {
  const {default:Landing}=await h.vite.ssrLoadModule("/app/uyelik/registration-landing.tsx");
  const html=renderToStaticMarkup(createElement(Landing,{
   signIn:"/hostinger-auth/sign-in?return_to=%2Fuyelik",
   customerSignIn:"/hostinger-auth/sign-in?return_to=%2Fmusteri",
   proSignIn:"/hostinger-auth/sign-in?return_to=%2Fuyelik%3Frol%3Dusta%23usta-kaydi",
   freeAccess:true,documentFree:true
  }));
  assert.match(html,/Müşteri olarak başla/);
  assert.match(html,/Usta olarak başla/);
  assert.match(html,/return_to=%2Fmusteri/);
  assert.match(html,/return_to=%2Fuyelik%3Frol%3Dusta%23usta-kaydi/);
  assert.match(html,/6 AY ÜCRETSİZ/);
  assert.match(html,/Ustalık belgesi yüklemen gerekmez/);
  assert.match(html,/otomatik ücret alınmaz/);
  const paid=renderToStaticMarkup(createElement(Landing,{
   signIn:"/signin-with-chatgpt?return_to=%2Fuyelik",
   customerSignIn:"/signin-with-chatgpt?return_to=%2Fmusteri",
   proSignIn:"/signin-with-chatgpt?return_to=%2Fuyelik%3Frol%3Dusta%23usta-kaydi",
   freeAccess:false,documentFree:false
  }));
  assert.doesNotMatch(paid,/6 AY ÜCRETSİZ/);
  assert.doesNotMatch(paid,/Ustalık belgesi yüklemen gerekmez/);
 } finally{await h.close()}
});
