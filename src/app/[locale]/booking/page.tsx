import { BookingForm } from "@/components/forms/booking-form";
import { PageHead } from "@/components/site/parts";
import { resolveLocale } from "@/i18n";
import { pageMeta } from "@/lib/seo";

type Props = { params: Promise<{ locale: string }> };
export async function generateMetadata({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  return pageMeta({ locale, route: "booking", title: t.booking.title, description: t.home.bookingText });
}

export default async function Booking({ params }: Props) {
  const { locale, t } = await resolveLocale(params);
  return (
    <>
      <PageHead title={t.booking.title}>{t.booking.lead}</PageHead>
      <section className="shell grid gap-16 pb-32 lg:grid-cols-[1fr_2fr] lg:gap-24">
        <aside className="lg:sticky lg:top-28 lg:self-start">
          <p className="max-w-md text-lg">{t.booking.text}</p>
          <ol className="mt-10 max-w-md space-y-5">
            {t.booking.steps.map((step, i) => <li key={step} className="grid grid-cols-[2.6rem_1fr] text-ash"><span className="font-display text-3xl leading-none text-leaf">{i + 1}</span><span>{step}</span></li>)}
          </ol>
        </aside>
        <BookingForm locale={locale} t={t} />
      </section>
    </>
  );
}
