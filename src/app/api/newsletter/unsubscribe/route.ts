import { leaveNewsletter } from "@/server/form-actions";

/** Désinscription en un clic des messageries (RFC 8058, en-tête List-Unsubscribe-Post). */
export async function POST(request: Request) {
  const form = new FormData();
  form.set("token", new URL(request.url).searchParams.get("token") ?? "");
  return new Response(null, { status: (await leaveNewsletter("idle", form)) === "done" ? 200 : 404 });
}
