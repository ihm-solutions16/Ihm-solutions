import { useState } from 'react';
import {
  Check,
  Copy,
  ExternalLink,
  Instagram,
  Mail,
  MapPin,
  MessageSquare,
  Phone,
} from 'lucide-react';
import { COMPANY, Lang, UI_COPY } from '../data/content';

interface ContactSectionProps {
  lang: Lang;
}

export function ContactSection({ lang }: ContactSectionProps) {
  const copy = UI_COPY[lang].contact;
  const [copied, setCopied] = useState(false);

  const smsPrefill =
    lang === 'ar'
      ? 'مرحبًا خدمة العملاء IHM SOLUTIONS، أرغب في الاستفسار أو طلب خدمة.'
      : 'Bonjour service client IHM SOLUTIONS, je souhaite un renseignement ou une intervention.';
  const smsHref = `${COMPANY.smsHref}?body=${encodeURIComponent(smsPrefill)}`;

  async function handleCopyEmail() {
    try {
      await navigator.clipboard.writeText(COMPANY.email);
      setCopied(true);
      setTimeout(() => setCopied(false), 1800);
    } catch {
      const el = document.getElementById('ihm-email');
      if (el) {
        const range = document.createRange();
        range.selectNodeContents(el);
        const sel = window.getSelection();
        sel?.removeAllRanges();
        sel?.addRange(range);
      }
    }
  }

  return (
    <section
      id="contact"
      aria-labelledby="t-contact"
      className="border-b border-[#d3deef] bg-white py-16 dark:border-[#24365f] dark:bg-[#121f3a] sm:py-20"
    >
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
        <p className="text-sm font-semibold text-[#1a63d8] dark:text-[#4a93ff]">
          {copy.eyebrow}
        </p>
        <h2
          id="t-contact"
          className="font-display mt-2 text-3xl font-bold tracking-tight text-[#0d1a33] dark:text-[#eaf0fb] sm:text-4xl"
        >
          {copy.title}
        </h2>
        <p className="mt-3 max-w-[60ch] text-base text-[#4a5d80] dark:text-[#9db0d0]">
          {copy.sub}
        </p>

        <div className="mt-10 grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
          <div className="rounded-2xl border border-[#d3deef] bg-[#f4f7fc] p-6 dark:border-[#24365f] dark:bg-[#0b1426]">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#4a5d80] dark:text-[#9db0d0]">
              <Phone className="h-4 w-4 shrink-0 text-[#1a63d8] dark:text-[#4a93ff]" aria-hidden="true" />
              <h3>{copy.telTitle}</h3>
            </div>
            <div className="mt-4 space-y-2">
              {COMPANY.phones.map((phone) => (
                <a
                  key={phone.display}
                  href={phone.href}
                  dir="ltr"
                  className="font-mono-tabular block text-xl font-bold text-[#0d1a33] transition-colors duration-150 hover:text-[#1a63d8] dark:text-[#eaf0fb] dark:hover:text-[#4a93ff]"
                >
                  {phone.display}
                </a>
              ))}
            </div>
            <p className="mt-3 text-xs text-[#4a5d80] dark:text-[#9db0d0]">{copy.telHint}</p>
            <a
              href={smsHref}
              className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#1a63d8]/40 bg-white px-3.5 py-2 text-xs font-semibold text-[#1a63d8] transition-colors duration-150 hover:border-[#1a63d8] hover:bg-[#1a63d8]/5 dark:border-[#4a93ff]/40 dark:bg-[#121f3a] dark:text-[#4a93ff]"
            >
              <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>
                {lang === 'ar' ? 'رسالة قصيرة SMS لخدمة العملاء' : 'SMS service client'}
              </span>
            </a>
          </div>

          <div className="rounded-2xl border border-[#d3deef] bg-[#f4f7fc] p-6 dark:border-[#24365f] dark:bg-[#0b1426]">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#4a5d80] dark:text-[#9db0d0]">
              <Mail className="h-4 w-4 shrink-0 text-[#1a63d8] dark:text-[#4a93ff]" aria-hidden="true" />
              <h3>{copy.mailTitle}</h3>
            </div>
            <p
              id="ihm-email"
              dir="ltr"
              className="mt-4 break-all font-mono-tabular text-base font-semibold text-[#0d1a33] select-all dark:text-[#eaf0fb]"
            >
              {COMPANY.email}
            </p>
            <div className="mt-5 flex flex-wrap items-center gap-2.5">
              <button
                type="button"
                onClick={handleCopyEmail}
                className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-[#d3deef] bg-white px-4 py-2 text-xs font-semibold text-[#0d1a33] transition-colors duration-150 hover:border-[#1a63d8] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#eaf0fb] dark:hover:border-[#4a93ff]"
              >
                {copied ? (
                  <Check className="h-3.5 w-3.5 text-[#15803d] dark:text-[#4ade80]" aria-hidden="true" />
                ) : (
                  <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                )}
                <span>{copied ? copy.copied : copy.copy}</span>
              </button>
              <a
                href={`mailto:${COMPANY.email}`}
                className="inline-flex min-h-[40px] shrink-0 items-center whitespace-nowrap rounded-lg px-3 py-2 text-xs font-semibold text-[#1a63d8] underline-offset-4 hover:underline dark:text-[#4a93ff]"
              >
                mailto
              </a>
            </div>
          </div>

          <div className="rounded-2xl border border-[#d3deef] bg-[#f4f7fc] p-6 dark:border-[#24365f] dark:bg-[#0b1426]">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#4a5d80] dark:text-[#9db0d0]">
              <Instagram className="h-4 w-4 shrink-0 text-[#cf2420] dark:text-[#e5322d]" aria-hidden="true" />
              <h3>{lang === 'ar' ? 'إنستغرام الرسمي' : 'Instagram officiel'}</h3>
            </div>
            <p
              dir="ltr"
              className="font-mono-tabular mt-4 text-lg font-bold text-[#0d1a33] dark:text-[#eaf0fb] rtl:text-right"
            >
              {COMPANY.instagramHandle}
            </p>
            <p className="mt-2 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
              {lang === 'ar'
                ? 'تابع أعمالنا وتدخلاتنا اليومية في الجزائر'
                : 'Suivez nos réalisations et interventions à Alger'}
            </p>
            <a
              href={COMPANY.instagramUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-4 inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#cf2420]/35 bg-white px-4 py-2 text-xs font-semibold text-[#cf2420] transition-colors duration-150 hover:border-[#cf2420] dark:border-[#e5322d]/35 dark:bg-[#121f3a] dark:text-[#ff8f8c]"
            >
              <Instagram className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
              <span>{lang === 'ar' ? 'زيارة صفحة إنستغرام' : 'Ouvrir Instagram'}</span>
              <ExternalLink className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
            </a>
          </div>

          <div className="rounded-2xl border border-[#d3deef] bg-[#f4f7fc] p-6 dark:border-[#24365f] dark:bg-[#0b1426]">
            <div className="flex items-center gap-2.5 text-sm font-semibold text-[#4a5d80] dark:text-[#9db0d0]">
              <MapPin className="h-4 w-4 shrink-0 text-[#1a63d8] dark:text-[#4a93ff]" aria-hidden="true" />
              <h3>{copy.addrTitle}</h3>
            </div>
            <p className="font-display mt-4 text-xl font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
              {copy.addrValue}
            </p>
            <a
              href={COMPANY.mapsUrl}
              target="_blank"
              rel="noopener noreferrer"
              className="mt-5 inline-flex min-h-[40px] items-center gap-2 text-sm font-semibold text-[#1a63d8] underline-offset-4 transition-colors duration-150 hover:underline dark:text-[#4a93ff]"
            >
              <span>{copy.mapsLink}</span>
              <ExternalLink className="h-4 w-4 shrink-0" aria-hidden="true" />
            </a>
          </div>
        </div>
      </div>
    </section>
  );
}
