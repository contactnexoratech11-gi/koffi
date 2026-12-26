import { BOOKING_STATUS } from "@/admin/labels";
import { bookingFilters } from "@/admin/bookings";
import { fr } from "@/i18n/fr";
import { audit } from "@/lib/audit";
import { requirePermission } from "@/lib/auth/session";
import { db } from "@/lib/db";
import { csvCell, isoDate } from "@/lib/format";

export async function GET(request: Request) {
  const user = await requirePermission("bookings");
  const { where } = bookingFilters(new URL(request.url).searchParams);
  const rows = await db.bookingRequest.findMany({ where, orderBy: { createdAt: "desc" } });
  const head = ["Référence", "Reçue le", "Statut", "Nom", "Organisation", "E-mail", "Téléphone", "WhatsApp", "Pays", "Ville", "Lieu", "Prestation", "Date souhaitée", "Budget", "Description"];
  const body = rows.map((b) => [
    b.reference, isoDate(b.createdAt), BOOKING_STATUS[b.status], b.fullName, b.organization, b.email, b.phone, b.whatsapp, b.country, b.city, b.venue,
    fr.booking.services[b.serviceType as keyof typeof fr.booking.services] ?? b.serviceType, isoDate(b.eventDate), b.budget, b.description,
  ]);
  await audit({ user, action: "export", entity: "booking", summary: `Export de ${rows.length} demandes` });
  // BOM et point-virgule : Excel en français ouvre le fichier sans réglage.
  return new Response("\ufeff" + [head, ...body].map((r) => r.map(csvCell).join(";")).join("\r\n"), {
    headers: { "Content-Type": "text/csv; charset=utf-8", "Content-Disposition": `attachment; filename="bookings-${isoDate(new Date())}.csv"`, "Cache-Control": "no-store" },
  });
}
