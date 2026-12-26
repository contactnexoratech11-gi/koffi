import { describe, expect, it } from "vitest";
import { flatten, withOverrides } from "../src/lib/texts";
import { parseFields } from "@/admin/parse";
import { resources, type Field } from "@/admin/resources";
import { en } from "@/i18n/en";
import { fr } from "@/i18n/fr";
import { href, localizedRewrites, switchLocale } from "@/i18n/routes";
import { hashPassword, passwordProblem, verifyPassword } from "@/lib/auth/password";
import { can, EDITOR_MODULES, MODULES, type Module } from "@/lib/auth/permissions";
import { csvCell, jsonLd, parseVideo, slugify } from "@/lib/format";
import { bookingSchema, fieldErrors } from "@/lib/schemas";

const form = (values: Record<string, string>) => { const f = new FormData(); for (const [k, v] of Object.entries(values)) f.set(k, v); return f; };

describe("rôles", () => {
  const all = Object.keys(MODULES) as Module[];
  it("donne tout au super administrateur", () => { for (const m of all) expect(can({ role: "SUPER_ADMIN", modules: [] }, m, "delete")).toBe(true); });
  it("limite chaque responsable à son périmètre", () => {
    expect(all.filter((m) => can({ role: "MANAGEMENT", modules: [] }, m)).sort()).toEqual(["bookings", "events", "media", "messages", "partners"]);
    expect(all.filter((m) => can({ role: "COMMUNICATION", modules: [] }, m)).sort()).toEqual(["biography", "gallery", "media", "music", "news", "newsletter", "press"]);
  });
  it("interdit à l'éditeur de publier, supprimer ou sortir de ses modules", () => {
    const editor = { role: "EDITOR" as const, modules: ["news", "bookings", "users"] };
    expect(can(editor, "news", "edit")).toBe(true);
    expect(can(editor, "news", "publish")).toBe(false);
    expect(can(editor, "news", "delete")).toBe(false);
    for (const m of all.filter((m) => m !== "news" && m !== "media")) expect(can(editor, m)).toBe(false);
    expect(EDITOR_MODULES).not.toContain("bookings");
  });
});

describe("mots de passe", () => {
  it("vérifie le bon, refuse le mauvais et les empreintes abîmées", async () => {
    const hash = await hashPassword("Kinshasa-la-belle");
    expect(await verifyPassword("Kinshasa-la-belle", hash)).toBe(true);
    expect(await verifyPassword("kinshasa-la-belle", hash)).toBe(false);
    expect(await verifyPassword("x", "abc")).toBe(false);
  });
  it("écarte les mots de passe faibles", () => { expect(passwordProblem("court")).toBeTruthy(); expect(passwordProblem("aaaaaaaaaaaaaaaa")).toBeTruthy(); expect(passwordProblem("Bercy19fevrier")).toBeNull(); });
});

describe("booking", () => {
  const valid = { fullName: "A", organization: "", email: " Test@Mail.com ", phone: "+243 810 000 000", whatsapp: "", country: "RDC", city: "Kinshasa", serviceType: "concert", eventDate: "2090-05-01", venue: "", budget: "1", description: "Un concert en plein air, 5 000 personnes.", consent: "on" };
  it("accepte une demande valide et normalise l'e-mail", () => expect(bookingSchema.parse(valid).email).toBe("test@mail.com"));
  it("nomme chaque champ fautif", () => {
    const r = bookingSchema.safeParse({ ...valid, email: "x", phone: "abc", eventDate: "2001-01-01", serviceType: "autre", consent: undefined, fullName: "" });
    expect(fieldErrors(r.error!)).toEqual({ email: "email", phone: "phone", eventDate: "date", serviceType: "choice", consent: "consent", fullName: "required" });
  });
});

describe("back-office", () => {
  const fields = (key: string) => resources[key]!.fields;
  it("refuse les liens non http", () => {
    const f: Field[] = [{ name: "u", label: "", type: "url" }];
    expect(parseFields(f, form({ u: "javascript:alert(1)" })).ok).toBe(false);
    expect(parseFields(f, form({ u: "https://a.b" })).ok).toBe(true);
    const row = JSON.stringify([{ label: "x", url: "javascript:alert(1)" }]);
    const r = parseFields(fields("releases"), form({ title: "T", type: "SOLO", year: "2000", links: row }));
    expect(!r.ok && r.errors.links).toContain("Ligne 1");
  });
  it("signale les champs obligatoires et les années hors limites", () => {
    const r = parseFields(fields("releases"), form({ type: "SOLO", year: "12" }));
    expect(!r.ok && Object.keys(r.errors).sort()).toEqual(["title", "year"]);
    const e = parseFields(fields("releases"), form({ title: "T", type: "SOLO" }));
    expect(!e.ok && Object.keys(e.errors)).toEqual(["year"]);
  });
  it("ignore les champs inconnus, statut compris", () => {
    const r = parseFields(fields("partners"), form({ name: "P", status: "PUBLISHED", id: "x" }));
    expect(r.ok && Object.keys(r.data).sort()).toEqual(["descriptionEn", "descriptionFr", "logoId", "name", "position", "url"]);
  });
});

describe("utilitaires", () => {
  it("fabrique des adresses propres", () => { expect(slugify("Affaire d’État")).toBe("affaire-d-etat"); expect(slugify("???")).toBe("sans-titre"); });
  it("reconnaît les vidéos autorisées seulement", () => {
    expect(parseVideo("https://youtu.be/abcdefghijk?t=3")?.id).toBe("abcdefghijk");
    expect(parseVideo("https://www.youtube.com/watch?list=x&v=abcdefghijk")?.id).toBe("abcdefghijk");
    expect(parseVideo("https://evil.com/?https://youtu.be/abcdefghijk")).toBeNull();
  });
  it("neutralise les formules et le HTML", () => { expect(csvCell('=HYPERLINK("x")')).toBe(`"'=HYPERLINK(""x"")"`); expect(jsonLd({ a: "</script>" }).__html).not.toContain("<"); });
});

describe("langues", () => {
  it("garde la page en changeant de langue", () => {
    expect(switchLocale("/fr/actualites/mon-titre", "en")).toBe("/en/news/mon-titre");
    expect(switchLocale("/en/booking", "fr")).toBe("/fr/booking");
    expect(switchLocale("/fr/inconnu", "en")).toBe("/en");
    expect(href("fr", "events", "x")).toBe("/fr/evenements/x");
    expect(localizedRewrites().some((r) => r.source.startsWith("/fr/evenements"))).toBe(true);
  });
  it("traduit tous les textes", () => {
    const walk = (a: object, b: object, path = ""): void => { for (const [k, v] of Object.entries(a)) { const w = (b as Record<string, unknown>)[k]; expect(typeof w, path + k).toBe(typeof v); if (typeof v === "object") walk(v as object, w as object, `${path}${k}.`); else expect(w, path + k).not.toBe(""); } };
    walk(fr, en);
  });
});

describe("textes modifiables", () => {
  const base = { a: "un", b: { c: ["x", "y"] } };
  it("aplatit le dictionnaire", () => expect(flatten(base)).toEqual({ a: "un", "b.c.0": "x", "b.c.1": "y" }));
  it("n'applique que les écarts de la langue demandée", () => expect(withOverrides(base, "fr", { "fr.b.c.1": "z", "en.a": "one", "fr.a": "" })).toEqual({ a: "un", b: { c: ["x", "z"] } }));
});
