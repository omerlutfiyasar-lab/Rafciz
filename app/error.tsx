"use client";
import Link from "next/link";

export default function ErrorPage({reset}:{error:Error & {digest?:string};reset:()=>void}) {
 return <main style={{maxWidth:640,margin:"10vh auto",padding:24}} role="alert">
  <h1>Bu ekran yüklenemedi</h1>
  <p>Furnecto bir sorunla karşılaştı. Önce tekrar deneyin. Son kaydedilen tasarımınızı yeniden açabilirsiniz; kaydedilmemiş son değişiklikler geri gelmeyebilir.</p>
  <button type="button" onClick={reset}>Tekrar dene</button>{" "}
  <Link href="/">Ana sayfaya dön</Link>
 </main>;
}
