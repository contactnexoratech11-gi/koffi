import "server-only";
import { z } from "zod";
import { BookingStatus } from "@/generated/prisma/enums";
import type { Prisma } from "@/generated/prisma/client";

/** Filtres communs à la liste et à l'export : ce qui est affiché est ce qui est exporté. */
export function bookingFilters(params: URLSearchParams) {
  const q = (params.get("q") ?? "").trim().slice(0, 100);
  const status = z.enum(BookingStatus).safeParse(params.get("status")).data;
  const day = (name: string, end = false) => {
    const value = params.get(name) ?? "";
    return z.iso.date().safeParse(value).success ? new Date(`${value}T${end ? "23:59:59.999" : "00:00:00"}Z`) : undefined;
  };
  const field = params.get("by") === "event" ? "eventDate" : "createdAt";
  const contains = { contains: q, mode: "insensitive" as const };
  const where: Prisma.BookingRequestWhereInput = {
    status: status ?? { not: "ARCHIVED" },
    [field]: { gte: day("from"), lte: day("to", true) },
    ...(q && { OR: [{ fullName: contains }, { organization: contains }, { email: contains }, { phone: contains }, { reference: contains }, { city: contains }, { country: contains }] }),
  };
  return { where, q, status, by: field === "eventDate" ? "event" : "created", from: params.get("from") ?? "", to: params.get("to") ?? "" };
}

export const toSearch = (query: Record<string, string | string[] | undefined>) =>
  new URLSearchParams(Object.entries(query).flatMap(([k, v]) => (v === undefined ? [] : [[k, String([v].flat()[0] ?? "")]])));
