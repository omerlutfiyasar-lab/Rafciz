"use client";

import { useCallback, useEffect, useMemo, useRef, useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogHeader, DialogTitle } from "./ui/dialog";
import { parseDesign, type DesignKind } from "../lib/design-schema";
import {parseDesignBackup} from "../lib/design-backup";

type Entry = { id: string; name: string; kind: DesignKind; revision: number };
type Baseline = { json: string; photo: string; name: string };

export default function DesignStorage<T>({ kind, data, onLoad, photo = "", defaultName }: { kind: DesignKind; data: T; onLoad: (data: T, photo: string) => void; photo?: string; defaultName: string }) {
  const json = useMemo(() => JSON.stringify(data), [data]);
  const [pendingOpen, setPendingOpen] = useState<string | null>(null);
  const [name, setName] = useState(defaultName);
  const [entries, setEntries] = useState<Entry[]>([]);
  const [selected, setSelected] = useState("");
  const [current, setCurrent] = useState<{ id: string; revision: number } | null>(null);
  const [baseline, setBaseline] = useState<Baseline>({ json, photo, name: defaultName });
  const [saved, setSaved] = useState(false);
  const [busy, setBusy] = useState(false);
  const [message, setMessage] = useState("");
  const [signin, setSignin] = useState(false);
  const [pendingBackup,setPendingBackup]=useState<ReturnType<typeof parseDesignBackup>|null>(null);
  const latest = useRef({ json, photo });
  const apply = useRef(onLoad);
  const opening = useRef(false);

  useEffect(() => { latest.current = { json, photo }; apply.current = onLoad; }, [json, photo, onLoad]);
  const dirty = json !== baseline.json || photo !== baseline.photo || name !== baseline.name;

  const list = useCallback(async () => {
    try {
      const response = await fetch("/api/designs"), body = await response.json();
      if (response.status === 401) { setSignin(true); return; }
      if (!response.ok) throw Error(body.error);
      setSignin(false);
      setEntries((body.designs || []).filter((entry: Entry) => entry.kind === kind));
    } catch { setMessage("Kayıt listesi yüklenemedi. Yenilemeyi deneyebilirsin."); }
  }, [kind]);

  const open = useCallback(async (id: string) => {
    if (!id || opening.current) return;
    opening.current = true; setBusy(true); setMessage("");
    const before = latest.current;
    try {
      const response = await fetch(`/api/designs?id=${encodeURIComponent(id)}`), body = await response.json();
      if (!response.ok) throw Error(body.error || "Kayıt açılamadı.");
      if (body.design.kind !== kind) throw Error("Bu kayıt başka bir tasarım ekranına ait. Tasarımlarım bölümünden aç.");
      const parsed = parseDesign(kind, body.design.data);
      if (!parsed.success) throw Error("Kaydın ölçüleri okunamadı; mevcut çizim değiştirilmedi.");
      if (before.json !== latest.current.json || before.photo !== latest.current.photo) throw Error("Yüklenirken çizimi değiştirdin. Değişikliklerin korundu; kaydı yeniden açabilirsin.");
      const nextBaseline = { json: JSON.stringify(parsed.data), photo: body.design.photo || "", name: body.design.name };
      apply.current(parsed.data as T, nextBaseline.photo);
      setName(nextBaseline.name); setCurrent({ id: body.design.id, revision: body.design.revision }); setSelected(body.design.id); setBaseline(nextBaseline); setSaved(true); setMessage("Tasarım açıldı.");
    } catch (error) { setMessage(error instanceof Error ? error.message : "Kayıt açılamadı."); }
    finally { opening.current = false; setBusy(false); }
  }, [kind]);

  useEffect(() => {
    const timer = window.setTimeout(() => { void list(); const id = new URLSearchParams(location.search).get("design"); if (id) void open(id); }, 0);
    return () => window.clearTimeout(timer);
  }, [list, open]);
  useEffect(() => { if (!dirty) return; const warn = (event: BeforeUnloadEvent) => { event.preventDefault(); event.returnValue = ""; }; addEventListener("beforeunload", warn); return () => removeEventListener("beforeunload", warn); }, [dirty]);

  const save = async (copy: boolean) => {
    if (busy) return;
    const parsed = parseDesign(kind, data);
    if (!parsed.success) { setMessage(`Kaydedilemedi: ${parsed.error.issues[0]?.message}`); return; }
    if (name.trim().length < 2) { setMessage("En az iki karakter tasarım adı yaz."); return; }
    setBusy(true); setMessage("");
    const snapshot = { json: JSON.stringify(parsed.data), photo, name: name.trim() };
    try {
      const form = new FormData();
      form.append("metadata", JSON.stringify({ name: snapshot.name, kind, data: parsed.data, id: copy ? undefined : current?.id, revision: copy ? undefined : current?.revision, removePhoto: photo === "" }));
      const needsPhoto = (photo.startsWith("data:") && (copy || !current || photo !== baseline.photo)) || (photo.startsWith("/api/designs/photo?") && (copy || !current));
      if (needsPhoto) { const blob = await fetch(photo).then(response => { if (!response.ok) throw Error("Mekân fotoğrafı okunamadı."); return response.blob(); }); form.append("photo", blob, "mekan-fotografi"); }
      const response = await fetch("/api/designs", { method: !copy && current ? "PUT" : "POST", body: form }), body = await response.json();
      if (response.status === 401) setSignin(true);
      if (!response.ok) throw Error(body.error || "Kayıt yapılamadı.");
      setCurrent({ id: body.id, revision: body.revision }); setSelected(body.id); setBaseline(snapshot); setSaved(true); setMessage("Hesabına kaydedildi. Başka cihazda Tasarımlarım bölümünden açabilirsin."); await list();
    } catch (error) { setMessage(error instanceof Error ? error.message : "Kayıt yapılamadı. Çalışman ekranda duruyor."); }
    finally { setBusy(false); }
  };

  const exportBackup=async()=>{
    setBusy(true);setMessage("");
    try{
      let portablePhoto=photo;
      if(photo&&!photo.startsWith("data:")){
        const response=await fetch(photo);if(!response.ok)throw Error("Fotoğraf indirilemedi; yedek oluşturulmadı.");
        const blob=await response.blob();
        portablePhoto=await new Promise<string>((resolve,reject)=>{const reader=new FileReader();reader.onload=()=>resolve(String(reader.result));reader.onerror=()=>reject(Error("Fotoğraf okunamadı."));reader.readAsDataURL(blob)});
      }
      const backup={format:"rafciz-design",version:1,kind,name:name.trim(),data,photo:portablePhoto};
      parseDesignBackup(backup,kind);
      const url=URL.createObjectURL(new Blob([JSON.stringify(backup)],{type:"application/json"}));
      const link=document.createElement("a");link.href=url;link.download="Furnecto-tasarim-yedegi.json";link.click();setTimeout(()=>URL.revokeObjectURL(url),1000);
      setMessage("Tasarım ve varsa fotoğrafı yedek dosyasına eklendi. Dosyayı güvenli bir yerde saklayın.");
    }catch(error){setMessage(error instanceof Error?error.message:"Yedek indirilemedi.")}finally{setBusy(false)}
  };
  const importBackup=async(file?:File)=>{
    if(!file)return;
    if(file.size>13*1024*1024){setMessage("Yedek en fazla 13 MB olabilir.");return}
    try{setPendingBackup(parseDesignBackup(JSON.parse(await file.text()),kind));setMessage("")}catch(error){setMessage(error instanceof Error?error.message:"Yedek okunamadı.")}
  };
  const restoreBackup=()=>{if(!pendingBackup)return;apply.current(pendingBackup.data as T,pendingBackup.photo);setName(pendingBackup.name);setCurrent(null);setSelected("");setSaved(false);setPendingBackup(null);setMessage("Yedek açıldı. Hesabınızda saklamak için Hesabıma kaydet'e basın.")};
  const returnTo = kind === "room" ? "/oda-tasarim" : kind === "cabinet" ? "/dolap-tasarim" : kind === "template" ? "/tasarla" : "/";
  return <section className="design-storage" aria-label="Tasarım kaydı"><details className="storage-panel"><summary>Tasarımı kaydet / aç <small>· {dirty ? "Kaydedilmemiş değişiklik" : current ? name : "Yeni çizim"}</small></summary><div className="design-save-row"><label>Tasarım adı<input maxLength={120} value={name} onChange={event => setName(event.target.value)} placeholder={defaultName} /></label><button disabled={busy || signin} onClick={() => save(false)}>{busy ? "İşlem sürüyor…" : "Hesabıma kaydet"}</button><button disabled={busy || signin} onClick={() => save(true)}>Kopya kaydet</button><a href="/tasarimlar">Tasarımlarım</a></div><details><summary>Kayıtlı tasarım aç</summary><div className="design-open-row"><label>Kayıt seç<select value={selected} onChange={event => setSelected(event.target.value)}><option value="">Tasarım seç</option>{entries.map(entry => <option value={entry.id} key={entry.id}>{entry.name}</option>)}</select></label><button disabled={busy || !selected} onClick={() => { if (dirty) setPendingOpen(selected); else void open(selected); }}>Seçileni aç</button><button disabled={busy} onClick={list}>Listeyi yenile</button></div>{dirty && <p>Bir kayıt açmadan önce ekrandaki değişikliklerini kaydet veya kopya kaydet.</p>}</details><div className="design-open-row"><button disabled={busy} onClick={exportBackup}>Yedeği indir</button><label>Yedekten aç<input disabled={busy} type="file" accept=".json,application/json" onChange={event=>{void importBackup(event.target.files?.[0]);event.target.value=""}}/></label></div><Dialog open={Boolean(pendingBackup)} onOpenChange={open=>{if(!open)setPendingBackup(null)}}><DialogContent><DialogHeader><DialogTitle>Yedeği aç</DialogTitle><DialogDescription>Bu dosya ekrandaki tasarımın yerini alır. Kaydedilmemiş değişiklikleriniz varsa önce yedek indirin.</DialogDescription></DialogHeader><button onClick={restoreBackup}>Yedeği aç ve çizimi değiştir</button><button onClick={()=>setPendingBackup(null)}>Vazgeç</button></DialogContent></Dialog><small>{dirty ? "Kaydedilmemiş değişiklik var." : saved ? "Bu sürüm hesabında kayıtlı." : "Bu çizim henüz hesabına kaydedilmedi."}</small>{message && <p role="status">{message}</p>}{signin && <p>Hesaba kayıt için <a href={`/signin-with-chatgpt?return_to=${encodeURIComponent(returnTo)}`}>giriş yap</a>. Önce mevcut çalışmanın kesim listesini indirebilirsin.</p>}<Dialog open={Boolean(pendingOpen)} onOpenChange={openDialog => { if (!openDialog) setPendingOpen(null); }}><DialogContent><DialogHeader><DialogTitle>Kaydedilmemiş değişiklikler var</DialogTitle><DialogDescription>Seçtiğin kaydı açmak ekrandaki değişikliklerin yerini alır.</DialogDescription></DialogHeader><button onClick={() => { const id = pendingOpen; setPendingOpen(null); if (id) void open(id); }}>Kaydetmeden aç</button><button onClick={() => setPendingOpen(null)}>Çizime dön</button></DialogContent></Dialog></details></section>;
}
