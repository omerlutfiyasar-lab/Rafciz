import { notFound } from "next/navigation";
import { safeRelativeReturnPath } from "@/app/chatgpt-auth";
import { signIn } from "@/lib/hostinger/auth";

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
      <h1>Furnecto giriş</h1>
      <form action={async () => {
        "use server";
        await signIn("google", { redirectTo });
      }}>
        <button type="submit">Google ile giriş yap</button>
      </form>
    </main>
  );
}
