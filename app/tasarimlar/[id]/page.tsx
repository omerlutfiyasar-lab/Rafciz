import { env } from "cloudflare:workers";
import Link from "next/link";
import { notFound } from "next/navigation";
import { requireChatGPTUser } from "@/app/chatgpt-auth";
import { deserializeProject } from "@/lib/project-model";

export default async function Page({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const user = await requireChatGPTUser(`/tasarimlar/${encodeURIComponent(id)}`);
  const design = await env.DB.prepare(`
    SELECT name, payload, updated_at, photo_key FROM saved_designs WHERE id = ? AND user_id = ?
  `).bind(id, user.id).first<{ name: string; payload: string; updated_at: string; photo_key: string | null }>();
  if (!design) notFound();

  const project = deserializeProject(JSON.parse(design.payload));
  return (
    <main className="saved-designs">
      <header>
        <Link href="/tasarimlar">← Tasarımlarım</Link>
        <h1>{design.name}</h1>
        <p>Son kayıt <time dateTime={design.updated_at}>{new Date(design.updated_at).toLocaleDateString("tr-TR")}</time></p>
      </header>
      {design.photo_key && <img src={`/api/designs/photo?id=${encodeURIComponent(id)}`} alt="Projede kayıtlı fotoğraf" />}
      <details>
        <summary>Kayıtlı tasarım verileri</summary>
        <pre style={{ whiteSpace: "pre-wrap", overflowWrap: "anywhere" }}>{JSON.stringify(project.data, null, 2)}</pre>
      </details>
    </main>
  );
}
