import { notFound } from "next/navigation";
import { safeRelativeReturnPath } from "@/app/chatgpt-auth";
import { signOut } from "@/lib/hostinger/auth";

export default async function Page({
  searchParams,
}: {
  searchParams: Promise<{ return_to?: string | string[] }>;
}) {
  if (process.env.FURNECTO_RUNTIME !== "hostinger") notFound();
  const { return_to } = await searchParams;
  const redirectTo = safeRelativeReturnPath(typeof return_to === "string" ? return_to : "/");
  return (
    <main>
      <h1>Furnecto oturumunu kapat</h1>
      <form action={async () => {
        "use server";
        await signOut({ redirectTo });
      }}>
        <button type="submit">Çıkış yap</button>
      </form>
    </main>
  );
}
