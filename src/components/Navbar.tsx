import { Phone } from 'lucide-react';
import { COMPANY, Lang, UI_COPY } from '../data/content';

interface NavbarProps {
  lang: Lang;
  onOpenWorkers: () => void;
}

export function Navbar({ lang, onOpenWorkers }: NavbarProps) {
  const copy = UI_COPY[lang].nav;

  return (
    <header className="sticky top-0 z-40 border-b border-[#d3deef] bg-[#f4f7fc]/90 backdrop-blur-md dark:border-[#24365f] dark:bg-[#0b1426]/90">
      <div className="mx-auto flex max-w-[1160px] items-center justify-between gap-8 px-4 py-3.5 sm:px-6">
        <a
          href="#accueil"
          className="flex shrink-0 items-center gap-2.5 whitespace-nowrap text-base font-bold tracking-tight text-[#0d1a33] dark:text-[#eaf0fb]"
        >
          <img
            src="/assets/ihm-icon.jpg"
            alt=""
            width={36}
            height={36}
            referrerPolicy="no-referrer"
            className="h-9 w-9 shrink-0 rounded-lg border border-[#d3deef] object-cover dark:border-[#24365f]"
          />
          <span className="font-display whitespace-nowrap">
            IHM <span className="text-[#1a63d8] dark:text-[#4a93ff]">SOLUTIONS</span>
          </span>
        </a>

        <nav
          aria-label={lang === 'ar' ? 'التنقل الرئيسي' : 'Navigation principale'}
          className="hidden items-center gap-7 text-sm font-medium text-[#4a5d80] dark:text-[#9db0d0] md:flex"
        >
          <a
            href="#services"
            className="shrink-0 whitespace-nowrap underline-offset-4 transition-colors duration-150 hover:text-[#0d1a33] hover:underline dark:hover:text-[#eaf0fb]"
          >
            {copy.services}
          </a>
          <a
            href="#process"
            className="shrink-0 whitespace-nowrap underline-offset-4 transition-colors duration-150 hover:text-[#0d1a33] hover:underline dark:hover:text-[#eaf0fb]"
          >
            {copy.process}
          </a>
          <a
            href="#request"
            className="shrink-0 whitespace-nowrap underline-offset-4 transition-colors duration-150 hover:text-[#0d1a33] hover:underline dark:hover:text-[#eaf0fb]"
          >
            {copy.request}
          </a>
          <button
            type="button"
            onClick={onOpenWorkers}
            className="shrink-0 whitespace-nowrap font-semibold text-[#1a63d8] underline-offset-4 transition-colors duration-150 hover:underline dark:text-[#4a93ff]"
          >
            {lang === 'ar' ? 'للحرفيين' : 'Artisans'}
          </button>
          <a
            href="#contact"
            className="shrink-0 whitespace-nowrap underline-offset-4 transition-colors duration-150 hover:text-[#0d1a33] hover:underline dark:hover:text-[#eaf0fb]"
          >
            {copy.contact}
          </a>
        </nav>

        <div className="flex shrink-0 items-center">
          <a
            href={COMPANY.phones[0].href}
            dir="ltr"
            className="font-mono-tabular inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg bg-[#cf2420] px-4 py-2 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#b51d1a] dark:bg-[#e5322d] dark:hover:bg-[#cc2924]"
          >
            <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
            <span>{copy.callCta}</span>
          </a>
        </div>
      </div>
    </header>
  );
}
