import { notFound } from "next/navigation";
import { TokenForm } from "@/components/forms/token-form";
import { PageHead } from "@/components/site/parts";
import { resolveLocale } from "@/i18n";
import { pageMeta } from "@/lib/seo";

type Props = { params: Promise<{ locale: string; step: string }>; searchParams: Promise<{ token?: string | string[] }> };
export async function generateMetadata({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  return pageMeta({ locale, route: "newsletter", title: t.nav.newsletter, index: false });
}

export default async function NewsletterStep({ params, searchParams }: Props) {
  const { t } = await resolveLocale(params);
  const { step } = await params;
  if (step !== "confirm" && step !== "leave") notFound();
  const token = String([(await searchParams).token].flat()[0] ?? "");
  const n = t.newsletter;
  const confirm = step === "confirm";
  return (
    <>
      <PageHead title={confirm ? n.confirmTitle : n.leaveTitle}>{confirm ? n.confirmText : n.leaveText}</PageHead>
      <section className="shell pb-32"><TokenForm step={step} token={token} labels={{ submit: confirm ? n.confirm : n.leave, done: confirm ? n.confirmed : n.left, invalid: n.invalid }} /></section>
    </>
  );
}
