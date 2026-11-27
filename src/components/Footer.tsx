import { COMPANY, Lang, UI_COPY } from '../data/content';

interface FooterProps {
  lang: Lang;
  onOpenAdmin: () => void;
  onOpenPromo: () => void;
  onOpenWorkers: () => void;
}

export function Footer({ lang, onOpenAdmin, onOpenPromo, onOpenWorkers }: FooterProps) {
  const copy = UI_COPY[lang].footer;
  const nav = UI_COPY[lang].nav;

  const legalItems = [
    { label: copy.rc, value: COMPANY.legal.rc },
    { label: copy.nif, value: COMPANY.legal.nif },
    { label: copy.nis, value: COMPANY.legal.nis },
    { label: copy.ai, value: COMPANY.legal.ai },
  ];

  return (
    <footer className="bg-[#f4f7fc] py-12 text-sm text-[#4a5d80] dark:bg-[#0b1426] dark:text-[#9db0d0]">
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-6 border-b border-[#d3deef] pb-8 dark:border-[#24365f]">
          <div className="flex items-center gap-3">
            <img
              src="/assets/ihm-icon.jpg"
              alt=""
              width={32}
              height={32}
              referrerPolicy="no-referrer"
              className="h-8 w-8 rounded-md border border-[#d3deef] object-cover dark:border-[#24365f]"
            />
            <span className="font-display text-base font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
              IHM <span className="text-[#1a63d8] dark:text-[#4a93ff]">SOLUTIONS</span>
            </span>
          </div>

          <nav
            aria-label={lang === 'ar' ? 'روابط التذييل' : 'Liens de pied de page'}
            className="flex flex-wrap items-center gap-6 font-medium"
          >
            <a href="#services" className="hover:text-[#0d1a33] dark:hover:text-[#eaf0fb]">
              {nav.services}
            </a>
            <a href="#process" className="hover:text-[#0d1a33] dark:hover:text-[#eaf0fb]">
              {nav.process}
            </a>
            <a href="#request" className="hover:text-[#0d1a33] dark:hover:text-[#eaf0fb]">
              {nav.request}
            </a>
            <a href="#contact" className="hover:text-[#0d1a33] dark:hover:text-[#eaf0fb]">
              {nav.contact}
            </a>
            <a
              href={COMPANY.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="font-semibold text-[#0d1a33] underline-offset-4 hover:text-[#cf2420] hover:underline dark:text-[#eaf0fb] dark:hover:text-[#ff8f8c]"
            >
              Instagram
            </a>
            <a
              href={COMPANY.smsHref}
              className="font-semibold text-[#1a63d8] underline-offset-4 hover:underline dark:text-[#4a93ff]"
            >
              {lang === 'ar' ? 'خدمة العملاء SMS' : 'SMS Client'}
            </a>
            <button
              type="button"
              onClick={onOpenWorkers}
              className="font-semibold text-[#15803d] underline-offset-4 hover:underline dark:text-[#4ade80]"
            >
              {lang === 'ar' ? 'فضاء الحرفيين' : 'Espace Artisans'}
            </button>
            <button
              type="button"
              onClick={onOpenPromo}
              className="font-semibold text-[#cf2420] underline-offset-4 hover:underline dark:text-[#e5322d]"
            >
              {lang === 'ar' ? 'فيديو إعلاني' : 'Vidéo promo'}
            </button>
            <button
              type="button"
              onClick={onOpenAdmin}
              className="font-semibold text-[#1a63d8] underline-offset-4 hover:underline dark:text-[#4a93ff]"
            >
              {lang === 'ar' ? 'إدارة الطلبات' : 'Administration'}
            </button>
          </nav>
        </div>

        <div className="py-8">
          <h2 className="font-display text-sm font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
            {copy.legalTitle}
          </h2>
          <dl className="mt-4 grid grid-cols-1 gap-5 sm:grid-cols-2 lg:grid-cols-4">
            {legalItems.map((item) => (
              <div key={item.label}>
                <dt className="text-xs font-medium text-[#4a5d80] dark:text-[#9db0d0]">
                  {item.label}
                </dt>
                <dd
                  dir="ltr"
                  className="font-mono-tabular mt-1 font-semibold text-[#0d1a33] dark:text-[#eaf0fb] rtl:text-right"
                >
                  {item.value}
                </dd>
              </div>
            ))}
          </dl>
        </div>

        <div className="border-t border-[#d3deef] pt-6 text-xs dark:border-[#24365f]">
          <p>{copy.copyright}</p>
        </div>
      </div>
    </footer>
  );
}
