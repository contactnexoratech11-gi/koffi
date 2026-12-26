import type { BookingStatus, ContactTopic, EmailStatus, SubscriberStatus } from "@/generated/prisma/enums";

export const BOOKING_STATUS: Record<BookingStatus, string> = { NEW: "Nouveau", REVIEWING: "En cours d’étude", NEGOTIATING: "En négociation", CONFIRMED: "Confirmé", REJECTED: "Refusé", ARCHIVED: "Archivé" };
export const TOPICS: Record<ContactTopic, string> = { GENERAL: "Question générale", INTERVIEW: "Interview", PARTNERSHIP: "Partenariat" };
export const SUBSCRIBER_STATUS: Record<SubscriberStatus, string> = { PENDING: "À confirmer", ACTIVE: "Actif", UNSUBSCRIBED: "Désinscrit" };
export const EMAIL_STATUS: Record<EmailStatus, string> = { SENT: "Envoyé", FAILED: "Échec", NOT_CONFIGURED: "Non envoyé, SMTP absent" };
export const ACTIONS: Record<string, string> = { create: "Création", update: "Modification", delete: "Suppression", login: "Connexion", "login-failed": "Connexion refusée", send: "Envoi", export: "Export" };
