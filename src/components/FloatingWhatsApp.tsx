import { useState } from 'react';
import { Check, Share2 } from 'lucide-react';
import { Lang } from '../data/content';

interface FloatingWhatsAppProps {
  lang: Lang;
}

export function FloatingWhatsApp({ lang }: FloatingWhatsAppProps) {
  const [sharedCopied, setSharedCopied] = useState(false);

  const message =
    lang === 'ar'
      ? 'مرحبًا IHM SOLUTIONS، أرغب في طلب خدمة.'
      : 'Bonjour IHM SOLUTIONS, je souhaite demander une prestation.';

  const href = `https://wa.me/213774617389?text=${encodeURIComponent(message)}`;
  const label = lang === 'ar' ? 'تواصل عبر واتساب' : 'Écrire sur WhatsApp';
  const shareLabel =
    lang === 'ar' ? 'مشاركة رابط الموقع' : 'Partager le site';

  async function handleShare() {
    const shareUrl = `${window.location.origin}${window.location.pathname}`;
    const shareTitle =
      lang === 'ar'
        ? 'IHM SOLUTIONS – خدمات للمنازل والمؤسسات · الجزائر'
        : 'IHM SOLUTIONS – Services à domicile & entreprises · Alger';
    const shareText =
      lang === 'ar'
        ? 'شاهد خدمات IHM SOLUTIONS في الجزائر العاصمة واطلب خدمتك مباشرة:'
        : 'Découvrez les services IHM SOLUTIONS à Alger et demandez votre intervention :';

    if (typeof navigator !== 'undefined' && typeof navigator.share === 'function') {
      try {
        await navigator.share({
          title: shareTitle,
          text: shareText,
          url: shareUrl,
        });
        return;
      } catch (err) {
        if (err instanceof Error && err.name === 'AbortError') {
          return;
        }
      }
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setSharedCopied(true);
      setTimeout(() => setSharedCopied(false), 2000);
    } catch {
      // Ignore clipboard failure if blocked
    }
  }

  const onlineLabel =
    lang === 'ar' ? 'متاح الآن لاستقبال الطلبات' : 'En ligne · Disponible';

  return (
    <div className="fixed bottom-5 right-5 z-50 flex items-center gap-2.5">
      <button
        type="button"
        onClick={handleShare}
        aria-label={shareLabel}
        title={shareLabel}
        className="inline-flex h-12 w-12 shrink-0 items-center justify-center rounded-full border border-[#d3deef] bg-white text-[#0d1a33] shadow-lg transition-transform duration-150 hover:scale-[1.03] hover:border-[#1a63d8] hover:text-[#1a63d8] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a93ff] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#eaf0fb] dark:hover:border-[#4a93ff] dark:hover:text-[#4a93ff]"
      >
        {sharedCopied ? (
          <Check className="h-5 w-5 text-[#15803d] dark:text-[#4ade80]" aria-hidden="true" />
        ) : (
          <Share2 className="h-5 w-5" aria-hidden="true" />
        )}
      </button>

      <a
        href={href}
        target="_blank"
        rel="noopener noreferrer"
        aria-label={`${label} · ${onlineLabel} · 0774 61 73 89`}
        title={onlineLabel}
        className="relative inline-flex min-h-[48px] items-center gap-2.5 whitespace-nowrap rounded-full border border-[#15803d]/30 bg-[#16a34a] px-4 py-3 text-sm font-semibold text-white shadow-lg transition-transform duration-150 hover:scale-[1.03] hover:bg-[#15803d] focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[#4a93ff]"
      >
        <span
          aria-hidden="true"
          className="font-mono-tabular absolute -top-1.5 -right-1.5 flex h-5 min-w-[20px] items-center justify-center rounded-full bg-[#cf2420] px-1 text-[11px] font-bold leading-none text-white ring-2 ring-white dark:bg-[#e5322d] dark:ring-[#0b1426]"
        >
          1
        </span>
        <svg
          viewBox="0 0 24 24"
          fill="none"
          stroke="currentColor"
          strokeWidth="2"
          strokeLinecap="round"
          strokeLinejoin="round"
          className="h-5 w-5 shrink-0"
          aria-hidden="true"
        >
          <path d="M21 11.5a8.38 8.38 0 0 1-.9 3.8 8.5 8.5 0 0 1-7.6 4.7 8.38 8.38 0 0 1-3.8-.9L3 21l1.9-5.7a8.38 8.38 0 0 1-.9-3.8 8.5 8.5 0 0 1 4.7-7.6 8.38 8.38 0 0 1 3.8-.9h.5a8.48 8.48 0 0 1 8 8v.5z" />
        </svg>
        <span className="relative flex h-2.5 w-2.5 shrink-0" aria-hidden="true">
          <span className="absolute inline-flex h-full w-full animate-ping rounded-full bg-[#dcfce7] opacity-90" />
          <span className="relative inline-flex h-2.5 w-2.5 rounded-full bg-[#4ade80] ring-2 ring-white/90" />
        </span>
        <span className="sr-only">{onlineLabel}</span>
        <span className="hidden sm:inline">{label}</span>
      </a>
    </div>
  );
}

