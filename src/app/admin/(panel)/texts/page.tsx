import Link from "next/link";
import { saveTexts } from "@/admin/text-actions";
import { TEXT_SECTIONS } from "@/admin/text-sections";
import { Head } from "@/components/admin/bits";
import { ActionForm, Input, TextArea } from "@/components/admin/form";
import { requirePermission } from "@/lib/auth/session";
import { getOverrides, textsOf } from "@/server/texts";

export default async function Texts({ searchParams }: { searchParams: Promise<{ s?: string }> }) {
  await requirePermission("site", "edit");
  const { s = "home" } = await searchParams;
  const section = Object.hasOwn(TEXT_SECTIONS, s) ? s : "home";
  const [overrides, fr, en] = [await getOverrides(), textsOf("fr"), textsOf("en")];
  const paths = Object.keys(fr).filter((p) => p.startsWith(`${section}.`));
  const field = (locale: "fr" | "en", path: string) => {
    const name = `${locale}.${path}`;
    const original = (locale === "fr" ? fr : en)[path] ?? "";
    const props = { name, label: locale === "fr" ? "Français" : "Anglais", defaultValue: overrides[name] ?? original, help: overrides[name] ? `Texte d’origine : ${original}` : undefined };
    return original.length > 70 ? <TextArea {...props} /> : <Input {...props} />;
  };
  return (
    <>
      <Head title="Textes du site" />
      <p className="mb-6 max-w-3xl text-ash">Choisissez une rubrique, modifiez, enregistrez. Le site est mis à jour aussitôt. Videz un champ pour retrouver le texte d’origine. La grande photo, la biographie et les textes d’ouverture se modifient dans « Page d’accueil » et « Biographie ».</p>
      <nav aria-label="Rubriques" className="mb-8 flex flex-wrap gap-2">
        {Object.entries(TEXT_SECTIONS).map(([key, label]) => <Link key={key} href={`?s=${key}`} aria-current={key === section ? "page" : undefined} className="btn aria-[current]:border-leaf aria-[current]:text-mint">{label}</Link>)}
      </nav>
      <ActionForm key={section} action={saveTexts.bind(null, section)} submit="Enregistrer" className="max-w-5xl space-y-6">
        {paths.map((path) => <div key={path} className="grid gap-4 border-t border-line pt-5 md:grid-cols-2">{field("fr", path)}{field("en", path)}</div>)}
      </ActionForm>
    </>
  );
}
