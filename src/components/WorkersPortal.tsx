import { FormEvent, useEffect, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  Briefcase,
  CheckCircle2,
  LogOut,
  MapPin,
  MessageCircle,
  MessageSquare,
  Phone,
  RefreshCw,
  ShieldCheck,
  Unlock,
  Wrench,
} from 'lucide-react';
import { ALGIERS_COMMUNES, Lang, ServiceItem, SERVICES } from '../data/content';
import { auth, googleBasicProvider } from '../lib/firebase';
import {
  claimLeadForWorker,
  fetchWorkerLeads,
  getWorkerProfile,
  registerWorkerProfile,
  type WorkerLeadRecord,
  type WorkerProfileRecord,
} from '../lib/firestoreStore';
import {
  formatAlgerianE164,
  formatAlgerianWhatsAppNumber,
} from '../utils/notifications';

interface WorkersPortalProps {
  lang: Lang;
  onClose: () => void;
}

type WorkerProfile = WorkerProfileRecord;
type WorkerLead = WorkerLeadRecord;

const COPY = {
  ar: {
    back: 'العودة إلى الموقع',
    badge: 'فضاء الحرفيين وأصحاب المهن',
    title: 'احصل على طلبات الزبائن مباشرة',
    subtitle:
      'سجّل حسابك المهني أو ادخل بحسابك للوصول إلى الطلبات المتاحة في ولاية الجزائر والحصول على رقم هاتف الزبون للتواصل الفوري.',
    registerTab: 'تسجيل حرفي جديد',
    loginTab: 'دخول الحرفي',
    fullNameLabel: 'الاسم الكامل أو اسم الورشة',
    fullNamePlaceholder: 'مثال: أمين بوعلام',
    phoneLabel: 'رقم الهاتف',
    phonePlaceholder: '0770 00 00 00',
    passwordLabel: 'كلمة المرور',
    passwordPlaceholder: '6 أحرف على الأقل',
    tradeLabel: 'الحرفة / التخصص الرئيسي',
    communeLabel: 'البلدية / منطقة النشاط',
    expLabel: 'سنوات الخبرة',
    bioLabel: 'نبذة قصيرة عن خبرتك (اختياري)',
    bioPlaceholder: 'مثال: مختص في إصلاح الأعطال الكهربائية وتركيب اللوحات منذ 8 سنوات...',
    registerSubmit: 'إنشاء حساب الحرفي والدخول',
    loginSubmit: 'دخول إلى الطلبات',
    submitting: 'جاري التحقق...',
    logout: 'تسجيل الخروج',
    refresh: 'تحديث الطلبات',
    filterMyTrade: 'طلبات تخصصي فقط',
    filterAll: 'جميع الطلبات',
    filterMine: 'طلباتي المحجوزة',
    emptyLeads: 'لا توجد طلبات متاحة في هذا الفلتر حاليًا. حدّث القائمة بعد قليل.',
    claimBtn: 'الحصول على رقم الزبون وقبول الطلب',
    claiming: 'جاري الفتح...',
    claimedByMeBadge: 'تم فتح الرقم — طلبك المحجوز',
    claimedByOtherBadge: 'تم حجزه من طرف حرفي آخر',
    maskedHint: 'رقم الزبون مخفي — اضغط الزر للحصول على الرقم والاتصال فورًا',
    availableTitle: 'طلبات تخصصك المتاحة',
    myLeadsTitle: 'الطلبات التي حصلت على أرقامها',
    totalLeadsTitle: 'إجمالي الطلبات المسجّلة',
    clientTypes: { individual: 'فرد / منزل', business: 'مؤسسة' },
    urgencies: { urgent: 'استعجالي', '24h': 'خلال 24 ساعة', scheduled: 'مجدول' },
    errors: {
      INVALID_NAME: 'يرجى إدخال اسم صحيح (حرفان على الأقل).',
      INVALID_PHONE: 'يرجى إدخال رقم هاتف جزائري صحيح.',
      INVALID_PASSWORD: 'كلمة المرور يجب أن تتكون من 6 أحرف على الأقل.',
      INVALID_TRADE: 'يرجى اختيار الحرفة أو التخصص.',
      PHONE_EXISTS: 'رقم الهاتف مسجّل مسبقًا، جرّب تسجيل الدخول.',
      INVALID_CREDENTIALS: 'رقم الهاتف أو كلمة المرور غير صحيحة.',
      WORKER_SUSPENDED: 'حسابك معلّق مؤقتًا. تواصل مع إدارة IHM SOLUTIONS.',
      ALREADY_CLAIMED: 'تم حجز هذا الطلب من طرف حرفي آخر قبل لحظات.',
      GENERIC: 'تعذر إتمام العملية حاليًا، يرجى المحاولة مجددًا.',
    },
  },
  fr: {
    back: 'Retour au site',
    badge: 'Espace Artisans & Prestataires',
    title: 'Recevez des demandes clients en direct',
    subtitle:
      'Inscrivez-vous ou connectez-vous pour consulter les demandes disponibles à Alger et débloquer le numéro du client.',
    registerTab: 'Inscription artisan',
    loginTab: 'Connexion artisan',
    fullNameLabel: 'Nom complet ou atelier',
    fullNamePlaceholder: 'Ex. Amine Boualem',
    phoneLabel: 'Téléphone',
    phonePlaceholder: '0770 00 00 00',
    passwordLabel: 'Mot de passe',
    passwordPlaceholder: '6 caractères minimum',
    tradeLabel: 'Métier / Spécialité',
    communeLabel: 'Commune / Zone',
    expLabel: "Années d'expérience",
    bioLabel: 'Présentation courte (optionnel)',
    bioPlaceholder: 'Ex. Électricien qualifié, dépannage et tableaux depuis 8 ans...',
    registerSubmit: 'Créer mon compte artisan',
    loginSubmit: 'Accéder aux demandes',
    submitting: 'Vérification...',
    logout: 'Déconnexion',
    refresh: 'Actualiser',
    filterMyTrade: 'Mon métier uniquement',
    filterAll: 'Toutes les demandes',
    filterMine: 'Mes demandes acceptées',
    emptyLeads: 'Aucune demande disponible pour ce filtre pour le moment.',
    claimBtn: 'Obtenir le numéro du client',
    claiming: 'Déblocage...',
    claimedByMeBadge: 'Numéro débloqué · Mission acceptée',
    claimedByOtherBadge: 'Déjà pris par un autre artisan',
    maskedHint: 'Numéro masqué — cliquez pour obtenir le numéro et contacter le client',
    availableTitle: 'Demandes de votre métier',
    myLeadsTitle: 'Vos numéros débloqués',
    totalLeadsTitle: 'Total demandes',
    clientTypes: { individual: 'Particulier', business: 'Entreprise' },
    urgencies: { urgent: 'Urgent', '24h': 'Sous 24h', scheduled: 'Planifié' },
    errors: {
      INVALID_NAME: 'Veuillez saisir un nom valide (2 caractères minimum).',
      INVALID_PHONE: 'Numéro de téléphone algérien invalide.',
      INVALID_PASSWORD: 'Le mot de passe doit contenir au moins 6 caractères.',
      INVALID_TRADE: 'Veuillez choisir votre spécialité.',
      PHONE_EXISTS: 'Ce numéro est déjà inscrit. Essayez de vous connecter.',
      INVALID_CREDENTIALS: 'Téléphone ou mot de passe incorrect.',
      WORKER_SUSPENDED: 'Votre compte est suspendu. Contactez IHM SOLUTIONS.',
      ALREADY_CLAIMED: 'Cette demande vient d’être acceptée par un autre artisan.',
      GENERIC: 'Erreur serveur, veuillez réessayer.',
    },
  },
} as const;

