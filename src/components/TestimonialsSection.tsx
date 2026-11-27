import { MessageSquarePlus, Star } from 'lucide-react';
import { Lang, SERVICES } from '../data/content';

export interface ReviewRecord {
  id: string;
  clientName: string;
  serviceId: string;
  rating: number;
  comment: string;
  referenceCode: string;
  createdAt: string;
}

interface TestimonialsSectionProps {
  lang: Lang;
  reviews: ReviewRecord[];
  loading: boolean;
  error: boolean;
  onWriteReview: () => void;
}

const COPY = {
  fr: {
    eyebrow: 'Retours vérifiés après intervention',
    title: 'Ce que disent nos clients',
    sub: 'Après chaque mission à Kouba et Alger, nos clients évaluent directement la qualité, la ponctualité et le sérieux du prestataire envoyé.',
    cta: 'Évaluer une prestation',
    averageLabel: 'Note moyenne',
    countLabel: 'évaluations enregistrées',
    emptyTitle: 'Aucune évaluation publiée pour le moment',
    emptyDesc:
      'Les avis affichés ici proviennent exclusivement des clients ayant évalué une intervention IHM SOLUTIONS via leur suivi direct.',
    errorTitle: 'Impossible de charger les évaluations pour le moment',
    errorDesc: 'Veuillez actualiser la page ou contacter notre équipe au 0774 61 73 89.',
    refPrefix: 'Dossier',
  },
  ar: {
    eyebrow: 'تقييمات حقيقية بعد إنجاز الخدمة',
    title: 'آراء عملائنا في خدماتنا',
    sub: 'بعد كل تدخّل في القبة والجزائر العاصمة، يقيّم عملاؤنا مباشرةً جودة العمل والالتزام بالمواعيد واحترافية مقدّم الخدمة.',
    cta: 'أضف تقييمك الآن',
    averageLabel: 'متوسط التقييم',
    countLabel: 'تقييمات مسجّلة',
    emptyTitle: 'لا توجد تقييمات منشورة بعد',
    emptyDesc:
      'تُعرض هنا التقييمات التي يرسلها عملاء IHM SOLUTIONS مباشرةً بعد إتمام التدخّل لضمان الشفافية الكاملة.',
    errorTitle: 'تعذر تحميل التقييمات حاليًا',
    errorDesc: 'يرجى تحديث الصفحة أو الاتصال بنا مباشرة على 0774 61 73 89.',
    refPrefix: 'ملف',
  },
} as const;

