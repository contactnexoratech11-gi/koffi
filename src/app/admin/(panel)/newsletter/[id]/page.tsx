import { notFound } from "next/navigation";
import { deleteNewsletter, saveNewsletter, sendNewsletterBatch } from "@/admin/desk-actions";
import { Head, Notice } from "@/components/admin/bits";
import { ActionForm, ConfirmButton, Input, TextArea } from "@/components/admin/form";
import { SendNewsletter } from "@/components/admin/send-newsletter";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { mailConfigured } from "@/lib/env";

export default async function Letter({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("newsletter", "edit");
  const { id } = await params;
  const letter = id === "new" ? null : await db.newsletter.findUnique({ where: { id } });
  if (id !== "new" && !letter) notFound();
  const recipients = letter ? await db.subscriber.count({ where: { status: "ACTIVE", deliveries: { none: { newsletterId: letter.id } } } }) : 0;
  const back = { href: "/admin/newsletter", label: "Newsletter" };
  if (letter && letter.status !== "DRAFT") {
    return (
      <>
        <Head title={letter.subjectFr} back={back} />
        {letter.status === "SENDING" ? <SendNewsletter send={sendNewsletterBatch.bind(null, letter.id)} recipients={recipients} resume /> : <Notice>Newsletter envoyée.</Notice>}
        <p className="mt-8 max-w-2xl whitespace-pre-wrap">{letter.bodyFr}</p>
      </>
    );
  }
  const area = (name: "bodyFr" | "bodyEn", label: string, required = false) => <TextArea name={name} label={label} required={required} rows={10} defaultValue={letter?.[name]} help={required ? "Texte simple. Les adresses https:// deviennent des liens. Le lien de désinscription s’ajoute seul." : undefined} />;
  return (
    <>
      <Head title={letter ? letter.subjectFr : "Nouvelle newsletter"} back={back} />
      <ActionForm action={saveNewsletter.bind(null, letter?.id ?? null)} submit="Enregistrer le brouillon" className="max-w-4xl space-y-6" extra={letter && <ConfirmButton label="Supprimer" question="Supprimer ce brouillon ?" action={deleteNewsletter.bind(null, letter.id)} />}>
        <div className="grid gap-5 md:grid-cols-2"><Input name="subjectFr" label="Objet (français)" required defaultValue={letter?.subjectFr} /><Input name="subjectEn" label="Objet (anglais)" defaultValue={letter?.subjectEn} /></div>
        {area("bodyFr", "Message (français)", true)}{area("bodyEn", "Message (anglais)")}
      </ActionForm>
      {letter && <section className="mt-12 border-t border-line pt-8">{mailConfigured ? <SendNewsletter send={sendNewsletterBatch.bind(null, letter.id)} recipients={recipients} resume={false} /> : <Notice tone="warn">Configurez l’envoi d’e-mails pour diffuser cette newsletter.</Notice>}</section>}
    </>
  );
}