export function WorkersPortal({ lang, onClose }: WorkersPortalProps) {
  const copy = COPY[lang];

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [worker, setWorker] = useState<WorkerProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);
  const [leads, setLeads] = useState<WorkerLead[]>([]);
  const [loadingLeads, setLoadingLeads] = useState(false);
  const [leadFilter, setLeadFilter] = useState<'myTrade' | 'all' | 'mine'>('myTrade');
  const [claimingRef, setClaimingRef] = useState<string | null>(null);
  const [actionError, setActionError] = useState<string | null>(null);

  const [fullName, setFullName] = useState('');
  const [phone, setPhone] = useState('');
  const [tradeId, setTradeId] = useState<ServiceItem['id']>('plumbing');
  const [commune, setCommune] = useState(ALGIERS_COMMUNES[0].fr);
  const [yearsExperience, setYearsExperience] = useState(3);
  const [bio, setBio] = useState('');
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  async function loadLeadsForWorker(uid: string) {
    setLoadingLeads(true);
    setActionError(null);
    try {
      const items = await fetchWorkerLeads(uid);
      setLeads(items);
    } catch {
      setActionError(copy.errors.GENERIC);
    } finally {
      setLoadingLeads(false);
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      setAuthError(null);
      if (!user) {
        setWorker(null);
        setLeads([]);
        return;
      }
      if (!fullName && user.displayName) {
        setFullName(user.displayName);
      }
      setProfileLoading(true);
      try {
        const profile = await getWorkerProfile(user.uid);
        setWorker(profile);
        if (profile && profile.status === 'active') {
          await loadLeadsForWorker(profile.uid);
        } else {
          setLeads([]);
        }
      } catch {
        setAuthError(copy.errors.GENERIC);
      } finally {
        setProfileLoading(false);
      }
    });
    return () => unsubscribe();
  }, []);

  async function handleGoogleLogin() {
    setAuthLoading(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleBasicProvider);
    } catch {
      setAuthError(
        lang === 'ar'
          ? 'تعذر تسجيل الدخول عبر Google. تأكد من السماح بالنوافذ المنبثقة ثم حاول مجددًا.'
          : 'Connexion Google interrompue. Autorisez les pop-ups et réessayez.'
      );
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleLogout() {
    await signOut(auth);
    setWorker(null);
    setLeads([]);
  }

  async function handleProfileRegister(e: FormEvent) {
    e.preventDefault();
    if (!firebaseUser) return;
    setAuthError(null);
    setAuthLoading(true);
    try {
      const created = await registerWorkerProfile(firebaseUser.uid, firebaseUser.email ?? '', {
        fullName: fullName.trim(),
        phone: phone.trim(),
        tradeId,
        commune,
        yearsExperience,
        bio: bio.trim(),
      });
      setWorker(created);
      await loadLeadsForWorker(created.uid);
    } catch (err) {
      const key = err instanceof Error ? (err.message as keyof typeof copy.errors) : 'GENERIC';
      setAuthError(copy.errors[key] ?? copy.errors.GENERIC);
    } finally {
      setAuthLoading(false);
    }
  }

  async function handleClaimLead(ref: string) {
    if (!worker || worker.status !== 'active') return;
    setClaimingRef(ref);
    setActionError(null);
    try {
      const updatedLead = await claimLeadForWorker(ref, worker);
      setLeads((prev) => prev.map((item) => (item.ref === ref ? updatedLead : item)));
    } catch (err) {
      const key = err instanceof Error ? (err.message as keyof typeof copy.errors) : 'GENERIC';
      setActionError(copy.errors[key] ?? copy.errors.GENERIC);
      void loadLeadsForWorker(worker.uid);
    } finally {
      setClaimingRef(null);
    }
  }

  function getServiceTitle(serviceId: string): string {
    const match = SERVICES.find((s) => s.id === serviceId);
    return match ? match.title[lang] : serviceId;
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

  function buildWorkerWhatsAppToClient(lead: WorkerLead): string | null {
    const wa = formatAlgerianWhatsAppNumber(lead.phone);
    if (!wa) return null;
    const msg =
      lang === 'ar'
        ? `السلام عليكم ${lead.clientName || ''}، أنا الحرفي المختص (${worker?.fullName || ''}) عبر منصة IHM SOLUTIONS بخصوص طلبكم رقم ${lead.ref} (${getServiceTitle(lead.serviceId)}). متى يناسبكم التواصل؟`
        : `Bonjour ${lead.clientName || ''}, je suis l'artisan (${worker?.fullName || ''}) via IHM SOLUTIONS pour votre demande ${lead.ref} (${getServiceTitle(lead.serviceId)}). Quand êtes-vous disponible ?`;
    return `https://wa.me/${wa}?text=${encodeURIComponent(msg)}`;
  }

  function buildWorkerSmsToClient(lead: WorkerLead): string | null {
    const e164 = formatAlgerianE164(lead.phone);
    if (!e164) return null;
    const msg =
      lang === 'ar'
        ? `مرحبًا ${lead.clientName || ''}، معكم الحرفي ${worker?.fullName || ''} (IHM SOLUTIONS) بخصوص طلبكم ${lead.ref}.`
        : `Bonjour ${lead.clientName || ''}, artisan ${worker?.fullName || ''} (IHM SOLUTIONS) concernant votre demande ${lead.ref}.`;
    return `sms:${e164}?body=${encodeURIComponent(msg)}`;
  }

  const filteredLeads = leads.filter((lead) => {
    if (leadFilter === 'mine') return lead.claimedByMe;
    if (leadFilter === 'myTrade' && worker) return lead.serviceId === worker.tradeId;
    return true;
  });

  const matchingAvailableCount = leads.filter(
    (l) => worker && l.serviceId === worker.tradeId && !l.claimedByOther
  ).length;
  const myClaimedCount = leads.filter((l) => l.claimedByMe).length;

  return (
    <section
      aria-labelledby="t-workers"
      className="min-h-[78vh] border-b border-[#d3deef] bg-[#f4f7fc] py-12 dark:border-[#24365f] dark:bg-[#0b1426] sm:py-16"
    >
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d3deef] pb-6 dark:border-[#24365f]">
          <div>
            <button
              type="button"
              onClick={onClose}
              className="inline-flex min-h-[38px] items-center gap-2 text-sm font-semibold text-[#1a63d8] hover:underline dark:text-[#4a93ff]"
            >
              {lang === 'ar' ? (
                <ArrowRight className="h-4 w-4 shrink-0" aria-hidden="true" />
              ) : (
                <ArrowLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
              )}
              <span>{copy.back}</span>
            </button>
            <p className="mt-3 text-xs font-bold uppercase tracking-wider text-[#cf2420] dark:text-[#e5322d]">
              {copy.badge}
            </p>
            <h1
              id="t-workers"
              className="font-display mt-1 text-2xl font-bold text-[#0d1a33] dark:text-[#eaf0fb] sm:text-3xl"
            >
              {copy.title}
            </h1>
            <p className="mt-1.5 max-w-[66ch] text-sm text-[#4a5d80] dark:text-[#9db0d0]">
              {copy.subtitle}
            </p>
          </div>

          {firebaseUser && (
            <div className="flex flex-wrap items-center gap-2.5">
              {worker && worker.status === 'active' && (
                <button
                  type="button"
                  onClick={() => loadLeadsForWorker(worker.uid)}
                  disabled={loadingLeads}
                  className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg border border-[#d3deef] bg-white px-4 py-2 text-xs font-semibold text-[#0d1a33] transition-colors duration-150 hover:border-[#1a63d8] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#eaf0fb]"
                >
                  <RefreshCw
                    className={`h-3.5 w-3.5 ${loadingLeads ? 'animate-spin' : ''}`}
                    aria-hidden="true"
                  />
                  <span>{copy.refresh}</span>
                </button>
              )}
              <button
                type="button"
                onClick={handleLogout}
                className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg border border-[#d3deef] bg-white px-4 py-2 text-xs font-semibold text-[#cf2420] transition-colors duration-150 hover:border-[#cf2420] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#ff8f8c]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.logout}</span>
              </button>
            </div>
          )}
        </div>

        {!authReady || profileLoading ? (
          <div className="mt-10 rounded-2xl border border-[#d3deef] bg-white p-8 text-center text-sm text-[#4a5d80] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#9db0d0]">
            {copy.submitting}
          </div>
        ) : !firebaseUser ? (
          <div className="mt-10 grid grid-cols-1 gap-8 lg:grid-cols-12">
            <div className="rounded-2xl border border-[#d3deef] bg-white p-6 dark:border-[#24365f] dark:bg-[#121f3a] sm:p-8 lg:col-span-7">
              <h2 className="font-display text-xl font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                {lang === 'ar'
                  ? 'الدخول عبر حساب Google للحرفيين'
                  : 'Connexion artisan avec Google'}
              </h2>
              <p className="mt-2 max-w-[54ch] text-sm leading-relaxed text-[#4a5d80] dark:text-[#9db0d0]">
                {lang === 'ar'
                  ? 'سجّل الدخول بحسابك في Google للانضمام إلى شبكة حرفيي IHM SOLUTIONS أو الوصول إلى طلبات الزبائن المتاحة في ولاية الجزائر.'
                  : 'Connectez-vous avec Google pour créer votre profil artisan IHM SOLUTIONS ou accéder aux demandes clients disponibles à Alger.'}
              </p>

              {authError && (
                <div
                  role="alert"
                  className="mt-4 flex items-start gap-2 rounded-xl border border-[#cf2420]/40 bg-[#cf2420]/10 px-3.5 py-2.5 text-xs font-medium text-[#cf2420] dark:text-[#ff8f8c]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{authError}</span>
                </div>
              )}

              <div className="mt-6">
                <button
                  type="button"
                  onClick={handleGoogleLogin}
                  disabled={authLoading}
                  className="gsi-material-button"
                >
                  <div className="gsi-material-button-content-wrapper">
                    <div className="gsi-material-button-icon">
                      <svg
                        version="1.1"
                        xmlns="http://www.w3.org/2000/svg"
                        viewBox="0 0 48 48"
                        style={{ display: 'block' }}
                        aria-hidden="true"
                      >
                        <path
                          fill="#EA4335"
                          d="M24 9.5c3.54 0 6.71 1.22 9.21 3.6l6.85-6.85C35.9 2.38 30.47 0 24 0 14.62 0 6.51 5.38 2.56 13.22l7.98 6.19C12.43 13.72 17.74 9.5 24 9.5z"
                        />
                        <path
                          fill="#4285F4"
                          d="M46.98 24.55c0-1.57-.15-3.09-.38-4.55H24v9.02h12.94c-.58 2.96-2.26 5.48-4.78 7.18l7.73 6c4.51-4.18 7.09-10.36 7.09-17.65z"
                        />
                        <path
                          fill="#FBBC05"
                          d="M10.53 28.59c-.48-1.45-.76-2.99-.76-4.59s.27-3.14.76-4.59l-7.98-6.19C.92 16.46 0 20.12 0 24c0 3.88.92 7.54 2.56 10.78l7.97-6.19z"
                        />
                        <path
                          fill="#34A853"
                          d="M24 48c6.48 0 11.93-2.13 15.89-5.81l-7.73-6c-2.15 1.45-4.92 2.3-8.16 2.3-6.26 0-11.57-4.22-13.47-9.91l-7.98 6.19C6.51 42.62 14.62 48 24 48z"
                        />
                        <path fill="none" d="M0 0h48v48H0z" />
                      </svg>
                    </div>
                    <span className="gsi-material-button-contents">
                      {authLoading ? copy.submitting : 'Sign in with Google'}
                    </span>
                  </div>
                </button>
              </div>
            </div>

            <aside className="space-y-4 lg:col-span-5">
              <div className="rounded-2xl border border-[#d3deef] bg-white p-6 dark:border-[#24365f] dark:bg-[#121f3a]">
                <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1a63d8]/10 text-[#1a63d8] dark:bg-[#4a93ff]/15 dark:text-[#4a93ff]">
                  <Wrench className="h-5 w-5" aria-hidden="true" />
                </div>
                <h2 className="font-display mt-4 text-lg font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                  {lang === 'ar'
                    ? 'كيف يحصل الحرفي على أرقام الزبائن؟'
                    : 'Comment obtenir les numéros clients ?'}
                </h2>
                <ol className="mt-4 space-y-3 text-sm leading-relaxed text-[#4a5d80] dark:text-[#9db0d0]">
                  <li className="flex gap-2.5">
                    <span className="font-mono-tabular font-bold text-[#cf2420] dark:text-[#e5322d]">
                      01
                    </span>
                    <span>
                      {lang === 'ar'
                        ? 'سجّل اسمك ورقم هاتفك وتخصصك المهني في دقيقة واحدة.'
                        : 'Créez votre profil avec votre spécialité et votre numéro.'}
                    </span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="font-mono-tabular font-bold text-[#cf2420] dark:text-[#e5322d]">
                      02
                    </span>
                    <span>
                      {lang === 'ar'
                        ? 'تصفّح طلبات الزبائن الحقيقية حسب المهنة والبلدية.'
                        : 'Consultez les demandes clients vérifiées par métier et commune.'}
                    </span>
                  </li>
                  <li className="flex gap-2.5">
                    <span className="font-mono-tabular font-bold text-[#cf2420] dark:text-[#e5322d]">
                      03
                    </span>
                    <span>
                      {lang === 'ar'
                        ? 'اضغط «الحصول على رقم الزبون» ليظهر لك الهاتف فورًا وتتواصل معه عبر الاتصال أو واتساب أو SMS.'
                        : 'Cliquez sur « Obtenir le numéro » pour afficher le téléphone du client et l’appeler directement.'}
                    </span>
                  </li>
                </ol>
              </div>

              <div className="rounded-2xl border border-[#15803d]/30 bg-[#15803d]/5 p-5 dark:border-[#4ade80]/30 dark:bg-[#121f3a]">
                <div className="flex items-center gap-2 text-sm font-bold text-[#15803d] dark:text-[#4ade80]">
                  <ShieldCheck className="h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>
                    {lang === 'ar'
                      ? 'حماية خصوصية الزبائن والحرفيين'
                      : 'Protection des coordonnées'}
                  </span>
                </div>
                <p className="mt-2 text-xs leading-relaxed text-[#4a5d80] dark:text-[#9db0d0]">
                  {lang === 'ar'
                    ? 'أرقام الزبائن تبقى مخفية عن غير المسجلين، وتُفتح فقط للحرفي المسجّل الذي يتكفل بالطلب منعًا للإزعاج وتكرار الاتصالات.'
                    : 'Les numéros clients restent masqués aux visiteurs non inscrits et sont réservés au prestataire qui accepte la mission.'}
                </p>
              </div>
            </aside>
          </div>
        ) : !worker ? (
          <div className="mx-auto mt-10 max-w-2xl rounded-2xl border border-[#d3deef] bg-white p-6 dark:border-[#24365f] dark:bg-[#121f3a] sm:p-8">
            <h2 className="font-display text-xl font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
              {copy.registerTab}
            </h2>
            <p className="mt-1.5 text-sm text-[#4a5d80] dark:text-[#9db0d0]">
              {firebaseUser.email}
            </p>
            <form onSubmit={handleProfileRegister} className="mt-6 space-y-4">
              <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
                <div>
                  <label
                    htmlFor="wrk-name"
                    className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                  >
                    {copy.fullNameLabel}
                  </label>
                  <input
                    id="wrk-name"
                    type="text"
                    required
                    value={fullName}
                    onChange={(e) => setFullName(e.target.value)}
                    placeholder={copy.fullNamePlaceholder}
                    className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-2 text-sm text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                  />
                </div>
                <div>
                  <label
                    htmlFor="wrk-phone"
                    className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                  >
                    {copy.phoneLabel}
                  </label>
                  <input
                    id="wrk-phone"
                    type="tel"
                    dir="ltr"
                    required
                    value={phone}
                    onChange={(e) => setPhone(e.target.value)}
                    placeholder={copy.phonePlaceholder}
                    className="font-mono-tabular mt-1.5 min-h-[46px] w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-2 text-sm text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                  />
                </div>
              </div>

              <div className="grid grid-cols-1 gap-4 sm:grid-cols-3">
                <div>
                  <label
                    htmlFor="wrk-trade"
                    className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                  >
                    {copy.tradeLabel}
                  </label>
                  <select
                    id="wrk-trade"
                    value={tradeId}
                    onChange={(e) => setTradeId(e.target.value as ServiceItem['id'])}
                    className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-2 text-sm text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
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
                    htmlFor="wrk-commune"
                    className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                  >
                    {copy.communeLabel}
                  </label>
                  <select
                    id="wrk-commune"
                    value={commune}
                    onChange={(e) => setCommune(e.target.value)}
                    className="mt-1.5 min-h-[46px] w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-2 text-sm text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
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
                    htmlFor="wrk-exp"
                    className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                  >
                    {copy.expLabel}
                  </label>
                  <input
                    id="wrk-exp"
                    type="number"
                    min={0}
                    max={60}
                    value={yearsExperience}
                    onChange={(e) => setYearsExperience(Number(e.target.value) || 0)}
                    className="font-mono-tabular mt-1.5 min-h-[46px] w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-2 text-sm text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                  />
                </div>
              </div>

              <div>
                <label
                  htmlFor="wrk-bio"
                  className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                >
                  {copy.bioLabel}
                </label>
                <textarea
                  id="wrk-bio"
                  rows={2}
                  value={bio}
                  onChange={(e) => setBio(e.target.value)}
                  placeholder={copy.bioPlaceholder}
                  className="mt-1.5 w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-2.5 text-sm text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                />
              </div>

              {authError && (
                <div
                  role="alert"
                  className="flex items-start gap-2 rounded-xl border border-[#cf2420]/40 bg-[#cf2420]/10 px-3.5 py-2.5 text-xs font-medium text-[#cf2420] dark:text-[#ff8f8c]"
                >
                  <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                  <span>{authError}</span>
                </div>
              )}

              <button
                type="submit"
                disabled={authLoading}
                className="min-h-[48px] w-full rounded-xl bg-[#cf2420] px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#b51d1a] disabled:opacity-60 dark:bg-[#e5322d] dark:hover:bg-[#cc2924]"
              >
                {authLoading ? copy.submitting : copy.registerSubmit}
              </button>
            </form>
          </div>
        ) : worker.status === 'suspended' ? (
          <div className="mx-auto mt-10 max-w-lg rounded-2xl border border-[#cf2420]/40 bg-white p-6 text-center dark:border-[#ff8f8c]/40 dark:bg-[#121f3a]">
            <AlertCircle className="mx-auto h-8 w-8 text-[#cf2420] dark:text-[#ff8f8c]" aria-hidden="true" />
            <p className="mt-3 text-sm font-semibold text-[#cf2420] dark:text-[#ff8f8c]">
              {copy.errors.WORKER_SUSPENDED}
            </p>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            {worker && (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-3">
                <div className="rounded-2xl border border-[#d3deef] bg-white p-5 dark:border-[#24365f] dark:bg-[#121f3a]">
                  <p className="text-xs font-semibold text-[#4a5d80] dark:text-[#9db0d0]">
                    {lang === 'ar' ? 'الحرفي المسجّل' : 'Artisan connecté'}
                  </p>
                  <p className="font-display mt-2 text-lg font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                    {worker.fullName}
                  </p>
                  <p className="mt-1 text-xs font-semibold text-[#1a63d8] dark:text-[#4a93ff]">
                    {getServiceTitle(worker.tradeId)} · {worker.commune}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#d3deef] bg-white p-5 dark:border-[#24365f] dark:bg-[#121f3a]">
                  <p className="text-xs font-semibold text-[#4a5d80] dark:text-[#9db0d0]">
                    {copy.availableTitle}
                  </p>
                  <p className="font-mono-tabular mt-2 text-3xl font-bold text-[#cf2420] dark:text-[#e5322d]">
                    {matchingAvailableCount}
                  </p>
                  <p className="mt-1 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                    {copy.totalLeadsTitle}: {leads.length}
                  </p>
                </div>

                <div className="rounded-2xl border border-[#d3deef] bg-white p-5 dark:border-[#24365f] dark:bg-[#121f3a]">
                  <p className="text-xs font-semibold text-[#4a5d80] dark:text-[#9db0d0]">
                    {copy.myLeadsTitle}
                  </p>
                  <p className="font-mono-tabular mt-2 text-3xl font-bold text-[#15803d] dark:text-[#4ade80]">
                    {myClaimedCount}
                  </p>
                  <p className="mt-1 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                    {lang === 'ar'
                      ? 'جاهزة للاتصال المباشر بالزبون'
                      : 'Prêtes pour contact direct'}
                  </p>
                </div>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <div className="inline-flex flex-wrap rounded-xl border border-[#d3deef] bg-white p-1 dark:border-[#24365f] dark:bg-[#121f3a]">
                {(
                  [
                    { id: 'myTrade', label: copy.filterMyTrade },
                    { id: 'all', label: copy.filterAll },
                    { id: 'mine', label: `${copy.filterMine} (${myClaimedCount})` },
                  ] as const
                ).map((tab) => (
                  <button
                    key={tab.id}
                    type="button"
                    onClick={() => setLeadFilter(tab.id)}
                    className={`min-h-[38px] whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-semibold ${
                      leadFilter === tab.id
                        ? 'bg-[#1a63d8] text-white dark:bg-[#4a93ff] dark:text-[#0b1426]'
                        : 'text-[#4a5d80] dark:text-[#9db0d0]'
                    }`}
                  >
                    {tab.label}
                  </button>
                ))}
              </div>
            </div>

            {actionError && (
              <div
                role="alert"
                className="flex items-start gap-2 rounded-xl border border-[#cf2420]/40 bg-[#cf2420]/10 px-4 py-3 text-sm font-medium text-[#cf2420] dark:text-[#ff8f8c]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{actionError}</span>
              </div>
            )}

            {filteredLeads.length === 0 ? (
              <div className="rounded-2xl border border-[#d3deef] bg-white p-8 text-center text-sm text-[#4a5d80] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#9db0d0]">
                {copy.emptyLeads}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
                {filteredLeads.map((lead) => {
                  const waUrl = lead.phoneUnlocked ? buildWorkerWhatsAppToClient(lead) : null;
                  const smsUrl = lead.phoneUnlocked ? buildWorkerSmsToClient(lead) : null;
                  return (
                    <article
                      key={lead.ref}
                      className={`rounded-2xl border bg-white p-6 dark:bg-[#121f3a] ${
                        lead.claimedByMe
                          ? 'border-[#15803d]/50 dark:border-[#4ade80]/45'
                          : 'border-[#d3deef] dark:border-[#24365f]'
                      }`}
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#d3deef] pb-3 dark:border-[#24365f]">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs">
                            <span
                              dir="ltr"
                              className="font-mono-tabular font-bold text-[#1a63d8] dark:text-[#4a93ff]"
                            >
                              {lead.ref}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span className="font-semibold text-[#0d1a33] dark:text-[#eaf0fb]">
                              {getServiceTitle(lead.serviceId)}
                            </span>
                          </div>
                          <div className="mt-1.5 flex flex-wrap items-center gap-2 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                            <span className="inline-flex items-center gap-1">
                              <MapPin className="h-3.5 w-3.5" aria-hidden="true" />
                              {lead.commune}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{copy.clientTypes[lead.clientType]}</span>
                            <span aria-hidden="true">·</span>
                            <span
                              className={
                                lead.urgency === 'urgent'
                                  ? 'font-bold text-[#cf2420] dark:text-[#ff8f8c]'
                                  : ''
                              }
                            >
                              {copy.urgencies[lead.urgency]}
                            </span>
                          </div>
                        </div>

                        <span className="font-mono-tabular text-[11px] text-[#4a5d80] dark:text-[#9db0d0]">
                          {formatDate(lead.createdAt)}
                        </span>
                      </div>

                      <p className="mt-4 text-sm leading-relaxed text-[#0d1a33] dark:text-[#eaf0fb]">
                        {lead.details}
                      </p>

                      {lead.claimedByMe ? (
                        <div className="mt-5 rounded-xl border border-[#15803d]/35 bg-[#15803d]/5 p-4 dark:border-[#4ade80]/35 dark:bg-[#0b1426]">
                          <div className="flex items-center gap-2 text-xs font-bold text-[#15803d] dark:text-[#4ade80]">
                            <CheckCircle2 className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>{copy.claimedByMeBadge}</span>
                          </div>
                          <p className="mt-2 text-sm font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                            {lead.clientName} ·{' '}
                            <span dir="ltr" className="font-mono-tabular">
                              {lead.phone}
                            </span>
                          </p>
                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            <a
                              href={`tel:${lead.phone.replace(/\s+/g, '')}`}
                              dir="ltr"
                              className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#cf2420] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b51d1a] dark:bg-[#e5322d]"
                            >
                              <Phone className="h-3.5 w-3.5" aria-hidden="true" />
                              <span className="font-mono-tabular">{lead.phone}</span>
                            </a>
                            {waUrl && (
                              <a
                                href={waUrl}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg bg-[#25D366] px-4 py-2 text-xs font-semibold text-[#0b1426] hover:bg-[#1ebe5d]"
                              >
                                <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>WhatsApp</span>
                              </a>
                            )}
                            {smsUrl && (
                              <a
                                href={smsUrl}
                                className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#1a63d8]/45 bg-white px-3.5 py-2 text-xs font-semibold text-[#1a63d8] dark:border-[#4a93ff]/45 dark:bg-[#121f3a] dark:text-[#4a93ff]"
                              >
                                <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                                <span>SMS</span>
                              </a>
                            )}
                          </div>
                        </div>
                      ) : lead.claimedByOther ? (
                        <div className="mt-5 flex items-center gap-2 rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-4 py-3 text-xs font-semibold text-[#4a5d80] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#9db0d0]">
                          <Briefcase className="h-4 w-4 shrink-0" aria-hidden="true" />
                          <span>{copy.claimedByOtherBadge}</span>
                        </div>
                      ) : (
                        <div className="mt-5 space-y-3 rounded-xl border border-[#d3deef] bg-[#f4f7fc] p-4 dark:border-[#24365f] dark:bg-[#0b1426]">
                          <div className="flex flex-wrap items-center justify-between gap-2">
                            <span
                              dir="ltr"
                              className="font-mono-tabular text-sm font-bold text-[#0d1a33] dark:text-[#eaf0fb]"
                            >
                              {lead.phone}
                            </span>
                            <span className="text-[11px] text-[#4a5d80] dark:text-[#9db0d0]">
                              {copy.maskedHint}
                            </span>
                          </div>
                          <button
                            type="button"
                            onClick={() => handleClaimLead(lead.ref)}
                            disabled={claimingRef === lead.ref}
                            className="inline-flex min-h-[44px] w-full items-center justify-center gap-2 rounded-xl bg-[#1a63d8] px-4 py-2.5 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#1552b5] disabled:opacity-60 dark:bg-[#4a93ff] dark:text-[#0b1426]"
                          >
                            <Unlock className="h-4 w-4 shrink-0" aria-hidden="true" />
                            <span>
                              {claimingRef === lead.ref ? copy.claiming : copy.claimBtn}
                            </span>
                          </button>
                        </div>
                      )}
                    </article>
                  );
                })}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