export function TestimonialsSection({
  lang,
  reviews,
  loading,
  error,
  onWriteReview,
}: TestimonialsSectionProps) {
  const copy = COPY[lang];

  function getServiceTitle(serviceId: string): string {
    const match = SERVICES.find((s) => s.id === serviceId);
    return match ? match.title[lang] : serviceId;
  }

  function formatDate(iso: string): string {
    try {
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ' : 'fr-DZ', {
        dateStyle: 'medium',
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 10);
    }
  }

  const averageRating =
    reviews.length > 0
      ? (reviews.reduce((sum, item) => sum + item.rating, 0) / reviews.length).toFixed(1)
      : null;

  return (
    <section
      id="testimonials"
      aria-labelledby="t-testimonials"
      className="border-b border-[#d3deef] bg-white py-16 dark:border-[#24365f] dark:bg-[#121f3a] sm:py-20"
    >
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-sm font-semibold text-[#1a63d8] dark:text-[#4a93ff]">
              {copy.eyebrow}
            </p>
            <h2
              id="t-testimonials"
              className="font-display mt-2 text-3xl font-bold tracking-tight text-[#0d1a33] dark:text-[#eaf0fb] sm:text-4xl"
            >
              {copy.title}
            </h2>
            <p className="mt-3 max-w-[60ch] text-base text-[#4a5d80] dark:text-[#9db0d0]">
              {copy.sub}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-4">
            {averageRating && (
              <div className="flex items-center gap-3 border-e border-[#d3deef] pe-4 dark:border-[#24365f]">
                <span className="font-mono-tabular text-2xl font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                  {averageRating}
                  <span className="text-sm font-medium text-[#4a5d80] dark:text-[#9db0d0]">
                    /5
                  </span>
                </span>
                <div className="text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                  <p className="font-semibold text-[#0d1a33] dark:text-[#eaf0fb]">
                    {copy.averageLabel}
                  </p>
                  <p className="font-mono-tabular">
                    {reviews.length} {copy.countLabel}
                  </p>
                </div>
              </div>
            )}

            <button
              type="button"
              onClick={onWriteReview}
              className="inline-flex min-h-[44px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-5 py-2.5 text-sm font-semibold text-[#0d1a33] transition-colors duration-150 hover:border-[#1a63d8] hover:text-[#1a63d8] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb] dark:hover:border-[#4a93ff] dark:hover:text-[#4a93ff]"
            >
              <MessageSquarePlus className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>{copy.cta}</span>
            </button>
          </div>
        </div>

        {loading ? (
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-3">
            {[0, 1, 2].map((idx) => (
              <div
                key={idx}
                className="h-40 animate-pulse rounded-2xl border border-[#d3deef] bg-[#f4f7fc] dark:border-[#24365f] dark:bg-[#0b1426]"
              />
            ))}
          </div>
        ) : error ? (
          <div className="mt-10 rounded-2xl border border-[#d3deef] bg-[#f4f7fc] p-8 dark:border-[#24365f] dark:bg-[#0b1426]">
            <h3 className="font-display text-lg font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
              {copy.errorTitle}
            </h3>
            <p className="mt-2 text-sm text-[#4a5d80] dark:text-[#9db0d0]">{copy.errorDesc}</p>
          </div>
        ) : reviews.length === 0 ? (
          <div className="mt-10 flex flex-col items-start justify-between gap-6 rounded-2xl border border-[#d3deef] bg-[#f4f7fc] p-8 dark:border-[#24365f] dark:bg-[#0b1426] sm:flex-row sm:items-center">
            <div>
              <h3 className="font-display text-lg font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                {copy.emptyTitle}
              </h3>
              <p className="mt-2 max-w-[58ch] text-sm text-[#4a5d80] dark:text-[#9db0d0]">
                {copy.emptyDesc}
              </p>
            </div>
            <button
              type="button"
              onClick={onWriteReview}
              className="min-h-[44px] shrink-0 whitespace-nowrap rounded-xl bg-[#cf2420] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#b51d1a] dark:bg-[#e5322d]"
            >
              {copy.cta}
            </button>
          </div>
        ) : (
          <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
            {reviews.slice(0, 6).map((review) => (
              <article
                key={review.id}
                className="flex flex-col justify-between rounded-2xl border border-[#d3deef] bg-[#f4f7fc] p-6 dark:border-[#24365f] dark:bg-[#0b1426]"
              >
                <div>
                  <div className="flex items-center justify-between gap-3">
                    <div
                      className="flex items-center gap-1"
                      aria-label={`${review.rating} / 5`}
                    >
                      {[1, 2, 3, 4, 5].map((star) => (
                        <Star
                          key={star}
                          className={`h-4 w-4 ${
                            star <= review.rating
                              ? 'fill-[#cf2420] text-[#cf2420] dark:fill-[#e5322d] dark:text-[#e5322d]'
                              : 'text-[#d3deef] dark:text-[#24365f]'
                          }`}
                          aria-hidden="true"
                        />
                      ))}
                    </div>
                    <span className="font-mono-tabular text-xs font-semibold text-[#4a5d80] dark:text-[#9db0d0]">
                      {formatDate(review.createdAt)}
                    </span>
                  </div>

                  <p className="mt-4 text-sm leading-relaxed text-[#0d1a33] dark:text-[#eaf0fb]">
                    “{review.comment}”
                  </p>
                </div>

                <div className="mt-6 border-t border-[#d3deef] pt-4 dark:border-[#24365f]">
                  <p className="font-display text-sm font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                    {review.clientName}
                  </p>
                  <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                    <span>{getServiceTitle(review.serviceId)}</span>
                    {review.referenceCode && (
                      <>
                        <span aria-hidden="true">·</span>
                        <span dir="ltr" className="font-mono-tabular">
                          {copy.refPrefix} {review.referenceCode}
                        </span>
                      </>
                    )}
                  </div>
                </div>
              </article>
            ))}
          </div>
        )}
      </div>
    </section>
  );
}
