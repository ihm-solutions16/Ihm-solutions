import { FormEvent, useState } from 'react';
import {
  ArrowDownLeft,
  ArrowDownRight,
  CheckCircle2,
  MessageCircle,
  Moon,
  Phone,
  Send,
  ShieldCheck,
  Sun,
  Wrench,
  Zap,
} from 'lucide-react';
import {
  ALGIERS_COMMUNES,
  COMPANY,
  Lang,
  ServiceItem,
  SERVICES,
  Theme,
  UI_COPY,
} from '../data/content';
import { createServiceRequest } from '../lib/firestoreStore';
import { PWAInstallButton } from './PWAInstallButton';

interface HeroProps {
  lang: Lang;
  theme: Theme;
  onChangeLang: (lang: Lang) => void;
  onChangeTheme: (theme: Theme) => void;
  onOpenWorkers: () => void;
}

export function Hero({
  lang,
  theme,
  onChangeLang,
  onChangeTheme,
  onOpenWorkers,
}: HeroProps) {
  const copy = UI_COPY[lang].hero;
  const [logoError, setLogoError] = useState(false);

  // Express no-login customer shortcut state
  const [quickService, setQuickService] = useState<ServiceItem['id']>('plumbing');
  const [quickName, setQuickName] = useState('');
  const [quickPhone, setQuickPhone] = useState('');
  const [quickCommune, setQuickCommune] = useState(ALGIERS_COMMUNES[0].fr);
  const [quickNote, setQuickNote] = useState('');
  const [quickSubmitting, setQuickSubmitting] = useState(false);
  const [quickError, setQuickError] = useState<string | null>(null);
  const [quickRef, setQuickRef] = useState<string | null>(null);
  const [quickSnapshot, setQuickSnapshot] = useState<{
    name: string;
    phone: string;
    serviceId: ServiceItem['id'];
    commune: string;
  } | null>(null);

  async function handleQuickSubmit(e: FormEvent) {
    e.preventDefault();
    setQuickError(null);

    const cleanName = quickName.trim();
    const cleanPhone = quickPhone.trim();
    const digits = cleanPhone.replace(/[\s\-().+]/g, '');

    if (cleanName.length < 2) {
      setQuickError(
        lang === 'ar'
          ? 'يرجى كتابة الاسم (حرفان على الأقل).'
          : 'Veuillez indiquer votre nom (2 caractères min.).'
      );
      return;
    }
    if (digits.length < 9 || digits.length > 15 || !/^\d+$/.test(digits)) {
      setQuickError(
        lang === 'ar'
          ? 'يرجى إدخال رقم هاتف صحيح للتواصل.'
          : 'Veuillez saisir un numéro de téléphone valide.'
      );
      return;
    }

    const svcName =
      SERVICES.find((s) => s.id === quickService)?.title[lang] ?? quickService;
    const detailsText =
      quickNote.trim().length >= 6
        ? quickNote.trim()
        : lang === 'ar'
          ? `طلب سريع لخدمة ${svcName} (${quickCommune})`
          : `Demande express ${svcName} (${quickCommune})`;

    setQuickSubmitting(true);
    try {
      const created = await createServiceRequest({
        clientType: 'individual',
        fullName: cleanName,
        phone: cleanPhone,
        email: '',
        serviceId: quickService,
        commune: quickCommune,
        urgency: '24h',
        details: detailsText,
      });
      setQuickRef(created.ref);
      setQuickSnapshot({
        name: cleanName,
        phone: cleanPhone,
        serviceId: quickService,
        commune: quickCommune,
      });
      setQuickName('');
      setQuickPhone('');
      setQuickNote('');
    } catch {
      setQuickError(
        lang === 'ar'
          ? 'تعذر إرسال الطلب السريع، حاول مجددًا أو اتصل بـ 0774 61 73 89.'
          : 'Erreur lors de l’envoi. Appelez le 0774 61 73 89.'
      );
    } finally {
      setQuickSubmitting(false);
    }
  }

  return (
    <section
      id="accueil"
      className="relative overflow-hidden border-b border-[#d3deef] bg-[#f4f7fc] dark:border-[#24365f] dark:bg-[#0b1426]"
    >
      <div
        aria-hidden="true"
        className="pointer-events-none absolute inset-0 opacity-60 dark:opacity-100"
        style={{
          backgroundImage:
            'radial-gradient(760px 360px at 82% 0%, rgba(74, 147, 255, 0.16), transparent 70%), linear-gradient(to bottom, rgba(74, 147, 255, 0.05) 1px, transparent 1px)',
          backgroundSize: '100% 100%, 100% 56px',
        }}
      />

      <div className="relative mx-auto max-w-[1160px] px-4 pb-12 pt-6 sm:px-6 sm:pb-16 sm:pt-8">
        <div className="mb-8 flex flex-wrap items-center justify-between gap-4 border-b border-[#d3deef] pb-4 dark:border-[#24365f]">
          <p className="text-sm font-medium text-[#1a63d8] dark:text-[#4a93ff]">
            {copy.meta}
          </p>

          <div className="flex flex-wrap items-center gap-3">
            <div
              role="group"
              aria-label={copy.langLabel}
              className="inline-flex items-center rounded-lg border border-[#d3deef] bg-white p-1 dark:border-[#24365f] dark:bg-[#121f3a]"
            >
              <button
                type="button"
                onClick={() => onChangeLang('ar')}
                className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors duration-150 ${
                  lang === 'ar'
                    ? 'bg-[#1a63d8] text-white dark:bg-[#4a93ff] dark:text-[#0b1426]'
                    : 'text-[#4a5d80] hover:text-[#0d1a33] dark:text-[#9db0d0] dark:hover:text-[#eaf0fb]'
                }`}
              >
                العربية
              </button>
              <button
                type="button"
                onClick={() => onChangeLang('fr')}
                className={`min-h-[34px] shrink-0 whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors duration-150 ${
                  lang === 'fr'
                    ? 'bg-[#1a63d8] text-white dark:bg-[#4a93ff] dark:text-[#0b1426]'
                    : 'text-[#4a5d80] hover:text-[#0d1a33] dark:text-[#9db0d0] dark:hover:text-[#eaf0fb]'
                }`}
              >
                Français
              </button>
            </div>

            <div
              role="group"
              aria-label={lang === 'ar' ? 'المظهر' : 'Thème'}
              className="inline-flex items-center rounded-lg border border-[#d3deef] bg-white p-1 dark:border-[#24365f] dark:bg-[#121f3a]"
            >
              <button
                type="button"
                onClick={() => onChangeTheme('dark')}
                className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors duration-150 ${
                  theme === 'dark'
                    ? 'bg-[#0b1426] text-[#eaf0fb] dark:bg-[#24365f]'
                    : 'text-[#4a5d80] hover:text-[#0d1a33] dark:text-[#9db0d0] dark:hover:text-[#eaf0fb]'
                }`}
              >
                <Moon className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.themeDark}</span>
              </button>
              <button
                type="button"
                onClick={() => onChangeTheme('light')}
                className={`inline-flex min-h-[34px] shrink-0 items-center gap-1.5 whitespace-nowrap rounded-md px-3 py-1 text-xs font-semibold transition-colors duration-150 ${
                  theme === 'light'
                    ? 'bg-[#e8effa] text-[#0d1a33]'
                    : 'text-[#4a5d80] hover:text-[#0d1a33] dark:text-[#9db0d0] dark:hover:text-[#eaf0fb]'
                }`}
              >
                <Sun className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                <span>{copy.themeLight}</span>
              </button>
            </div>
          </div>
        </div>

        <div className="grid grid-cols-1 items-stretch gap-10 lg:grid-cols-12 lg:gap-12">
          <div className="flex flex-col justify-center lg:col-span-7">
            <h1 className="font-display text-[clamp(2.25rem,4.5vw,3.75rem)] font-extrabold leading-[1.15] tracking-tight text-[#0d1a33] dark:text-[#eaf0fb]">
              {copy.titleStart}{' '}
              <span className="text-[#cf2420] dark:text-[#e5322d]">{copy.titleEm}</span>
            </h1>

            <p className="mt-5 max-w-[58ch] text-base leading-relaxed text-[#4a5d80] dark:text-[#9db0d0] sm:text-lg">
              {copy.lead}
            </p>

            <div className="mt-8 flex flex-wrap items-center gap-3">
              <a
                href={COMPANY.phones[0].href}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2.5 whitespace-nowrap rounded-xl bg-[#cf2420] px-6 py-3 text-base font-semibold text-white transition-colors duration-150 hover:bg-[#b51d1a] dark:bg-[#e5322d] dark:hover:bg-[#cc2924]"
              >
                <Phone className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span className="font-mono-tabular" dir="ltr">
                  {COMPANY.phones[0].display}
                </span>
              </a>

              <a
                href="#request"
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#d3deef] bg-white px-5 py-3 text-sm font-semibold text-[#0d1a33] transition-colors duration-150 hover:border-[#1a63d8] hover:text-[#1a63d8] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#eaf0fb] dark:hover:border-[#4a93ff] dark:hover:text-[#4a93ff]"
              >
                <span>{copy.secondaryCta}</span>
                {lang === 'ar' ? (
                  <ArrowDownLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <ArrowDownRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
              </a>

              <button
                type="button"
                onClick={onOpenWorkers}
                className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#1a63d8]/45 bg-[#1a63d8]/10 px-5 py-3 text-sm font-semibold text-[#1a63d8] transition-colors duration-150 hover:bg-[#1a63d8]/15 dark:border-[#4a93ff]/45 dark:text-[#4a93ff]"
              >
                <Wrench className="h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'ar' ? 'فضاء أصحاب الحرف' : 'Espace Artisans'}
                </span>
              </button>

              <PWAInstallButton lang={lang} />
            </div>
          </div>

          <div className="flex lg:col-span-5">
            <div className="flex w-full items-center justify-center overflow-hidden rounded-2xl border border-[#d3deef] bg-white p-4 dark:border-[#24365f] dark:bg-[#121f3a] sm:p-6">
              {logoError ? (
                <div className="flex min-h-[260px] w-full flex-col items-center justify-center gap-3 rounded-xl bg-[#f4f7fc] p-6 text-center dark:bg-[#0b1426]">
                  <ShieldCheck className="h-14 w-14 text-[#e5322d]" aria-hidden="true" />
                  <p className="font-display text-xl font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                    IHM SOLUTIONS
                  </p>
                </div>
              ) : (
                <img
                  src="/assets/ihm-logo.jpg"
                  alt={copy.logoAlt}
                  referrerPolicy="no-referrer"
                  onError={() => setLogoError(true)}
                  className="h-full max-h-[340px] w-full rounded-xl object-contain lg:max-h-[380px]"
                />
              )}
            </div>
          </div>
        </div>

        <div
          id="quick-request"
          className="mt-10 rounded-2xl border border-[#1a63d8]/30 bg-white p-5 shadow-xs dark:border-[#4a93ff]/30 dark:bg-[#121f3a] sm:p-6"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d3deef] pb-3 dark:border-[#24365f]">
            <div className="flex items-center gap-2">
              <Zap className="h-4 w-4 shrink-0 text-[#cf2420] dark:text-[#e5322d]" aria-hidden="true" />
              <h2 className="font-display text-base font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                {lang === 'ar'
                  ? 'اختصار للزبائن: سجّل طلبك الآن بدون تسجيل حساب'
                  : 'Raccourci client : envoyez votre demande sans inscription'}
              </h2>
            </div>
            <span className="text-xs font-semibold text-[#15803d] dark:text-[#4ade80]">
              {lang === 'ar' ? 'لا يتطلب تسجيل دخول' : 'Aucun compte requis'}
            </span>
          </div>

          {quickRef ? (
            <div className="mt-4 flex flex-wrap items-center justify-between gap-4 rounded-xl border border-[#15803d]/35 bg-[#15803d]/5 p-4 dark:border-[#4ade80]/35 dark:bg-[#0b1426]">
              <div className="flex items-start gap-2.5">
                <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803d] dark:text-[#4ade80]" aria-hidden="true" />
                <div>
                  <p className="text-sm font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                    {lang === 'ar'
                      ? `تم تسجيل طلبك بنجاح (${quickRef})`
                      : `Demande enregistrée (${quickRef})`}
                  </p>
                  <p className="mt-0.5 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                    {lang === 'ar'
                      ? `سيتواصل معك فريقنا أو الحرفي المختص على الرقم ${quickSnapshot?.phone ?? ''}.`
                      : `Notre équipe ou un artisan vous contactera au ${quickSnapshot?.phone ?? ''}.`}
                  </p>
                </div>
              </div>
              <div className="flex flex-wrap items-center gap-2">
                {quickSnapshot && (
                  <a
                    href={`https://wa.me/213774617389?text=${encodeURIComponent(
                      lang === 'ar'
                        ? `طلب سريع ${quickRef} — ${quickSnapshot.name} (${quickSnapshot.phone}) — ${quickSnapshot.commune}`
                        : `Demande express ${quickRef} — ${quickSnapshot.name} (${quickSnapshot.phone}) — ${quickSnapshot.commune}`
                    )}`}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#25D366] px-3.5 py-1.5 text-xs font-semibold text-[#0b1426]"
                  >
                    <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>WhatsApp</span>
                  </a>
                )}
                <button
                  type="button"
                  onClick={() => {
                    setQuickRef(null);
                    setQuickSnapshot(null);
                  }}
                  className="inline-flex min-h-[38px] items-center rounded-lg border border-[#d3deef] bg-white px-3.5 py-1.5 text-xs font-semibold text-[#0d1a33] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#eaf0fb]"
                >
                  {lang === 'ar' ? 'طلب سريع آخر' : 'Nouvelle demande'}
                </button>
              </div>
            </div>
          ) : (
            <form onSubmit={handleQuickSubmit} noValidate className="mt-4 space-y-3">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-5">
                <select
                  aria-label={lang === 'ar' ? 'الخدمة المطلوبة' : 'Service souhaité'}
                  value={quickService}
                  onChange={(e) => setQuickService(e.target.value as ServiceItem['id'])}
                  className="min-h-[44px] rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3 py-2 text-xs font-semibold text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                >
                  {SERVICES.map((svc) => (
                    <option key={svc.id} value={svc.id}>
                      {svc.num} · {svc.title[lang]}
                    </option>
                  ))}
                </select>

                <input
                  type="text"
                  required
                  value={quickName}
                  onChange={(e) => setQuickName(e.target.value)}
                  placeholder={lang === 'ar' ? 'اسمك الكامل' : 'Votre nom'}
                  aria-label={lang === 'ar' ? 'اسمك الكامل' : 'Votre nom'}
                  className="min-h-[44px] rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3 py-2 text-xs text-[#0d1a33] placeholder:text-[#4a5d80]/75 dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                />

                <input
                  type="tel"
                  dir="ltr"
                  required
                  value={quickPhone}
                  onChange={(e) => setQuickPhone(e.target.value)}
                  placeholder={lang === 'ar' ? 'رقم الهاتف (0774...)' : 'Téléphone (0774...)'}
                  aria-label={lang === 'ar' ? 'رقم الهاتف' : 'Téléphone'}
                  className="font-mono-tabular min-h-[44px] rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3 py-2 text-xs text-[#0d1a33] placeholder:text-[#4a5d80]/75 dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                />

                <select
                  aria-label={lang === 'ar' ? 'البلدية' : 'Commune'}
                  value={quickCommune}
                  onChange={(e) => setQuickCommune(e.target.value)}
                  className="min-h-[44px] rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3 py-2 text-xs font-medium text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                >
                  {ALGIERS_COMMUNES.map((item) => (
                    <option key={item.fr} value={item.fr}>
                      {item[lang]}
                    </option>
                  ))}
                </select>

                <button
                  type="submit"
                  disabled={quickSubmitting}
                  className="inline-flex min-h-[44px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#cf2420] px-4 py-2 text-xs font-semibold text-white transition-colors duration-150 hover:bg-[#b51d1a] disabled:opacity-60 dark:bg-[#e5322d]"
                >
                  <Send className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {quickSubmitting
                      ? lang === 'ar'
                        ? 'جاري الإرسال...'
                        : 'Envoi...'
                      : lang === 'ar'
                        ? 'إرسال فوري'
                        : 'Envoi express'}
                  </span>
                </button>
              </div>

              <input
                type="text"
                value={quickNote}
                onChange={(e) => setQuickNote(e.target.value)}
                placeholder={
                  lang === 'ar'
                    ? 'تفاصيل مختصرة (اختياري): مثال إصلاح تسرب مياه في المطبخ...'
                    : 'Précision rapide (optionnel) : ex. fuite sous évier...'
                }
                aria-label={lang === 'ar' ? 'تفاصيل مختصرة' : 'Précision rapide'}
                className="min-h-[40px] w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3 py-2 text-xs text-[#0d1a33] placeholder:text-[#4a5d80]/75 dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
              />

              {quickError && (
                <p role="alert" className="text-xs font-semibold text-[#cf2420] dark:text-[#ff8f8c]">
                  {quickError}
                </p>
              )}
            </form>
          )}
        </div>

        <div className="mt-8 grid grid-cols-1 divide-y divide-[#d3deef] rounded-xl border border-[#d3deef] bg-white dark:divide-[#24365f] dark:border-[#24365f] dark:bg-[#121f3a] sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-4 lg:divide-x rtl:lg:divide-x-reverse">
          {copy.highlights.map((item) => (
            <div key={item.value} className="px-5 py-4">
              <p className="font-display text-lg font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                {item.value}
              </p>
              <p className="mt-1 text-sm text-[#4a5d80] dark:text-[#9db0d0]">{item.label}</p>
            </div>
          ))}
        </div>
      </div>
    </section>
  );
}
