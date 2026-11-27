import { useState } from 'react';
import { Download, Smartphone, X } from 'lucide-react';
import { Lang } from '../data/content';
import { usePWAInstall } from '../hooks/usePWAInstall';

interface PWAInstallButtonProps {
  lang: Lang;
}

export function PWAInstallButton({ lang }: PWAInstallButtonProps) {
  const { isInstallable, isInstalled, isIOS, install } = usePWAInstall();
  const [showGuide, setShowGuide] = useState(false);

  if (isInstalled) {
    return null;
  }

  const label =
    lang === 'ar'
      ? isIOS
        ? 'تثبيت على الآيفون'
        : 'تثبيت تطبيق الأندرويد'
      : isIOS
        ? 'Installer sur iOS'
        : "Installer l'app Android";

  async function handleClick() {
    if (isInstallable) {
      const accepted = await install();
      if (accepted) return;
    }
    setShowGuide(true);
  }

  return (
    <>
      <button
        type="button"
        onClick={handleClick}
        className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#1a63d8]/35 bg-[#1a63d8]/10 px-5 py-3 text-sm font-semibold text-[#1a63d8] transition-colors duration-150 hover:bg-[#1a63d8]/20 dark:border-[#4a93ff]/40 dark:bg-[#4a93ff]/15 dark:text-[#4a93ff] dark:hover:bg-[#4a93ff]/25"
      >
        {isInstallable ? (
          <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
        ) : (
          <Smartphone className="h-4 w-4 shrink-0" aria-hidden="true" />
        )}
        <span>{label}</span>
      </button>

      {showGuide && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="pwa-guide-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-[#0b1426]/70 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#d3deef] bg-white p-6 shadow-2xl dark:border-[#24365f] dark:bg-[#121f3a]">
            <div className="flex items-start justify-between gap-4">
              <div className="flex items-center gap-3">
                <img
                  src="/pwa-192x192.png"
                  alt="IHM App"
                  className="h-12 w-12 rounded-xl border border-[#d3deef] object-cover dark:border-[#24365f]"
                />
                <div>
                  <h3
                    id="pwa-guide-title"
                    className="font-display text-lg font-bold text-[#0d1a33] dark:text-[#eaf0fb]"
                  >
                    {lang === 'ar'
                      ? 'تثبيت تطبيق IHM SOLUTIONS'
                      : "Installer l'application IHM SOLUTIONS"}
                  </h3>
                  <p className="text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                    {lang === 'ar'
                      ? 'يعمل كتطبيق مستقل مع أيقونة على الشاشة الرئيسية'
                      : "Fonctionne comme une application autonome sur l'écran d'accueil"}
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setShowGuide(false)}
                aria-label={lang === 'ar' ? 'إغلاق' : 'Fermer'}
                className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg border border-[#d3deef] text-[#4a5d80] hover:text-[#0d1a33] dark:border-[#24365f] dark:text-[#9db0d0] dark:hover:text-[#eaf0fb]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            {isIOS ? (
              <ol className="mt-5 space-y-2.5 text-sm leading-relaxed text-[#0d1a33] dark:text-[#eaf0fb]">
                <li>
                  {lang === 'ar'
                    ? '1. افتح الموقع في متصفح Safari واضغط على زر المشاركة في الأسفل.'
                    : '1. Ouvrez le site dans Safari et appuyez sur le bouton Partager.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? '2. اختر «إضافة إلى الشاشة الرئيسية» (Add to Home Screen).'
                    : "2. Choisissez « Sur l'écran d'accueil »."}
                </li>
              </ol>
            ) : (
              <ol className="mt-5 space-y-2.5 text-sm leading-relaxed text-[#0d1a33] dark:text-[#eaf0fb]">
                <li>
                  {lang === 'ar'
                    ? '1. افتح رابط التطبيق في متصفح Chrome على هاتف الأندرويد.'
                    : '1. Ouvrez le lien dans Chrome sur votre téléphone Android.'}
                </li>
                <li>
                  {lang === 'ar'
                    ? '2. اضغط على القائمة (⋮) في الأعلى ثم اختر «تثبيت التطبيق» أو «الإضافة إلى الشاشة الرئيسية».'
                    : "2. Appuyez sur le menu (⋮) en haut puis sélectionnez « Installer l'application »."}
                </li>
              </ol>
            )}

            <button
              type="button"
              onClick={() => setShowGuide(false)}
              className="mt-6 min-h-[44px] w-full rounded-xl bg-[#1a63d8] px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1552b5] dark:bg-[#4a93ff] dark:text-[#0b1426]"
            >
              {lang === 'ar' ? 'حسنًا، فهمت' : "D'accord"}
            </button>
          </div>
        </div>
      )}
    </>
  );
}
