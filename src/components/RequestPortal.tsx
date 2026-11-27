import { FormEvent, useEffect, useState } from 'react';
import {
  AlertCircle,
  Bell,
  BellRing,
  Check,
  CheckCircle2,
  Copy,
  MessageCircle,
  MessageSquare,
  Search,
  Send,
  Star,
  X,
} from 'lucide-react';
import { ALGIERS_COMMUNES, COMPANY, Lang, ServiceItem, SERVICES, UI_COPY } from '../data/content';
import {
  createReview,
  createServiceRequest,
  lookupRequestStatus,
} from '../lib/firestoreStore';
import {
  getNotificationPermission,
  requestAppNotificationPermission,
  sendAppNotification,
  type AppNotificationPermission,
} from '../utils/notifications';
import { ReviewRecord } from './TestimonialsSection';

export type PortalTab = 'request' | 'track' | 'review';

interface RequestPortalProps {
  lang: Lang;
  activeTab: PortalTab;
  onChangeTab: (tab: PortalTab) => void;
  selectedService: ServiceItem['id'];
  onChangeService: (serviceId: ServiceItem['id']) => void;
  reviews: ReviewRecord[];
  reviewsLoading: boolean;
  onReviewAdded: (review: ReviewRecord) => void;
}

interface SubmittedOrder {
  ref: string;
  serviceId: string;
  commune: string;
  urgency: 'urgent' | '24h' | 'scheduled';
  status: 'received' | 'assigned' | 'completed';
  createdAt: string;
}

interface SubmittedSummary {
  fullName: string;
  phone: string;
  email: string;
  clientType: 'individual' | 'business';
  details: string;
}

