import { notFound } from "next/navigation";
import { addBookingNote, deleteBooking, setBookingStatus } from "@/admin/desk-actions";
import { BOOKING_STATUS } from "@/admin/labels";
import { Head } from "@/components/admin/bits";
import { ActionForm, ConfirmButton, SelectField, TextArea } from "@/components/admin/form";
import { fr } from "@/i18n/fr";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { formatDate } from "@/lib/format";

export default async function Booking({ params }: { params: Promise<{ id: string }> }) {
  await requirePermission("bookings");
  const { id } = await params;
  const b = await db.bookingRequest.findUnique({ where: { id }, include: { notes: { orderBy: { createdAt: "desc" }, include: { author: { select: { name: true } } } } } });
  if (!b) notFound();
  const stamp = (d: Date) => `${formatDate(d, "fr", { dateStyle: "medium", timeStyle: "short" })} UTC`;
  const facts = [
    ["Organisation", b.organization], ["Prestation", fr.booking.services[b.serviceType as keyof typeof fr.booking.services] ?? b.serviceType], ["Date souhaitée", formatDate(b.eventDate, "fr", { dateStyle: "full" })],
    ["Ville", `${b.city}, ${b.country}`], ["Lieu", b.venue], ["Budget estimatif", b.budget], ["Langue", b.locale === "en" ? "Anglais" : "Français"], ["Reçue le", stamp(b.createdAt)],
  ].filter(([, v]) => v);
  return (
    <>
      <Head title={b.fullName} back={{ href: "/admin/bookings", label: "Demandes de booking" }}><span className="self-center font-mono text-lg text-mint">{b.reference}</span></Head>
      <div className="grid gap-8 xl:grid-cols-[1.6fr_1fr]">
        <div className="space-y-8">
          <div className="flex flex-wrap gap-3">
            <a className="btn" href={`mailto:${b.email}?subject=${encodeURIComponent(`Votre demande ${b.reference}`)}`}>{b.email}</a>
            <a className="btn" href={`tel:${b.phone.replace(/[^\d+]/g, "")}`}>{b.phone}</a>
            {b.whatsapp && <a className="btn" href={`https://wa.me/${b.whatsapp.replace(/\D/g, "")}`} target="_blank" rel="noopener noreferrer">WhatsApp</a>}
          </div>
          <dl className="border-t border-line">{facts.map(([k, v]) => <div key={k} className="grid gap-x-4 border-b border-line py-2.5 sm:grid-cols-[11rem_1fr]"><dt className="text-ash">{k}</dt><dd>{v}</dd></div>)}</dl>
          <section><h2 className="mb-2">Description du projet</h2><p className="max-w-2xl whitespace-pre-wrap [overflow-wrap:anywhere]">{b.description}</p></section>
          <ConfirmButton label="Supprimer la demande" question={`Supprimer définitivement la demande ${b.reference} et ses notes ?`} action={deleteBooking.bind(null, b.id)} />
        </div>
        <div className="space-y-6">
          <section className="panel">
            <ActionForm key={b.status} action={setBookingStatus.bind(null, b.id)} submit="Enregistrer le statut">
              <SelectField name="status" label="Statut" defaultValue={b.status} options={Object.entries(BOOKING_STATUS)} />
            </ActionForm>
          </section>
          <section className="panel">
            <h2 className="mb-4">Notes internes</h2>
            <ActionForm key={b.notes.length} action={addBookingNote.bind(null, b.id)} submit="Ajouter la note">
              <TextArea name="text" label="Nouvelle note" help="Visible par l’équipe uniquement." rows={3} />
            </ActionForm>
            <ul className="mt-5">{b.notes.map((n) => <li key={n.id} className="border-t border-line py-3"><p className="whitespace-pre-wrap [overflow-wrap:anywhere]">{n.text}</p><p className="mt-1 text-ash">{n.author?.name ?? "Compte supprimé"}, {stamp(n.createdAt)}</p></li>)}</ul>
          </section>
        </div>
      </div>
    </>
  );
}