export function RequestPortal({
  lang,
  activeTab,
  onChangeTab,
  selectedService,
  onChangeService,
  reviews,
  reviewsLoading,
  onReviewAdded,
}: RequestPortalProps) {
  const copy = UI_COPY[lang].portal;

  // Request form state
  const [clientType, setClientType] = useState<'individual' | 'business'>('individual');
  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [email, setEmail] = useState('');
  const [commune, setCommune] = useState(ALGIERS_COMMUNES[0].fr);
  const [urgency, setUrgency] = useState<'urgent' | '24h' | 'scheduled'>('24h');
  const [details, setDetails] = useState('');
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [formError, setFormError] = useState<string | null>(null);
  const [submittedOrder, setSubmittedOrder] = useState<SubmittedOrder | null>(null);
  const [submittedSummary, setSubmittedSummary] = useState<SubmittedSummary | null>(null);
  const [copiedRef, setCopiedRef] = useState(false);
  const [copiedConfirmation, setCopiedConfirmation] = useState(false);
  const [notifPermission, setNotifPermission] = useState<AppNotificationPermission>(() =>
    getNotificationPermission()
  );
  const [toastAlert, setToastAlert] = useState<{ title: string; body: string } | null>(null);

  // Track form state
  const [lookupRef, setLookupRef] = useState('');
  const [isSearching, setIsSearching] = useState(false);
  const [trackError, setTrackError] = useState<string | null>(null);
  const [trackedOrder, setTrackedOrder] = useState<SubmittedOrder | null>(null);

  // Review state
  const [reviewName, setReviewName] = useState('');
  const [reviewService, setReviewService] = useState<ServiceItem['id']>(selectedService);
  const [reviewRefCode, setReviewRefCode] = useState('');
  const [reviewRating, setReviewRating] = useState(5);
  const [reviewComment, setReviewComment] = useState('');
  const [reviewSubmitting, setReviewSubmitting] = useState(false);
  const [reviewError, setReviewError] = useState<string | null>(null);
  const [reviewSuccess, setReviewSuccess] = useState(false);

  useEffect(() => {
    setReviewService(selectedService);
  }, [selectedService]);

  useEffect(() => {
    if (!toastAlert) return;
    const timer = setTimeout(() => setToastAlert(null), 7000);
    return () => clearTimeout(timer);
  }, [toastAlert]);

  const watchedOrder = trackedOrder ?? submittedOrder;
  useEffect(() => {
    if (!watchedOrder || watchedOrder.status === 'completed') return;
    let cancelled = false;
    const interval = setInterval(async () => {
      try {
        const latest = await lookupRequestStatus(watchedOrder.ref);
        if (!latest || cancelled) return;
        if (latest.status === watchedOrder.status) return;

        setTrackedOrder((prev) => (prev && prev.ref === latest.ref ? latest : prev));
        setSubmittedOrder((prev) => (prev && prev.ref === latest.ref ? latest : prev));

        const statusText = copy.track.statusLabels[latest.status];
        const title =
          lang === 'ar'
            ? `تحديث حالة الطلب ${latest.ref}`
            : `Mise à jour dossier ${latest.ref}`;
        const body =
          lang === 'ar'
            ? `أصبحت حالة طلبك الآن: ${statusText}`
            : `Nouveau statut : ${statusText}`;

        setToastAlert({ title, body });
        void sendAppNotification({
          title: `IHM SOLUTIONS · ${title}`,
          body,
          tag: `ihm-status-${latest.ref}-${latest.status}`,
        });
      } catch {
        // Ignore transient polling errors
      }
    }, 15000);

    return () => {
      cancelled = true;
      clearInterval(interval);
    };
  }, [watchedOrder?.ref, watchedOrder?.status, lang, copy.track.statusLabels]);

  function getServiceTitle(id: string): string {
    const match = SERVICES.find((s) => s.id === id);
    return match ? match.title[lang] : id;
  }

  function formatDate(iso: string): string {
    try {
      return new Intl.DateTimeFormat(lang === 'ar' ? 'ar-DZ' : 'fr-DZ', {
        dateStyle: 'medium',
        timeStyle: 'short',
      }).format(new Date(iso));
    } catch {
      return iso.slice(0, 16).replace('T', ' ');
    }
  }

  function buildWhatsAppUrl(params: {
    ref?: string;
    serviceId: string;
    communeValue: string;
    urgencyValue: 'urgent' | '24h' | 'scheduled';
    summary: SubmittedSummary;
  }): string {
    const svcTitle = getServiceTitle(params.serviceId);
    const clientLabel = copy.form[params.summary.clientType];
    const urgencyLabel = copy.form.urgencies[params.urgencyValue];
    const lines =
      lang === 'ar'
        ? [
            'طلب خدمة جديد — IHM SOLUTIONS',
            params.ref ? `المرجع: ${params.ref}` : '',
            `الخدمة: ${svcTitle}`,
            `الاسم: ${params.summary.fullName} (${clientLabel})`,
            `الهاتف: ${params.summary.phone}`,
            `البلدية: ${params.communeValue}`,
            `الاستعجال: ${urgencyLabel}`,
            params.summary.email ? `البريد: ${params.summary.email}` : '',
            `التفاصيل: ${params.summary.details}`,
          ]
        : [
            'Nouvelle demande — IHM SOLUTIONS',
            params.ref ? `Référence : ${params.ref}` : '',
            `Service : ${svcTitle}`,
            `Client : ${params.summary.fullName} (${clientLabel})`,
            `Téléphone : ${params.summary.phone}`,
            `Commune : ${params.communeValue}`,
            `Délai : ${urgencyLabel}`,
            params.summary.email ? `E-mail : ${params.summary.email}` : '',
            `Détails : ${params.summary.details}`,
          ];

    const message = lines.filter(Boolean).join('\n');
    return `https://wa.me/213774617389?text=${encodeURIComponent(message)}`;
  }

  function buildSmsUrl(params: {
    ref?: string;
    serviceId: string;
    communeValue: string;
    urgencyValue: 'urgent' | '24h' | 'scheduled';
    summary?: Partial<SubmittedSummary>;
  }): string {
    const svcTitle = getServiceTitle(params.serviceId);
    const urgencyLabel = copy.form.urgencies[params.urgencyValue];
    const hasDetails = Boolean(params.summary?.fullName || params.summary?.details);
    const lines =
      lang === 'ar'
        ? hasDetails
          ? [
              'طلب خدمة — IHM SOLUTIONS',
              params.ref ? `المرجع: ${params.ref}` : '',
              `الخدمة: ${svcTitle}`,
              params.summary?.fullName ? `الاسم: ${params.summary.fullName}` : '',
              params.summary?.phone ? `الهاتف: ${params.summary.phone}` : '',
              `البلدية: ${params.communeValue}`,
              `الأولوية: ${urgencyLabel}`,
              params.summary?.details ? `التفاصيل: ${params.summary.details}` : '',
            ]
          : [
              `مرحبًا خدمة العملاء IHM SOLUTIONS، أرغب في الاستفسار عن خدمة: ${svcTitle} (${params.communeValue}).`,
            ]
        : hasDetails
          ? [
              'Demande — IHM SOLUTIONS',
              params.ref ? `Réf : ${params.ref}` : '',
              `Service : ${svcTitle}`,
              params.summary?.fullName ? `Client : ${params.summary.fullName}` : '',
              params.summary?.phone ? `Tél : ${params.summary.phone}` : '',
              `Commune : ${params.communeValue}`,
              `Délai : ${urgencyLabel}`,
              params.summary?.details ? `Détails : ${params.summary.details}` : '',
            ]
          : [
              `Bonjour service client IHM SOLUTIONS, je souhaite des informations sur : ${svcTitle} (${params.communeValue}).`,
            ];
    return `${COMPANY.smsHref}?body=${encodeURIComponent(lines.filter(Boolean).join('\n'))}`;
  }

  function validateRequestFields(): boolean {
    if (fullName.trim().length < 2) {
      setFormError(copy.form.errors.INVALID_NAME);
      return false;
    }
    const digits = phone.replace(/[\s\-().+]/g, '');
    if (digits.length < 9 || digits.length > 15 || !/^\d+$/.test(digits)) {
      setFormError(copy.form.errors.INVALID_PHONE);
      return false;
    }
    if (email.trim() && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email.trim())) {
      setFormError(copy.form.errors.INVALID_EMAIL);
      return false;
    }
    if (details.trim().length < 6) {
      setFormError(copy.form.errors.INVALID_DETAILS);
      return false;
    }
    return true;
  }

  async function handleRequestSubmit(e: FormEvent) {
    e.preventDefault();
    setFormError(null);

    if (!validateRequestFields()) {
      return;
    }

    const capturedSummary: SubmittedSummary = {
      fullName: fullName.trim(),
      phone: phone.trim(),
      email: email.trim(),
      clientType,
      details: details.trim(),
    };

    setIsSubmitting(true);
    try {
      const createdOrder = await createServiceRequest({
        clientType: capturedSummary.clientType,
        fullName: capturedSummary.fullName,
        phone: capturedSummary.phone,
        email: capturedSummary.email,
        serviceId: selectedService,
        commune,
        urgency,
        details: capturedSummary.details,
      });
      setSubmittedSummary(capturedSummary);
      setSubmittedOrder(createdOrder);
      setLookupRef(createdOrder.ref);
      setFullName('');
      setPhone('');
      setEmail('');
      setDetails('');

      const svcTitle = getServiceTitle(createdOrder.serviceId);
      const confirmTitle =
        lang === 'ar'
          ? `تم تأكيد استلام طلبك (${createdOrder.ref})`
          : `Demande confirmée (${createdOrder.ref})`;
      const confirmBody =
        lang === 'ar'
          ? `مرحبًا ${capturedSummary.fullName}، تم تسجيل طلب ${svcTitle}. سيتصل بك فريقنا قريبًا على ${capturedSummary.phone}.`
          : `Bonjour ${capturedSummary.fullName}, votre demande (${svcTitle}) est enregistrée. Notre équipe vous contactera au ${capturedSummary.phone}.`;

      setToastAlert({ title: confirmTitle, body: confirmBody });
      void sendAppNotification({
        title: `IHM SOLUTIONS · ${confirmTitle}`,
        body: confirmBody,
        tag: `ihm-confirm-${createdOrder.ref}`,
      });
    } catch (err) {
      const msg = err instanceof Error ? (err.message as keyof typeof copy.form.errors) : 'GENERIC';
      setFormError(copy.form.errors[msg] ?? copy.form.errors.GENERIC);
    } finally {
      setIsSubmitting(false);
    }
  }

  async function handleTrackSubmit(e: FormEvent) {
    e.preventDefault();
    setTrackError(null);
    setTrackedOrder(null);
    const cleanRef = lookupRef.trim().toUpperCase();
    if (!cleanRef) {
      setTrackError(copy.track.notFound);
      return;
    }

    setIsSearching(true);
    try {
      const found = await lookupRequestStatus(cleanRef);
      if (!found) {
        setTrackError(copy.track.notFound);
        return;
      }
      setTrackedOrder(found);
    } catch {
      setTrackError(copy.track.notFound);
    } finally {
      setIsSearching(false);
    }
  }

  async function handleReviewSubmit(e: FormEvent) {
    e.preventDefault();
    setReviewError(null);
    setReviewSuccess(false);

    if (reviewName.trim().length < 2) {
      setReviewError(copy.review.errors.INVALID_NAME);
      return;
    }
    if (reviewComment.trim().length < 4) {
      setReviewError(copy.review.errors.INVALID_COMMENT);
      return;
    }

    setReviewSubmitting(true);
    try {
      const created = await createReview({
        clientName: reviewName.trim(),
        serviceId: reviewService,
        rating: reviewRating,
        comment: reviewComment.trim(),
        referenceCode: reviewRefCode.trim(),
      });
      onReviewAdded(created);
      setReviewName('');
      setReviewRefCode('');
      setReviewComment('');
      setReviewRating(5);
      setReviewSuccess(true);
    } catch (err) {
      const msg = err instanceof Error ? (err.message as keyof typeof copy.review.errors) : 'GENERIC';
      setReviewError(copy.review.errors[msg] ?? copy.review.errors.GENERIC);
    } finally {
      setReviewSubmitting(false);
    }
  }

  async function copyRefCode(ref: string) {
    try {
      await navigator.clipboard.writeText(ref);
      setCopiedRef(true);
      setTimeout(() => setCopiedRef(false), 1800);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }

  function buildConfirmationReceiptText(order: SubmittedOrder, summary: SubmittedSummary | null): string {
    const svcTitle = getServiceTitle(order.serviceId);
    const urgencyLabel = copy.form.urgencies[order.urgency];
    const statusLabel = copy.track.statusLabels[order.status];
    if (lang === 'ar') {
      return [
        `رسالة تأكيد طلب خدمة — IHM SOLUTIONS`,
        summary?.fullName ? `مرحبًا ${summary.fullName}، تم تسجيل طلبك بنجاح.` : `تم تسجيل طلبك بنجاح.`,
        `رقم المرجع: ${order.ref}`,
        `الخدمة: ${svcTitle}`,
        `البلدية: ${order.commune}`,
        `الأولوية: ${urgencyLabel}`,
        `الحالة: ${statusLabel}`,
        summary?.phone ? `هاتف التواصل: ${summary.phone}` : '',
        `للاستفسار أو التأكيد السريع: 0774 61 73 89`,
      ]
        .filter(Boolean)
        .join('\n');
    }
    return [
      `Confirmation de demande — IHM SOLUTIONS`,
      summary?.fullName
        ? `Bonjour ${summary.fullName}, votre demande a bien été enregistrée.`
        : `Votre demande a bien été enregistrée.`,
      `Référence : ${order.ref}`,
      `Service : ${svcTitle}`,
      `Commune : ${order.commune}`,
      `Délai : ${urgencyLabel}`,
      `Statut : ${statusLabel}`,
      summary?.phone ? `Téléphone : ${summary.phone}` : '',
      `Assistance directe : 0774 61 73 89`,
    ]
      .filter(Boolean)
      .join('\n');
  }

  async function copyConfirmationMessage(order: SubmittedOrder, summary: SubmittedSummary | null) {
    try {
      await navigator.clipboard.writeText(buildConfirmationReceiptText(order, summary));
      setCopiedConfirmation(true);
      setTimeout(() => setCopiedConfirmation(false), 2000);
    } catch {
      // Fallback ignored if clipboard blocked
    }
  }

  async function handleEnableNotifications() {
    const perm = await requestAppNotificationPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      const title =
        lang === 'ar'
          ? 'تم تفعيل إشعارات الطلبات'
          : 'Notifications activées';
      const body =
        lang === 'ar'
          ? 'ستصلك إشعارات فورية عند تأكيد طلبك أو تحديث حالته.'
          : 'Vous recevrez des alertes en direct dès que votre dossier évolue.';
      setToastAlert({ title, body });
      void sendAppNotification({
        title: `IHM SOLUTIONS · ${title}`,
        body,
        tag: 'ihm-notif-enabled',
      });
    }
  }

  return (
    <section
      id="request"
      aria-labelledby="t-portal"
      className="border-b border-[#d3deef] bg-[#f4f7fc] py-16 dark:border-[#24365f] dark:bg-[#0b1426] sm:py-20"
    >
      {toastAlert && (
        <div
          role="status"
          aria-live="polite"
          className="fixed top-20 left-1/2 z-50 w-[calc(100%-2rem)] max-w-md -translate-x-1/2 rounded-2xl border border-[#15803d]/40 bg-white p-4 shadow-2xl dark:border-[#4ade80]/40 dark:bg-[#121f3a]"
        >
          <div className="flex items-start gap-3">
            <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-[#15803d] dark:text-[#4ade80]" aria-hidden="true" />
            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                {toastAlert.title}
              </p>
              <p className="mt-1 text-xs leading-relaxed text-[#4a5d80] dark:text-[#9db0d0]">
                {toastAlert.body}
              </p>
            </div>
            <button
              type="button"
              onClick={() => setToastAlert(null)}
              aria-label={lang === 'ar' ? 'إغلاق الإشعار' : 'Fermer'}
              className="rounded-lg p-1 text-[#4a5d80] hover:text-[#0d1a33] dark:text-[#9db0d0] dark:hover:text-[#eaf0fb]"
            >
              <X className="h-4 w-4" aria-hidden="true" />
            </button>
          </div>
        </div>
      )}
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-sm font-semibold text-[#1a63d8] dark:text-[#4a93ff]">
              {copy.eyebrow}
            </p>
            <h2
              id="t-portal"
              className="font-display mt-2 text-3xl font-bold tracking-tight text-[#0d1a33] dark:text-[#eaf0fb] sm:text-4xl"
            >
              {copy.title}
            </h2>
            <p className="mt-3 max-w-[62ch] text-base text-[#4a5d80] dark:text-[#9db0d0]">
              {copy.sub}
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-3">
            {notifPermission !== 'unsupported' && (
              <button
                type="button"
                onClick={handleEnableNotifications}
                disabled={notifPermission === 'granted'}
                className={`inline-flex min-h-[42px] shrink-0 items-center gap-2 whitespace-nowrap rounded-xl border px-3.5 py-2 text-xs font-semibold transition-colors duration-150 ${
                  notifPermission === 'granted'
                    ? 'border-[#15803d]/40 bg-[#15803d]/10 text-[#15803d] dark:border-[#4ade80]/40 dark:text-[#4ade80]'
                    : 'border-[#d3deef] bg-white text-[#0d1a33] hover:border-[#1a63d8] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#eaf0fb] dark:hover:border-[#4a93ff]'
                }`}
              >
                {notifPermission === 'granted' ? (
                  <BellRing className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>
                  {notifPermission === 'granted'
                    ? lang === 'ar'
                      ? 'الإشعارات مفعّلة'
                      : 'Alertes actives'
                    : notifPermission === 'denied'
                      ? lang === 'ar'
                        ? 'الإشعارات محظورة بالمتصفح'
                        : 'Alertes bloquées'
                      : lang === 'ar'
                        ? 'تفعيل إشعارات حالة الطلب'
                        : 'Activer les notifications'}
                </span>
              </button>
            )}

            <div
              role="tablist"
              aria-label={copy.eyebrow}
              className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#d3deef] bg-white p-1.5 dark:border-[#24365f] dark:bg-[#121f3a]"
            >
              {(['request', 'track', 'review'] as PortalTab[]).map((tab) => {
                const active = activeTab === tab;
                return (
                  <button
                    key={tab}
                    type="button"
                    role="tab"
                    aria-selected={active}
                    onClick={() => onChangeTab(tab)}
                    className={`min-h-[40px] shrink-0 whitespace-nowrap rounded-lg px-4 py-2 text-xs font-semibold transition-colors duration-150 ${
                      active
                        ? 'bg-[#cf2420] text-white dark:bg-[#e5322d]'
                        : 'text-[#4a5d80] hover:text-[#0d1a33] dark:text-[#9db0d0] dark:hover:text-[#eaf0fb]'
                    }`}
                  >
                    {copy.tabs[tab]}
                  </button>
                );
              })}
            </div>
          </div>
        </div>

        <div className="mt-10 rounded-2xl border border-[#d3deef] bg-white p-6 dark:border-[#24365f] dark:bg-[#121f3a] sm:p-8">
          {activeTab === 'request' && (
            <>
              {submittedOrder ? (
                <div className="mx-auto max-w-xl py-4">
                  <div className="flex items-center gap-3 text-[#15803d] dark:text-[#4ade80]">
                    <CheckCircle2 className="h-6 w-6 shrink-0" aria-hidden="true" />
                    <h3 className="font-display text-2xl font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                      {copy.form.successTitle}
                    </h3>
                  </div>

                  <p className="mt-3 text-base text-[#4a5d80] dark:text-[#9db0d0]">
                    {copy.form.successDesc}
                  </p>

                  <div className="mt-6 flex flex-wrap items-center justify-between gap-4 border-y border-[#d3deef] py-5 dark:border-[#24365f]">
                    <div>
                      <p className="text-xs font-medium text-[#4a5d80] dark:text-[#9db0d0]">
                        {copy.form.refLabel}
                      </p>
                      <p
                        dir="ltr"
                        className="font-mono-tabular mt-1 text-2xl font-bold text-[#1a63d8] dark:text-[#4a93ff]"
                      >
                        {submittedOrder.ref}
                      </p>
                    </div>

                    <button
                      type="button"
                      onClick={() => copyRefCode(submittedOrder.ref)}
                      className="inline-flex min-h-[40px] shrink-0 items-center gap-2 whitespace-nowrap rounded-lg border border-[#d3deef] px-4 py-2 text-sm font-semibold text-[#0d1a33] transition-colors duration-150 hover:border-[#1a63d8] dark:border-[#24365f] dark:text-[#eaf0fb] dark:hover:border-[#4a93ff]"
                    >
                      {copiedRef ? (
                        <Check className="h-4 w-4 text-[#15803d] dark:text-[#4ade80]" aria-hidden="true" />
                      ) : (
                        <Copy className="h-4 w-4" aria-hidden="true" />
                      )}
                      <span>
                        {copiedRef
                          ? UI_COPY[lang].contact.copied
                          : UI_COPY[lang].contact.copy}
                      </span>
                    </button>
                  </div>

                  <div className="mt-5 rounded-xl border border-[#15803d]/30 bg-[#15803d]/5 p-4 dark:border-[#4ade80]/30 dark:bg-[#0b1426]">
                    <div className="flex flex-wrap items-center justify-between gap-2 border-b border-[#d3deef] pb-3 dark:border-[#24365f]">
                      <p className="text-sm font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                        {lang === 'ar'
                          ? 'رسالة تأكيد رسمية للزبون'
                          : 'Message de confirmation client'}
                      </p>
                      <button
                        type="button"
                        onClick={() => copyConfirmationMessage(submittedOrder, submittedSummary)}
                        className="inline-flex min-h-[34px] items-center gap-1.5 rounded-lg border border-[#d3deef] bg-white px-3 py-1 text-xs font-semibold text-[#0d1a33] hover:border-[#1a63d8] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#eaf0fb]"
                      >
                        {copiedConfirmation ? (
                          <Check className="h-3.5 w-3.5 text-[#15803d] dark:text-[#4ade80]" aria-hidden="true" />
                        ) : (
                          <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                        )}
                        <span>
                          {copiedConfirmation
                            ? lang === 'ar'
                              ? 'تم نسخ الرسالة'
                              : 'Message copié'
                            : lang === 'ar'
                              ? 'نسخ رسالة التأكيد'
                              : 'Copier la confirmation'}
                        </span>
                      </button>
                    </div>
                    <p className="mt-3 text-sm leading-relaxed text-[#0d1a33] dark:text-[#eaf0fb]">
                      {lang === 'ar'
                        ? `مرحبًا ${submittedSummary?.fullName || 'عميلنا الكريم'}، نؤكد لكم استلام طلبكم لخدمة «${getServiceTitle(submittedOrder.serviceId)}» في ${submittedOrder.commune} (${copy.form.urgencies[submittedOrder.urgency]}). سيتصل بكم منسقنا قريبًا على الرقم ${submittedSummary?.phone || ''} لتأكيد الموعد.`
                        : `Bonjour ${submittedSummary?.fullName || 'cher client'}, nous confirmons la réception de votre demande « ${getServiceTitle(submittedOrder.serviceId)} » à ${submittedOrder.commune} (${copy.form.urgencies[submittedOrder.urgency]}). Notre coordinateur vous appellera au ${submittedSummary?.phone || ''} pour confirmer l'intervention.`}
                    </p>
                    <dl className="mt-3 grid grid-cols-2 gap-2 border-t border-[#d3deef] pt-3 text-xs dark:border-[#24365f]">
                      <div>
                        <dt className="text-[#4a5d80] dark:text-[#9db0d0]">
                          {lang === 'ar' ? 'الحالة' : 'Statut'}
                        </dt>
                        <dd className="font-semibold text-[#15803d] dark:text-[#4ade80]">
                          {copy.track.statusLabels[submittedOrder.status]}
                        </dd>
                      </div>
                      <div>
                        <dt className="text-[#4a5d80] dark:text-[#9db0d0]">{copy.track.fields.created}</dt>
                        <dd className="font-mono-tabular font-semibold text-[#0d1a33] dark:text-[#eaf0fb]">
                          {formatDate(submittedOrder.createdAt)}
                        </dd>
                      </div>
                    </dl>
                  </div>

                  <div className="mt-6 flex flex-wrap items-center gap-3">
                    <a
                      href={buildWhatsAppUrl({
                        ref: submittedOrder.ref,
                        serviceId: submittedOrder.serviceId,
                        communeValue: submittedOrder.commune,
                        urgencyValue: submittedOrder.urgency,
                        summary: submittedSummary ?? {
                          fullName: '-',
                          phone: '-',
                          email: '',
                          clientType: 'individual',
                          details: '-',
                        },
                      })}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#25D366] px-5 py-2.5 text-sm font-semibold text-[#0b1426] transition-colors duration-150 hover:bg-[#1ebe5d]"
                    >
                      <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {lang === 'ar'
                          ? 'إرسال التفاصيل الآن عبر واتساب (0774 61 73 89)'
                          : 'Envoyer les détails sur WhatsApp (0774 61 73 89)'}
                      </span>
                    </a>
                    <a
                      href={buildSmsUrl({
                        ref: submittedOrder.ref,
                        serviceId: submittedOrder.serviceId,
                        communeValue: submittedOrder.commune,
                        urgencyValue: submittedOrder.urgency,
                        summary: submittedSummary ?? undefined,
                      })}
                      className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#1a63d8]/45 bg-[#1a63d8]/10 px-4 py-2.5 text-sm font-semibold text-[#1a63d8] transition-colors duration-150 hover:bg-[#1a63d8]/15 dark:border-[#4a93ff]/45 dark:text-[#4a93ff]"
                    >
                      <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>
                        {lang === 'ar' ? 'رسالة SMS لخدمة العملاء' : 'SMS service client'}
                      </span>
                    </a>
                    {notifPermission === 'default' && (
                      <button
                        type="button"
                        onClick={handleEnableNotifications}
                        className="inline-flex min-h-[44px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#1a63d8] px-4 py-2.5 text-sm font-semibold text-[#1a63d8] transition-colors duration-150 hover:bg-[#1a63d8]/10 dark:border-[#4a93ff] dark:text-[#4a93ff]"
                      >
                        <Bell className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {lang === 'ar' ? 'تفعيل إشعارات المتابعة' : 'Activer les alertes'}
                        </span>
                      </button>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSubmittedOrder(null);
                        setSubmittedSummary(null);
                      }}
                      className="min-h-[44px] shrink-0 whitespace-nowrap rounded-xl bg-[#1a63d8] px-5 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1552b5] dark:bg-[#4a93ff] dark:text-[#0b1426]"
                    >
                      {copy.form.newRequest}
                    </button>
                    <button
                      type="button"
                      onClick={() => {
                        setTrackedOrder(submittedOrder);
                        onChangeTab('track');
                      }}
                      className="min-h-[44px] shrink-0 whitespace-nowrap rounded-xl border border-[#d3deef] px-5 py-2.5 text-sm font-semibold text-[#0d1a33] transition-colors duration-150 hover:border-[#1a63d8] dark:border-[#24365f] dark:text-[#eaf0fb] dark:hover:border-[#4a93ff]"
                    >
                      {copy.tabs.track}
                    </button>
                  </div>
                </div>
              ) : (
                <form onSubmit={handleRequestSubmit} noValidate className="space-y-6">
                  <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-[#15803d]/30 bg-[#15803d]/5 px-4 py-3 text-xs font-semibold text-[#15803d] dark:border-[#4ade80]/30 dark:bg-[#0b1426] dark:text-[#4ade80]">
                    <span>
                      {lang === 'ar'
                        ? 'بدون تسجيل أو إنشاء حساب — أرسل طلبك فورًا وسيتواصل معك المختص'
                        : 'Sans compte ni inscription — envoyez votre demande immédiatement'}
                    </span>
                    <span className="font-mono-tabular">0774 61 73 89</span>
                  </div>
                  <div className="grid grid-cols-1 gap-6 md:grid-cols-2">
                    <div>
                      <span className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]">
                        {copy.form.clientTypeLabel}
                      </span>
                      <div className="mt-2 grid grid-cols-2 gap-2 rounded-xl border border-[#d3deef] bg-[#f4f7fc] p-1 dark:border-[#24365f] dark:bg-[#0b1426]">
                        {(['individual', 'business'] as const).map((type) => (
                          <button
                            key={type}
                            type="button"
                            onClick={() => setClientType(type)}
                            className={`min-h-[40px] rounded-lg px-3 py-2 text-sm font-semibold transition-colors duration-150 ${
                              clientType === type
                                ? 'bg-white text-[#0d1a33] shadow-xs dark:bg-[#24365f] dark:text-[#eaf0fb]'
                                : 'text-[#4a5d80] hover:text-[#0d1a33] dark:text-[#9db0d0] dark:hover:text-[#eaf0fb]'
                            }`}
                          >
                            {copy.form[type]}
                          </button>
                        ))}
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="req-service"
                        className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                      >
                        {copy.form.serviceLabel}
                      </label>
                      <select
                        id="req-service"
                        value={selectedService}
                        onChange={(e) => onChangeService(e.target.value as ServiceItem['id'])}
                        className="mt-2 min-h-[48px] w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-2.5 text-sm font-medium text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                      >
                        {SERVICES.map((svc) => (
                          <option key={svc.id} value={svc.id}>
                            {svc.num} · {svc.title[lang]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="req-name"
                        className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                      >
                        {copy.form.nameLabel}
                      </label>
                      <input
                        id="req-name"
                        type="text"
                        required
                        value={fullName}
                        onChange={(e) => setFullName(e.target.value)}
                        placeholder={copy.form.namePlaceholder}
                        className="mt-2 min-h-[48px] w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-2.5 text-sm text-[#0d1a33] placeholder:text-[#4a5d80]/70 dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb] dark:placeholder:text-[#9db0d0]/60"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="req-phone"
                        className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                      >
                        {copy.form.phoneLabel}
                      </label>
                      <input
                        id="req-phone"
                        type="tel"
                        dir="ltr"
                        required
                        value={phone}
                        onChange={(e) => setPhone(e.target.value)}
                        placeholder={copy.form.phonePlaceholder}
                        className="font-mono-tabular mt-2 min-h-[48px] w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-2.5 text-sm text-[#0d1a33] placeholder:text-[#4a5d80]/70 dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb] dark:placeholder:text-[#9db0d0]/60"
                      />
                    </div>

                    <div>
                      <label
                        htmlFor="req-commune"
                        className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                      >
                        {copy.form.communeLabel}
                      </label>
                      <select
                        id="req-commune"
                        value={commune}
                        onChange={(e) => setCommune(e.target.value)}
                        className="mt-2 min-h-[48px] w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-2.5 text-sm font-medium text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                      >
                        {ALGIERS_COMMUNES.map((item) => (
                          <option key={item.fr} value={item.fr}>
                            {item[lang]}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div>
                      <label
                        htmlFor="req-email"
                        className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                      >
                        {copy.form.emailLabel}
                      </label>
                      <input
                        id="req-email"
                        type="email"
                        dir="ltr"
                        value={email}
                        onChange={(e) => setEmail(e.target.value)}
                        placeholder={copy.form.emailPlaceholder}
                        className="mt-2 min-h-[48px] w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-2.5 text-sm text-[#0d1a33] placeholder:text-[#4a5d80]/70 dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb] dark:placeholder:text-[#9db0d0]/60"
                      />
                    </div>
                  </div>

                  <div>
                    <span className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]">
                      {copy.form.urgencyLabel}
                    </span>
                    <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-3">
                      {(['urgent', '24h', 'scheduled'] as const).map((level) => (
                        <button
                          key={level}
                          type="button"
                          onClick={() => setUrgency(level)}
                          className={`min-h-[44px] rounded-xl border px-4 py-2 text-sm font-semibold transition-colors duration-150 ${
                            urgency === level
                              ? 'border-[#1a63d8] bg-[#1a63d8]/10 text-[#1a63d8] dark:border-[#4a93ff] dark:bg-[#4a93ff]/15 dark:text-[#4a93ff]'
                              : 'border-[#d3deef] bg-[#f4f7fc] text-[#4a5d80] hover:text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#9db0d0] dark:hover:text-[#eaf0fb]'
                          }`}
                        >
                          {copy.form.urgencies[level]}
                        </button>
                      ))}
                    </div>
                  </div>

                  <div>
                    <label
                      htmlFor="req-details"
                      className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                    >
                      {copy.form.detailsLabel}
                    </label>
                    <textarea
                      id="req-details"
                      rows={4}
                      required
                      value={details}
                      onChange={(e) => setDetails(e.target.value)}
                      placeholder={copy.form.detailsPlaceholder}
                      className="mt-2 w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-3 text-sm text-[#0d1a33] placeholder:text-[#4a5d80]/70 dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb] dark:placeholder:text-[#9db0d0]/60"
                    />
                  </div>

                  {formError && (
                    <div
                      role="alert"
                      className="flex items-start gap-2.5 rounded-xl border border-[#cf2420]/40 bg-[#cf2420]/10 px-4 py-3 text-sm font-medium text-[#cf2420] dark:border-[#e5322d]/40 dark:text-[#ff8f8c]"
                    >
                      <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                      <span>{formError}</span>
                    </div>
                  )}

                  <div className="flex flex-wrap items-center justify-between gap-4 border-t border-[#d3deef] pt-5 dark:border-[#24365f]">
                    <p className="text-sm text-[#4a5d80] dark:text-[#9db0d0]">
                      {lang === 'ar'
                        ? 'أو اتصل مباشرة على 0774 61 73 89'
                        : 'Ou appelez directement le 0774 61 73 89'}
                    </p>
                    <div className="flex flex-wrap items-center gap-3">
                      <a
                        href={buildWhatsAppUrl({
                          serviceId: selectedService,
                          communeValue: commune,
                          urgencyValue: urgency,
                          summary: {
                            fullName: fullName.trim(),
                            phone: phone.trim(),
                            email: email.trim(),
                            clientType,
                            details: details.trim(),
                          },
                        })}
                        target="_blank"
                        rel="noopener noreferrer"
                        onClick={(e) => {
                          setFormError(null);
                          if (!validateRequestFields()) {
                            e.preventDefault();
                          }
                        }}
                        className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#25D366] bg-[#25D366]/10 px-5 py-3 text-sm font-semibold text-[#128C7E] transition-colors duration-150 hover:bg-[#25D366]/20 dark:text-[#4ade80]"
                      >
                        <MessageCircle className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {lang === 'ar' ? 'إرسال مباشر عبر واتساب' : 'Envoyer par WhatsApp'}
                        </span>
                      </a>
                      <a
                        href={buildSmsUrl({
                          serviceId: selectedService,
                          communeValue: commune,
                          urgencyValue: urgency,
                          summary: {
                            fullName: fullName.trim(),
                            phone: phone.trim(),
                            email: email.trim(),
                            clientType,
                            details: details.trim(),
                          },
                        })}
                        className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#1a63d8]/40 bg-[#1a63d8]/10 px-4 py-3 text-sm font-semibold text-[#1a63d8] transition-colors duration-150 hover:bg-[#1a63d8]/15 dark:border-[#4a93ff]/40 dark:text-[#4a93ff]"
                      >
                        <MessageSquare className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>
                          {lang === 'ar' ? 'خدمة العملاء SMS' : 'SMS service client'}
                        </span>
                      </a>
                      <button
                        type="submit"
                        disabled={isSubmitting}
                        className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#cf2420] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#b51d1a] disabled:opacity-60 dark:bg-[#e5322d] dark:hover:bg-[#cc2924]"
                      >
                        <Send className="h-4 w-4 shrink-0" aria-hidden="true" />
                        <span>{isSubmitting ? copy.form.submitting : copy.form.submit}</span>
                      </button>
                    </div>
                  </div>
                </form>
              )}
            </>
          )}

          {activeTab === 'track' && (
            <div className="max-w-2xl">
              <form onSubmit={handleTrackSubmit} className="flex flex-col gap-3 sm:flex-row sm:items-end">
                <div className="flex-1">
                  <label
                    htmlFor="track-ref"
                    className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                  >
                    {copy.track.label}
                  </label>
                  <input
                    id="track-ref"
                    type="text"
                    dir="ltr"
                    value={lookupRef}
                    onChange={(e) => setLookupRef(e.target.value)}
                    placeholder={copy.track.placeholder}
                    className="font-mono-tabular mt-2 min-h-[48px] w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-2.5 text-sm uppercase text-[#0d1a33] placeholder:normal-case placeholder:text-[#4a5d80]/70 dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb] dark:placeholder:text-[#9db0d0]/60"
                  />
                </div>
                <button
                  type="submit"
                  disabled={isSearching}
                  className="inline-flex min-h-[48px] shrink-0 items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#1a63d8] px-6 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1552b5] disabled:opacity-60 dark:bg-[#4a93ff] dark:text-[#0b1426]"
                >
                  <Search className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{isSearching ? copy.track.searching : copy.track.submit}</span>
                </button>
              </form>

              {trackError && (
                <div
                  role="alert"
                  className="mt-5 flex items-start gap-2.5 rounded-xl border border-[#cf2420]/40 bg-[#cf2420]/10 px-4 py-3 text-sm font-medium text-[#cf2420] dark:border-[#e5322d]/40 dark:text-[#ff8f8c]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{trackError}</span>
                </div>
              )}

              {trackedOrder && (
                <div className="mt-6 border-t border-[#d3deef] pt-6 dark:border-[#24365f]">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <span
                      dir="ltr"
                      className="font-mono-tabular text-lg font-bold text-[#0d1a33] dark:text-[#eaf0fb]"
                    >
                      {trackedOrder.ref}
                    </span>
                    <span className="text-sm font-semibold text-[#1a63d8] dark:text-[#4a93ff]">
                      {copy.track.statusLabels[trackedOrder.status]}
                    </span>
                  </div>

                  <dl className="mt-4 grid grid-cols-1 gap-4 border-t border-[#d3deef] pt-4 dark:border-[#24365f] sm:grid-cols-2">
                    <div>
                      <dt className="text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                        {copy.track.fields.service}
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]">
                        {getServiceTitle(trackedOrder.serviceId)}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                        {copy.track.fields.commune}
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]">
                        {trackedOrder.commune}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                        {copy.track.fields.urgency}
                      </dt>
                      <dd className="mt-1 text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]">
                        {copy.form.urgencies[trackedOrder.urgency]}
                      </dd>
                    </div>
                    <div>
                      <dt className="text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                        {copy.track.fields.created}
                      </dt>
                      <dd className="font-mono-tabular mt-1 text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]">
                        {formatDate(trackedOrder.createdAt)}
                      </dd>
                    </div>
                  </dl>

                  <div className="mt-5 flex flex-wrap items-center gap-3 border-t border-[#d3deef] pt-4 dark:border-[#24365f]">
                    <a
                      href={buildSmsUrl({
                        ref: trackedOrder.ref,
                        serviceId: trackedOrder.serviceId,
                        communeValue: trackedOrder.commune,
                        urgencyValue: trackedOrder.urgency,
                      })}
                      className="inline-flex min-h-[40px] items-center gap-2 rounded-lg border border-[#1a63d8]/40 bg-[#1a63d8]/10 px-4 py-2 text-xs font-semibold text-[#1a63d8] transition-colors duration-150 hover:bg-[#1a63d8]/15 dark:border-[#4a93ff]/40 dark:text-[#4a93ff]"
                    >
                      <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                      <span>
                        {lang === 'ar'
                          ? `مراسلة خدمة العملاء بخصوص ${trackedOrder.ref} (SMS)`
                          : `Contacter le service client par SMS (${trackedOrder.ref})`}
                      </span>
                    </a>
                  </div>
                </div>
              )}
            </div>
          )}

          {activeTab === 'review' && (
            <div className="grid grid-cols-1 gap-10 lg:grid-cols-12">
              <form onSubmit={handleReviewSubmit} noValidate className="space-y-5 lg:col-span-6">
                <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                  <div>
                    <label
                      htmlFor="rev-name"
                      className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                    >
                      {copy.review.nameLabel}
                    </label>
                    <input
                      id="rev-name"
                      type="text"
                      required
                      value={reviewName}
                      onChange={(e) => setReviewName(e.target.value)}
                      placeholder={copy.review.namePlaceholder}
                      className="mt-2 min-h-[46px] w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-2 text-sm text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                    />
                  </div>

                  <div>
                    <label
                      htmlFor="rev-ref"
                      className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                    >
                      {copy.review.refLabel}
                    </label>
                    <input
                      id="rev-ref"
                      type="text"
                      dir="ltr"
                      value={reviewRefCode}
                      onChange={(e) => setReviewRefCode(e.target.value)}
                      placeholder={copy.review.refPlaceholder}
                      className="font-mono-tabular mt-2 min-h-[46px] w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-2 text-sm text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="rev-service"
                    className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                  >
                    {copy.review.serviceLabel}
                  </label>
                  <select
                    id="rev-service"
                    value={reviewService}
                    onChange={(e) => setReviewService(e.target.value as ServiceItem['id'])}
                    className="mt-2 min-h-[46px] w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-2 text-sm text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                  >
                    {SERVICES.map((svc) => (
                      <option key={svc.id} value={svc.id}>
                        {svc.num} · {svc.title[lang]}
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <span className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]">
                    {copy.review.ratingLabel}
                  </span>
                  <div className="mt-2 flex items-center gap-2">
                    {[1, 2, 3, 4, 5].map((score) => (
                      <button
                        key={score}
                        type="button"
                        aria-label={`${score} / 5`}
                        onClick={() => setReviewRating(score)}
                        className="flex h-10 w-10 items-center justify-center rounded-lg border border-[#d3deef] bg-[#f4f7fc] transition-colors duration-150 hover:border-[#1a63d8] dark:border-[#24365f] dark:bg-[#0b1426] dark:hover:border-[#4a93ff]"
                      >
                        <Star
                          className={`h-5 w-5 ${
                            score <= reviewRating
                              ? 'fill-[#cf2420] text-[#cf2420] dark:fill-[#e5322d] dark:text-[#e5322d]'
                              : 'text-[#4a5d80] dark:text-[#9db0d0]'
                          }`}
                          aria-hidden="true"
                        />
                      </button>
                    ))}
                    <span className="font-mono-tabular ms-2 text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]">
                      {reviewRating} / 5
                    </span>
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="rev-comment"
                    className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                  >
                    {copy.review.commentLabel}
                  </label>
                  <textarea
                    id="rev-comment"
                    rows={3}
                    required
                    value={reviewComment}
                    onChange={(e) => setReviewComment(e.target.value)}
                    placeholder={copy.review.commentPlaceholder}
                    className="mt-2 w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-3 text-sm text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                  />
                </div>

                {reviewError && (
                  <div
                    role="alert"
                    className="flex items-start gap-2 rounded-xl border border-[#cf2420]/40 bg-[#cf2420]/10 px-4 py-3 text-sm font-medium text-[#cf2420] dark:text-[#ff8f8c]"
                  >
                    <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{reviewError}</span>
                  </div>
                )}

                {reviewSuccess && (
                  <div
                    role="status"
                    className="flex items-start gap-2 rounded-xl border border-[#15803d]/40 bg-[#15803d]/10 px-4 py-3 text-sm font-medium text-[#15803d] dark:text-[#4ade80]"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                    <span>{copy.review.success}</span>
                  </div>
                )}

                <button
                  type="submit"
                  disabled={reviewSubmitting}
                  className="inline-flex min-h-[46px] items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#1a63d8] px-6 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1552b5] disabled:opacity-60 dark:bg-[#4a93ff] dark:text-[#0b1426]"
                >
                  <span>{reviewSubmitting ? copy.review.submitting : copy.review.submit}</span>
                </button>
              </form>

              <div className="border-t border-[#d3deef] pt-6 dark:border-[#24365f] lg:col-span-6 lg:border-s lg:border-t-0 lg:ps-8 lg:pt-0 rtl:lg:border-e rtl:lg:border-s-0 rtl:lg:pe-8 rtl:lg:ps-0">
                <h3 className="font-display text-lg font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                  {copy.review.recentTitle}
                </h3>

                {reviewsLoading ? (
                  <div className="mt-4 space-y-3">
                    <div className="h-20 animate-pulse rounded-xl bg-[#f4f7fc] dark:bg-[#0b1426]" />
                    <div className="h-20 animate-pulse rounded-xl bg-[#f4f7fc] dark:bg-[#0b1426]" />
                  </div>
                ) : reviews.length === 0 ? (
                  <p className="mt-4 text-sm leading-relaxed text-[#4a5d80] dark:text-[#9db0d0]">
                    {copy.review.emptyReviews}
                  </p>
                ) : (
                  <ul className="mt-4 divide-y divide-[#d3deef] dark:divide-[#24365f]">
                    {reviews.map((rev) => (
                      <li key={rev.id} className="py-4 first:pt-0 last:pb-0">
                        <div className="flex flex-wrap items-center justify-between gap-2">
                          <div className="flex items-center gap-2 text-sm">
                            <span className="font-semibold text-[#0d1a33] dark:text-[#eaf0fb]">
                              {rev.clientName}
                            </span>
                            <span aria-hidden="true" className="text-[#4a5d80] dark:text-[#9db0d0]">
                              ·
                            </span>
                            <span className="text-[#4a5d80] dark:text-[#9db0d0]">
                              {getServiceTitle(rev.serviceId)}
                            </span>
                          </div>
                          <span className="font-mono-tabular text-xs font-semibold text-[#cf2420] dark:text-[#e5322d]">
                            {rev.rating} / 5
                          </span>
                        </div>
                        <p className="mt-2 text-sm leading-relaxed text-[#4a5d80] dark:text-[#9db0d0]">
                          {rev.comment}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          )}
        </div>
      </div>
    </section>
  );
}
