import { useEffect, useRef, useState } from 'react';
import { onAuthStateChanged, signInWithPopup, signOut, type User } from 'firebase/auth';
import {
  AlertCircle,
  ArrowLeft,
  ArrowRight,
  BarChart3,
  Bell,
  BellRing,
  Check,
  Copy,
  Globe,
  HardDrive,
  Lock,
  LogOut,
  Mail,
  MessageCircle,
  MessageSquare,
  Phone,
  RefreshCw,
  ShieldCheck,
  ShieldOff,
  Smartphone,
  Trash2,
  Users,
  Wrench,
  X,
} from 'lucide-react';
import { Lang, SERVICES } from '../data/content';
import { ADMIN_EMAIL, auth, googleBasicProvider } from '../lib/firebase';
import {
  adminDeleteRequest,
  adminDeleteWorker,
  adminUpdateRequestStatus,
  adminUpdateWorkerStatus,
  fetchAdminDashboardData,
  type AdminAnalyticsPayload,
  type ReviewRecordItem,
  type ServiceRequestRecord,
  type WorkerProfileRecord,
} from '../lib/firestoreStore';
import { WorkspaceHub, type WorkspaceDraftEmail } from './WorkspaceHub';
import {
  formatAlgerianE164,
  formatAlgerianWhatsAppNumber,
  getNotificationPermission,
  requestAppNotificationPermission,
  sendAppNotification,
  type AppNotificationPermission,
} from '../utils/notifications';

interface AdminConsoleProps {
  lang: Lang;
  onClose: () => void;
}

type AdminRequestRecord = ServiceRequestRecord;
type AdminWorkerRecord = WorkerProfileRecord & { claimedCount: number };
type AdminReviewRecord = ReviewRecordItem;
type AdminAnalyticsData = AdminAnalyticsPayload;

const ADMIN_COPY = {
  ar: {
    back: 'العودة إلى الموقع',
    title: 'لوحة إدارة الطلبات والخدمات',
    subtitle: 'استعراض طلبات العملاء الواردة وتحديث حالة كل تدخّل وتقييمات الجودة.',
    setupTitle: 'إعداد كلمة مرور الإدارة (للمرة الأولى)',
    setupDesc:
      'اختر كلمة مرور لحماية لوحة الطلبات. لن يتمكن أي زائر آخر من الاطلاع على بيانات العملاء.',
    loginTitle: 'تسجيل دخول الإدارة',
    loginDesc: 'أدخل كلمة مرور الإدارة لعرض الطلبات الواردة وإدارتها.',
    passwordLabel: 'كلمة المرور',
    passwordPlaceholder: '6 أحرف على الأقل',
    setupBtn: 'حفظ كلمة المرور والدخول',
    loginBtn: 'دخول',
    logoutBtn: 'تسجيل الخروج',
    refreshBtn: 'تحديث',
    allFilter: 'الكل',
    received: 'واردة جديدة',
    assigned: 'تم التعيين',
    completed: 'مكتملة',
    emptyRequests: 'لا توجد طلبات مسجّلة في هذه الفئة حاليًا.',
    requestsTab: 'الطلبات الواردة',
    analyticsTab: 'الإحصائيات والزوار',
    workersTab: 'الحرفيون المسجّلون',
    workspaceTab: 'Google Drive & Gmail',
    reviewsTab: 'تقييمات العملاء',
    emptyReviews: 'لا توجد تقييمات مسجّلة حتى الآن.',
    clientTypes: { individual: 'فرد', business: 'مؤسسة' },
    urgencies: { urgent: 'استعجالي', '24h': '24 ساعة', scheduled: 'مجدول' },
    deleteAction: 'حذف',
    errors: {
      INVALID_PASSWORD: 'كلمة المرور يجب أن تتكون من 6 أحرف على الأقل.',
      INVALID_CREDENTIALS: 'كلمة المرور غير صحيحة.',
      GENERIC: 'حدث خطأ أثناء الاتصال بالخادم.',
    },
  },
  fr: {
    back: 'Retour au site',
    title: 'Console de gestion des demandes',
    subtitle:
      'Consultez les demandes clients reçues, mettez à jour leur statut et suivez les évaluations.',
    setupTitle: 'Configuration initiale du mot de passe',
    setupDesc:
      'Choisissez un mot de passe administrateur pour protéger les coordonnées et dossiers de vos clients.',
    loginTitle: 'Connexion administration',
    loginDesc: 'Saisissez votre mot de passe administrateur pour accéder aux demandes reçues.',
    passwordLabel: 'Mot de passe',
    passwordPlaceholder: '6 caractères minimum',
    setupBtn: 'Enregistrer et ouvrir',
    loginBtn: 'Se connecter',
    logoutBtn: 'Déconnexion',
    refreshBtn: 'Actualiser',
    allFilter: 'Toutes',
    received: 'Reçues',
    assigned: 'Assignées',
    completed: 'Terminées',
    emptyRequests: 'Aucune demande enregistrée dans cette catégorie pour le moment.',
    requestsTab: 'Demandes reçues',
    analyticsTab: 'Statistiques & Visiteurs',
    workersTab: 'Artisans inscrits',
    workspaceTab: 'Google Drive & Gmail',
    reviewsTab: 'Évaluations',
    emptyReviews: 'Aucune évaluation enregistrée pour le moment.',
    clientTypes: { individual: 'Particulier', business: 'Entreprise' },
    urgencies: { urgent: 'Urgent', '24h': 'Sous 24h', scheduled: 'Planifié' },
    deleteAction: 'Supprimer',
    errors: {
      INVALID_PASSWORD: 'Le mot de passe doit contenir au moins 6 caractères.',
      INVALID_CREDENTIALS: 'Mot de passe incorrect.',
      GENERIC: 'Erreur de communication avec le serveur.',
    },
  },
} as const;

export function AdminConsole({ lang, onClose }: AdminConsoleProps) {
  const copy = ADMIN_COPY[lang];

  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [authLoading, setAuthLoading] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  const [requests, setRequests] = useState<AdminRequestRecord[]>([]);
  const [reviews, setReviews] = useState<AdminReviewRecord[]>([]);
  const [workers, setWorkers] = useState<AdminWorkerRecord[]>([]);
  const [analytics, setAnalytics] = useState<AdminAnalyticsData | null>(null);
  const [dataLoading, setDataLoading] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'received' | 'assigned' | 'completed'>(
    'all'
  );
  const [activeView, setActiveView] = useState<
    'requests' | 'analytics' | 'workers' | 'workspace' | 'reviews'
  >('requests');
  const [draftEmail, setDraftEmail] = useState<WorkspaceDraftEmail | null>(null);
  const [notifPermission, setNotifPermission] = useState<AppNotificationPermission>(() =>
    getNotificationPermission()
  );
  const [justUpdatedRef, setJustUpdatedRef] = useState<string | null>(null);
  const [copiedMsgRef, setCopiedMsgRef] = useState<string | null>(null);
  const knownRefsRef = useRef<Set<string> | null>(null);

  const isAuthorizedAdmin = Boolean(
    firebaseUser &&
      firebaseUser.emailVerified &&
      firebaseUser.email?.toLowerCase() === ADMIN_EMAIL
  );

  async function loadAdminData() {
    setDataLoading(true);
    try {
      const payload = await fetchAdminDashboardData();
      const nextRequests = payload.requests;
      if (knownRefsRef.current) {
        const newItems = nextRequests.filter((item) => !knownRefsRef.current!.has(item.ref));
        for (const item of newItems) {
          void sendAppNotification({
            title:
              lang === 'ar'
                ? `طلب جديد وارد (${item.ref})`
                : `Nouvelle demande (${item.ref})`,
            body: `${item.fullName} · ${getServiceName(item.serviceId)} · ${item.commune}`,
            tag: `ihm-admin-${item.ref}`,
          });
        }
      }
      knownRefsRef.current = new Set(nextRequests.map((item) => item.ref));
      setRequests(nextRequests);
      setReviews(payload.reviews);
      setWorkers(payload.workers);
      setAnalytics(payload.analytics);
    } catch {
      setAuthError(copy.errors.GENERIC);
    } finally {
      setDataLoading(false);
    }
  }

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      setAuthError(null);
      if (
        user &&
        user.emailVerified &&
        user.email?.toLowerCase() === ADMIN_EMAIL
      ) {
        void loadAdminData();
      } else {
        knownRefsRef.current = null;
        setRequests([]);
        setReviews([]);
        setWorkers([]);
        setAnalytics(null);
      }
    });
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (!isAuthorizedAdmin || notifPermission !== 'granted') return;
    const interval = setInterval(() => {
      void loadAdminData();
    }, 20000);
    return () => clearInterval(interval);
  }, [isAuthorizedAdmin, notifPermission]);

  async function handleEnableAdminNotifications() {
    const perm = await requestAppNotificationPermission();
    setNotifPermission(perm);
    if (perm === 'granted') {
      void sendAppNotification({
        title:
          lang === 'ar'
            ? 'إشعارات لوحة الإدارة مفعّلة'
            : 'Alertes administration activées',
        body:
          lang === 'ar'
            ? 'سيتم تنبيهك فور وصول أي طلب خدمة جديد.'
            : 'Vous serez alerté dès réception d’une nouvelle demande.',
        tag: 'ihm-admin-enabled',
      });
    }
  }

  async function handleAdminGoogleSignIn() {
    setAuthError(null);
    setAuthLoading(true);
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

  async function handleAdminSignOut() {
    knownRefsRef.current = null;
    await signOut(auth);
  }

  async function handleStatusChange(
    ref: string,
    nextStatus: 'received' | 'assigned' | 'completed'
  ) {
    if (!isAuthorizedAdmin) return;
    await adminUpdateRequestStatus(ref, nextStatus);
    setRequests((prev) =>
      prev.map((item) =>
        item.ref === ref
          ? {
              ...item,
              status: nextStatus,
              ...(nextStatus === 'received'
                ? {
                    claimedByWorkerUid: undefined,
                    claimedByWorkerName: undefined,
                    claimedByWorkerPhone: undefined,
                    claimedAt: undefined,
                  }
                : {}),
            }
          : item
      )
    );
    setJustUpdatedRef(ref);
  }

  async function handleDeleteRequest(ref: string) {
    if (!isAuthorizedAdmin) return;
    await adminDeleteRequest(ref);
    setRequests((prev) => prev.filter((item) => item.ref !== ref));
  }

  async function handleToggleWorkerStatus(uid: string, currentStatus: 'active' | 'suspended') {
    if (!isAuthorizedAdmin) return;
    const nextStatus = currentStatus === 'active' ? 'suspended' : 'active';
    await adminUpdateWorkerStatus(uid, nextStatus);
    setWorkers((prev) =>
      prev.map((w) => (w.uid === uid ? { ...w, status: nextStatus } : w))
    );
  }

  async function handleDeleteWorker(uid: string) {
    if (!isAuthorizedAdmin) return;
    await adminDeleteWorker(uid);
    setWorkers((prev) => prev.filter((w) => w.uid !== uid));
  }

  function getServiceName(serviceId: string): string {
    const match = SERVICES.find((s) => s.id === serviceId);
    return match ? match.title[lang] : serviceId;
  }

  function buildCustomerStatusMessage(req: AdminRequestRecord): string {
    const serviceName = getServiceName(req.serviceId);
    if (lang === 'ar') {
      if (req.status === 'assigned') {
        return [
          `السلام عليكم ${req.fullName}، معكم شركة *IHM SOLUTIONS* ✅`,
          `نخبركم أنه *تم تعيين الفريق المختص* لطلبكم:`,
          `• رقم المرجع: ${req.ref}`,
          `• الخدمة: ${serviceName}`,
          `• المنطقة: ${req.commune}`,
          `سيتواصل معكم التقني قريبًا لتأكيد ساعة الوصول.`,
          `للاستفسار: 0774 61 73 89`,
        ].join('\n');
      }
      if (req.status === 'completed') {
        return [
          `السلام عليكم ${req.fullName}، نشكركم على ثقتكم بـ *IHM SOLUTIONS* 🌟`,
          `نؤكد لكم أنه *تم إتمام طلبكم بنجاح*:`,
          `• رقم المرجع: ${req.ref}`,
          `• الخدمة: ${serviceName}`,
          `يسعدنا تقييمكم لخدمتنا في أي وقت. للاستفسار: 0774 61 73 89`,
        ].join('\n');
      }
      return [
        `السلام عليكم ${req.fullName}، معكم شركة *IHM SOLUTIONS* 👋`,
        `نؤكد لكم *استلام طلبكم* وهو قيد المعالجة والبرمجة:`,
        `• رقم المرجع: ${req.ref}`,
        `• الخدمة: ${serviceName}`,
        `• المنطقة: ${req.commune}`,
        `سنتواصل معكم قريبًا لتحديد موعد التدخّل.`,
        `للاستفسار: 0774 61 73 89`,
      ].join('\n');
    }

    if (req.status === 'assigned') {
      return [
        `Bonjour ${req.fullName}, *IHM SOLUTIONS* ✅`,
        `Notre équipe a été *affectée à votre dossier* :`,
        `• Référence : ${req.ref}`,
        `• Service : ${serviceName}`,
        `• Secteur : ${req.commune}`,
        `Notre technicien vous contactera sous peu.`,
        `Tél : 0774 61 73 89`,
      ].join('\n');
    }
    if (req.status === 'completed') {
      return [
        `Bonjour ${req.fullName}, merci d'avoir choisi *IHM SOLUTIONS* 🌟`,
        `Votre intervention est désormais *terminée* :`,
        `• Référence : ${req.ref}`,
        `• Service : ${serviceName}`,
        `N'hésitez pas à nous laisser votre avis. Tél : 0774 61 73 89`,
      ].join('\n');
    }
    return [
      `Bonjour ${req.fullName}, *IHM SOLUTIONS* 👋`,
      `Nous confirmons la *bonne réception de votre demande* :`,
      `• Référence : ${req.ref}`,
      `• Service : ${serviceName}`,
      `• Secteur : ${req.commune}`,
      `Nous planifions votre intervention et vous rappelons rapidement.`,
      `Tél : 0774 61 73 89`,
    ].join('\n');
  }

  function buildCustomerConfirmationWhatsAppUrl(req: AdminRequestRecord): string | null {
    const waNumber = formatAlgerianWhatsAppNumber(req.phone);
    if (!waNumber) return null;
    return `https://wa.me/${waNumber}?text=${encodeURIComponent(buildCustomerStatusMessage(req))}`;
  }

  function buildCustomerSmsUrl(req: AdminRequestRecord): string | null {
    const e164 = formatAlgerianE164(req.phone);
    if (!e164) return null;
    const plainBody = buildCustomerStatusMessage(req).replace(/\*/g, '');
    return `sms:${e164}?body=${encodeURIComponent(plainBody)}`;
  }

  async function copyStatusMessage(req: AdminRequestRecord) {
    try {
      await navigator.clipboard.writeText(buildCustomerStatusMessage(req));
      setCopiedMsgRef(req.ref);
      setTimeout(() => setCopiedMsgRef(null), 2000);
    } catch {
      // Ignore clipboard failures
    }
  }

  function openGmailDraftForRequest(req: AdminRequestRecord) {
    if (!req.email) return;
    const serviceName = getServiceName(req.serviceId);
    setDraftEmail({
      to: req.email,
      subject:
        lang === 'ar'
          ? `تحديث بخصوص طلبكم (${req.ref}) — ${serviceName} | IHM SOLUTIONS`
          : `Mise à jour de votre demande (${req.ref}) — ${serviceName} | IHM SOLUTIONS`,
      body: buildCustomerStatusMessage(req).replace(/\*/g, ''),
    });
    setActiveView('workspace');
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

  const filteredRequests =
    statusFilter === 'all' ? requests : requests.filter((r) => r.status === statusFilter);

  return (
    <section
      aria-labelledby="t-admin"
      className="min-h-[75vh] border-b border-[#d3deef] bg-[#f4f7fc] py-12 dark:border-[#24365f] dark:bg-[#0b1426] sm:py-16"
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
            <h1
              id="t-admin"
              className="font-display mt-2 text-2xl font-bold text-[#0d1a33] dark:text-[#eaf0fb] sm:text-3xl"
            >
              {copy.title}
            </h1>
            <p className="mt-1.5 text-sm text-[#4a5d80] dark:text-[#9db0d0]">{copy.subtitle}</p>
          </div>

          {isAuthorizedAdmin && (
            <div className="flex flex-wrap items-center gap-2.5">
              {notifPermission !== 'unsupported' && (
                <button
                  type="button"
                  onClick={handleEnableAdminNotifications}
                  disabled={notifPermission === 'granted'}
                  className={`inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg border px-3.5 py-2 text-xs font-semibold transition-colors duration-150 ${
                    notifPermission === 'granted'
                      ? 'border-[#15803d]/40 bg-[#15803d]/10 text-[#15803d] dark:border-[#4ade80]/40 dark:text-[#4ade80]'
                      : 'border-[#d3deef] bg-white text-[#0d1a33] hover:border-[#1a63d8] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#eaf0fb]'
                  }`}
                >
                  {notifPermission === 'granted' ? (
                    <BellRing className="h-3.5 w-3.5" aria-hidden="true" />
                  ) : (
                    <Bell className="h-3.5 w-3.5" aria-hidden="true" />
                  )}
                  <span>
                    {notifPermission === 'granted'
                      ? lang === 'ar'
                        ? 'الإشعارات مفعّلة'
                        : 'Alertes actives'
                      : lang === 'ar'
                        ? 'تفعيل إشعارات الطلبات'
                        : 'Activer les alertes'}
                  </span>
                </button>
              )}
              <button
                type="button"
                onClick={loadAdminData}
                disabled={dataLoading}
                className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg border border-[#d3deef] bg-white px-4 py-2 text-xs font-semibold text-[#0d1a33] transition-colors duration-150 hover:border-[#1a63d8] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#eaf0fb]"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${dataLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{copy.refreshBtn}</span>
              </button>
              <button
                type="button"
                onClick={handleAdminSignOut}
                className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap rounded-lg border border-[#d3deef] bg-white px-4 py-2 text-xs font-semibold text-[#cf2420] transition-colors duration-150 hover:border-[#cf2420] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#ff8f8c]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{copy.logoutBtn}</span>
              </button>
            </div>
          )}
        </div>

        {!authReady ? (
          <div className="mx-auto mt-10 max-w-md rounded-2xl border border-[#d3deef] bg-white p-6 text-center text-sm text-[#4a5d80] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#9db0d0]">
            ...
          </div>
        ) : !isAuthorizedAdmin ? (
          <div className="mx-auto mt-10 max-w-md rounded-2xl border border-[#d3deef] bg-white p-6 dark:border-[#24365f] dark:bg-[#121f3a] sm:p-8">
            <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-[#1a63d8]/10 text-[#1a63d8] dark:bg-[#4a93ff]/15 dark:text-[#4a93ff]">
              <Lock className="h-5 w-5" aria-hidden="true" />
            </div>
            <h2 className="font-display mt-4 text-xl font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
              {copy.loginTitle}
            </h2>
            <p className="mt-2 text-sm text-[#4a5d80] dark:text-[#9db0d0]">
              {lang === 'ar'
                ? 'سجّل الدخول بحساب Google المصرّح له لإدارة الطلبات والحرفيين والإحصائيات.'
                : 'Connectez-vous avec le compte Google administrateur autorisé pour gérer les demandes et statistiques.'}
            </p>

            {firebaseUser && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-[#cf2420]/40 bg-[#cf2420]/10 px-3.5 py-2.5 text-xs font-medium text-[#cf2420] dark:text-[#ff8f8c]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>
                  {lang === 'ar'
                    ? `الحساب (${firebaseUser.email || '—'}) غير مصرّح له بصلاحيات الإدارة.`
                    : `Le compte (${firebaseUser.email || '—'}) n’est pas autorisé comme administrateur.`}
                </span>
              </div>
            )}

            {authError && (
              <div
                role="alert"
                className="mt-4 flex items-start gap-2 rounded-xl border border-[#cf2420]/40 bg-[#cf2420]/10 px-3.5 py-2.5 text-xs font-medium text-[#cf2420] dark:text-[#ff8f8c]"
              >
                <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
                <span>{authError}</span>
              </div>
            )}

            <div className="mt-6 flex flex-wrap items-center gap-3">
              <button
                type="button"
                onClick={handleAdminGoogleSignIn}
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
                    {authLoading
                      ? lang === 'ar'
                        ? 'جاري الاتصال بـ Google...'
                        : 'Connexion...'
                      : 'Sign in with Google'}
                  </span>
                </div>
              </button>
              {firebaseUser && (
                <button
                  type="button"
                  onClick={handleAdminSignOut}
                  className="inline-flex min-h-[40px] items-center gap-1.5 rounded-lg border border-[#d3deef] px-3.5 py-2 text-xs font-semibold text-[#cf2420] hover:border-[#cf2420] dark:border-[#24365f] dark:text-[#ff8f8c]"
                >
                  <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>{copy.logoutBtn}</span>
                </button>
              )}
            </div>
          </div>
        ) : (
          <div className="mt-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="inline-flex flex-wrap rounded-xl border border-[#d3deef] bg-white p-1 dark:border-[#24365f] dark:bg-[#121f3a]">
                <button
                  type="button"
                  onClick={() => setActiveView('requests')}
                  className={`min-h-[38px] whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-semibold ${
                    activeView === 'requests'
                      ? 'bg-[#1a63d8] text-white dark:bg-[#4a93ff] dark:text-[#0b1426]'
                      : 'text-[#4a5d80] dark:text-[#9db0d0]'
                  }`}
                >
                  {copy.requestsTab} ({requests.length})
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('analytics')}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-semibold ${
                    activeView === 'analytics'
                      ? 'bg-[#1a63d8] text-white dark:bg-[#4a93ff] dark:text-[#0b1426]'
                      : 'text-[#4a5d80] dark:text-[#9db0d0]'
                  }`}
                >
                  <BarChart3 className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {copy.analyticsTab}
                    {analytics ? ` (${analytics.totalVisits})` : ''}
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('workers')}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-semibold ${
                    activeView === 'workers'
                      ? 'bg-[#1a63d8] text-white dark:bg-[#4a93ff] dark:text-[#0b1426]'
                      : 'text-[#4a5d80] dark:text-[#9db0d0]'
                  }`}
                >
                  <Wrench className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>
                    {copy.workersTab} ({workers.length})
                  </span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('workspace')}
                  className={`inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-semibold ${
                    activeView === 'workspace'
                      ? 'bg-[#1a63d8] text-white dark:bg-[#4a93ff] dark:text-[#0b1426]'
                      : 'text-[#4a5d80] dark:text-[#9db0d0]'
                  }`}
                >
                  <HardDrive className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                  <span>{copy.workspaceTab}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setActiveView('reviews')}
                  className={`min-h-[38px] whitespace-nowrap rounded-lg px-4 py-1.5 text-xs font-semibold ${
                    activeView === 'reviews'
                      ? 'bg-[#1a63d8] text-white dark:bg-[#4a93ff] dark:text-[#0b1426]'
                      : 'text-[#4a5d80] dark:text-[#9db0d0]'
                  }`}
                >
                  {copy.reviewsTab} ({reviews.length})
                </button>
              </div>

              {activeView === 'requests' && (
                <div className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#d3deef] bg-white p-1 dark:border-[#24365f] dark:bg-[#121f3a]">
                  {(['all', 'received', 'assigned', 'completed'] as const).map((status) => (
                    <button
                      key={status}
                      type="button"
                      onClick={() => setStatusFilter(status)}
                      className={`min-h-[36px] whitespace-nowrap rounded-lg px-3 py-1 text-xs font-semibold ${
                        statusFilter === status
                          ? 'bg-[#cf2420] text-white dark:bg-[#e5322d]'
                          : 'text-[#4a5d80] dark:text-[#9db0d0]'
                      }`}
                    >
                      {status === 'all' ? copy.allFilter : copy[status]}
                    </button>
                  ))}
                </div>
              )}
            </div>

            {activeView === 'requests' ? (
              filteredRequests.length === 0 ? (
                <div className="rounded-2xl border border-[#d3deef] bg-white p-8 text-center text-sm text-[#4a5d80] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#9db0d0]">
                  {copy.emptyRequests}
                </div>
              ) : (
                <div className="space-y-4">
                  {filteredRequests.map((req) => (
                    <article
                      key={req.ref}
                      className="rounded-2xl border border-[#d3deef] bg-white p-6 dark:border-[#24365f] dark:bg-[#121f3a]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[#d3deef] pb-4 dark:border-[#24365f]">
                        <div>
                          <div className="flex flex-wrap items-center gap-2 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                            <span
                              dir="ltr"
                              className="font-mono-tabular font-bold text-[#1a63d8] dark:text-[#4a93ff]"
                            >
                              {req.ref}
                            </span>
                            <span aria-hidden="true">·</span>
                            <span>{copy.clientTypes[req.clientType]}</span>
                            <span aria-hidden="true">·</span>
                            <span>{copy.urgencies[req.urgency]}</span>
                            <span aria-hidden="true">·</span>
                            <span className="font-mono-tabular">{formatDate(req.createdAt)}</span>
                          </div>
                          <h2 className="font-display mt-2 text-lg font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                            {req.fullName} — {getServiceName(req.serviceId)}
                          </h2>
                          <p className="mt-1 text-sm text-[#4a5d80] dark:text-[#9db0d0]">
                            {req.commune}
                            {req.email ? ` · ${req.email}` : ''}
                          </p>
                        </div>

                        <div className="flex flex-wrap items-center gap-2.5">
                          <a
                            href={`tel:${req.phone.replace(/\s+/g, '')}`}
                            dir="ltr"
                            className="font-mono-tabular inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#d3deef] px-3 py-1.5 text-xs font-semibold text-[#0d1a33] hover:border-[#1a63d8] dark:border-[#24365f] dark:text-[#eaf0fb]"
                          >
                            <Phone className="h-3.5 w-3.5 text-[#cf2420] dark:text-[#e5322d]" aria-hidden="true" />
                            <span>{req.phone}</span>
                          </a>

                          {(() => {
                            const confirmWaUrl = buildCustomerConfirmationWhatsAppUrl(req);
                            const confirmSmsUrl = buildCustomerSmsUrl(req);
                            return (
                              <>
                                {confirmWaUrl && (
                                  <a
                                    href={confirmWaUrl}
                                    target="_blank"
                                    rel="noopener noreferrer"
                                    className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg bg-[#25D366] px-3 py-1.5 text-xs font-semibold text-[#0b1426] transition-colors duration-150 hover:bg-[#1ebe5d]"
                                  >
                                    <MessageCircle className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span>
                                      {lang === 'ar' ? 'إرسال الحالة عبر واتساب' : 'Notifier sur WhatsApp'}
                                    </span>
                                  </a>
                                )}
                                {confirmSmsUrl && (
                                  <a
                                    href={confirmSmsUrl}
                                    className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#1a63d8]/45 bg-[#1a63d8]/10 px-3 py-1.5 text-xs font-semibold text-[#1a63d8] transition-colors duration-150 hover:bg-[#1a63d8]/15 dark:border-[#4a93ff]/45 dark:text-[#4a93ff]"
                                  >
                                    <MessageSquare className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span>
                                      {lang === 'ar' ? 'إرسال SMS' : 'SMS'}
                                    </span>
                                  </a>
                                )}
                                {req.email && (
                                  <button
                                    type="button"
                                    onClick={() => openGmailDraftForRequest(req)}
                                    className="inline-flex min-h-[38px] items-center gap-1.5 whitespace-nowrap rounded-lg border border-[#cf2420]/45 bg-[#cf2420]/10 px-3 py-1.5 text-xs font-semibold text-[#cf2420] transition-colors duration-150 hover:bg-[#cf2420]/15 dark:border-[#ff8f8c]/45 dark:text-[#ff8f8c]"
                                  >
                                    <Mail className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                                    <span>
                                      {lang === 'ar' ? 'إرسال عبر Gmail' : 'Envoyer par Gmail'}
                                    </span>
                                  </button>
                                )}
                              </>
                            );
                          })()}

                          <select
                            aria-label={req.ref}
                            value={req.status}
                            onChange={(e) =>
                              handleStatusChange(
                                req.ref,
                                e.target.value as 'received' | 'assigned' | 'completed'
                              )
                            }
                            className="min-h-[38px] rounded-lg border border-[#d3deef] bg-[#f4f7fc] px-3 py-1.5 text-xs font-semibold text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                          >
                            <option value="received">{copy.received}</option>
                            <option value="assigned">{copy.assigned}</option>
                            <option value="completed">{copy.completed}</option>
                          </select>

                          <button
                            type="button"
                            onClick={() => handleDeleteRequest(req.ref)}
                            aria-label={`${copy.deleteAction} ${req.ref}`}
                            className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#d3deef] px-3 py-1.5 text-xs font-semibold text-[#cf2420] hover:border-[#cf2420] dark:border-[#24365f] dark:text-[#ff8f8c]"
                          >
                            <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                            <span>{copy.deleteAction}</span>
                          </button>
                        </div>
                      </div>

                      <p className="mt-4 text-sm leading-relaxed text-[#0d1a33] dark:text-[#eaf0fb]">
                        {req.details}
                      </p>

                      {req.claimedByWorkerName && (
                        <div className="mt-3 inline-flex flex-wrap items-center gap-2 rounded-lg border border-[#1a63d8]/30 bg-[#1a63d8]/5 px-3 py-1.5 text-xs font-semibold text-[#1a63d8] dark:border-[#4a93ff]/30 dark:text-[#4a93ff]">
                          <Wrench className="h-3.5 w-3.5 shrink-0" aria-hidden="true" />
                          <span>
                            {lang === 'ar'
                              ? `تكفّل بالطلب: ${req.claimedByWorkerName}`
                              : `Pris en charge par : ${req.claimedByWorkerName}`}
                          </span>
                          {req.claimedByWorkerPhone && (
                            <span dir="ltr" className="font-mono-tabular">
                              · {req.claimedByWorkerPhone}
                            </span>
                          )}
                        </div>
                      )}

                      {justUpdatedRef === req.ref && (
                        <div className="mt-4 rounded-xl border border-[#15803d]/35 bg-[#15803d]/5 p-4 dark:border-[#4ade80]/35 dark:bg-[#0b1426]">
                          <div className="flex items-start justify-between gap-3">
                            <div>
                              <p className="text-xs font-bold text-[#15803d] dark:text-[#4ade80]">
                                {lang === 'ar'
                                  ? `تم تحديث الحالة إلى «${copy[req.status]}» — جاهزة للإرسال إلى الزبون عبر واتساب:`
                                  : `Statut mis à jour (« ${copy[req.status]} ») — prêt à envoyer sur WhatsApp :`}
                              </p>
                              <p className="mt-1.5 whitespace-pre-line text-xs leading-relaxed text-[#0d1a33] dark:text-[#eaf0fb]">
                                {buildCustomerStatusMessage(req)}
                              </p>
                            </div>
                            <button
                              type="button"
                              onClick={() => setJustUpdatedRef(null)}
                              aria-label={lang === 'ar' ? 'إخفاء' : 'Masquer'}
                              className="rounded-lg p-1 text-[#4a5d80] hover:text-[#0d1a33] dark:text-[#9db0d0] dark:hover:text-[#eaf0fb]"
                            >
                              <X className="h-4 w-4" aria-hidden="true" />
                            </button>
                          </div>

                          <div className="mt-3 flex flex-wrap items-center gap-2">
                            {(() => {
                              const waUrl = buildCustomerConfirmationWhatsAppUrl(req);
                              const smsUrl = buildCustomerSmsUrl(req);
                              return (
                                <>
                                  {waUrl && (
                                    <a
                                      href={waUrl}
                                      target="_blank"
                                      rel="noopener noreferrer"
                                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#25D366] px-4 py-1.5 text-xs font-semibold text-[#0b1426] hover:bg-[#1ebe5d]"
                                    >
                                      <MessageCircle className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>
                                        {lang === 'ar'
                                          ? 'إرسال الحالة الآن عبر واتساب'
                                          : 'Envoyer maintenant sur WhatsApp'}
                                      </span>
                                    </a>
                                  )}
                                  {smsUrl && (
                                    <a
                                      href={smsUrl}
                                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#1a63d8]/45 bg-[#1a63d8]/10 px-4 py-1.5 text-xs font-semibold text-[#1a63d8] hover:bg-[#1a63d8]/15 dark:border-[#4a93ff]/45 dark:text-[#4a93ff]"
                                    >
                                      <MessageSquare className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>
                                        {lang === 'ar'
                                          ? 'إرسال الحالة عبر SMS'
                                          : 'Envoyer par SMS'}
                                      </span>
                                    </a>
                                  )}
                                  {req.email && (
                                    <button
                                      type="button"
                                      onClick={() => openGmailDraftForRequest(req)}
                                      className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#cf2420]/45 bg-[#cf2420]/10 px-4 py-1.5 text-xs font-semibold text-[#cf2420] hover:bg-[#cf2420]/15 dark:border-[#ff8f8c]/45 dark:text-[#ff8f8c]"
                                    >
                                      <Mail className="h-3.5 w-3.5" aria-hidden="true" />
                                      <span>
                                        {lang === 'ar'
                                          ? 'إرسال الحالة عبر Gmail'
                                          : 'Envoyer par Gmail'}
                                      </span>
                                    </button>
                                  )}
                                  <button
                                    type="button"
                                    onClick={() => copyStatusMessage(req)}
                                    className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#d3deef] bg-white px-3 py-1.5 text-xs font-semibold text-[#0d1a33] hover:border-[#1a63d8] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#eaf0fb]"
                                  >
                                    {copiedMsgRef === req.ref ? (
                                      <Check className="h-3.5 w-3.5 text-[#15803d] dark:text-[#4ade80]" aria-hidden="true" />
                                    ) : (
                                      <Copy className="h-3.5 w-3.5" aria-hidden="true" />
                                    )}
                                    <span>
                                      {copiedMsgRef === req.ref
                                        ? lang === 'ar'
                                          ? 'تم النسخ'
                                          : 'Copié'
                                        : lang === 'ar'
                                          ? 'نسخ الرسالة'
                                          : 'Copier'}
                                    </span>
                                  </button>
                                </>
                              );
                            })()}
                          </div>
                        </div>
                      )}
                    </article>
                  ))}
                </div>
              )
            ) : activeView === 'analytics' ? (
              <div className="space-y-6">
                {!analytics ? (
                  <div className="rounded-2xl border border-[#d3deef] bg-white p-8 text-center text-sm text-[#4a5d80] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#9db0d0]">
                    {lang === 'ar' ? 'جاري تحميل الإحصائيات...' : 'Chargement des statistiques...'}
                  </div>
                ) : (
                  <>
                    <div className="grid grid-cols-1 gap-4 sm:grid-cols-2 lg:grid-cols-4">
                      <div className="rounded-2xl border border-[#d3deef] bg-white p-5 dark:border-[#24365f] dark:bg-[#121f3a]">
                        <div className="flex items-center justify-between text-xs font-semibold text-[#4a5d80] dark:text-[#9db0d0]">
                          <span>{lang === 'ar' ? 'إجمالي زيارات الصفحة' : 'Visites totales'}</span>
                          <Users className="h-4 w-4 text-[#1a63d8] dark:text-[#4a93ff]" aria-hidden="true" />
                        </div>
                        <p className="font-mono-tabular mt-3 text-3xl font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                          {analytics.totalVisits}
                        </p>
                        <p className="mt-1 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                          {lang === 'ar'
                            ? `آخر 7 أيام: ${analytics.last7DaysVisits}`
                            : `7 derniers jours : ${analytics.last7DaysVisits}`}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[#d3deef] bg-white p-5 dark:border-[#24365f] dark:bg-[#121f3a]">
                        <div className="flex items-center justify-between text-xs font-semibold text-[#4a5d80] dark:text-[#9db0d0]">
                          <span>{lang === 'ar' ? 'زوار اليوم' : "Visiteurs d'aujourd'hui"}</span>
                          <Globe className="h-4 w-4 text-[#15803d] dark:text-[#4ade80]" aria-hidden="true" />
                        </div>
                        <p className="font-mono-tabular mt-3 text-3xl font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                          {analytics.todayVisits}
                        </p>
                        <p className="mt-1 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                          {lang === 'ar'
                            ? `عربي: ${analytics.languages.ar} · فرنسي: ${analytics.languages.fr}`
                            : `AR : ${analytics.languages.ar} · FR : ${analytics.languages.fr}`}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[#d3deef] bg-white p-5 dark:border-[#24365f] dark:bg-[#121f3a]">
                        <div className="flex items-center justify-between text-xs font-semibold text-[#4a5d80] dark:text-[#9db0d0]">
                          <span>{lang === 'ar' ? 'الطلبات المسجّلة' : 'Demandes enregistrées'}</span>
                          <BarChart3 className="h-4 w-4 text-[#cf2420] dark:text-[#e5322d]" aria-hidden="true" />
                        </div>
                        <p className="font-mono-tabular mt-3 text-3xl font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                          {analytics.requestsSummary.total}
                        </p>
                        <p className="mt-1 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                          {lang === 'ar'
                            ? `مكتملة: ${analytics.requestsSummary.completed} · استعجالية: ${analytics.requestsSummary.urgent}`
                            : `Terminées : ${analytics.requestsSummary.completed} · Urgentes : ${analytics.requestsSummary.urgent}`}
                        </p>
                      </div>

                      <div className="rounded-2xl border border-[#d3deef] bg-white p-5 dark:border-[#24365f] dark:bg-[#121f3a]">
                        <div className="flex items-center justify-between text-xs font-semibold text-[#4a5d80] dark:text-[#9db0d0]">
                          <span>{lang === 'ar' ? 'التقييم وجودة الخدمة' : 'Satisfaction clients'}</span>
                          <Smartphone className="h-4 w-4 text-[#1a63d8] dark:text-[#4a93ff]" aria-hidden="true" />
                        </div>
                        <p className="font-mono-tabular mt-3 text-3xl font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                          {analytics.reviewsSummary.total > 0
                            ? `${analytics.reviewsSummary.averageRating} / 5`
                            : '—'}
                        </p>
                        <p className="mt-1 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                          {lang === 'ar'
                            ? `عدد التقييمات: ${analytics.reviewsSummary.total}`
                            : `Total avis : ${analytics.reviewsSummary.total}`}
                        </p>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 gap-4 lg:grid-cols-3">
                      <div className="rounded-2xl border border-[#d3deef] bg-white p-6 dark:border-[#24365f] dark:bg-[#121f3a]">
                        <h2 className="font-display text-base font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                          {lang === 'ar' ? 'من أين يأتي الزوار (المصادر)' : 'Sources de trafic'}
                        </h2>
                        {analytics.sources.length === 0 ? (
                          <p className="mt-4 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                            {lang === 'ar' ? 'لا توجد زيارات مسجّلة بعد.' : 'Aucune visite enregistrée.'}
                          </p>
                        ) : (
                          <ul className="mt-4 space-y-3">
                            {analytics.sources.map((src) => {
                              const pct =
                                analytics.totalVisits > 0
                                  ? Math.round((src.count / analytics.totalVisits) * 100)
                                  : 0;
                              return (
                                <li key={src.name} className="space-y-1">
                                  <div className="flex items-center justify-between text-xs font-semibold">
                                    <span className="text-[#0d1a33] dark:text-[#eaf0fb]">{src.name}</span>
                                    <span className="font-mono-tabular text-[#1a63d8] dark:text-[#4a93ff]">
                                      {src.count} ({pct}%)
                                    </span>
                                  </div>
                                  <div className="h-2 overflow-hidden rounded-full bg-[#f4f7fc] dark:bg-[#0b1426]">
                                    <div
                                      className="h-full rounded-full bg-[#1a63d8] dark:bg-[#4a93ff]"
                                      style={{ width: `${Math.max(6, pct)}%` }}
                                    />
                                  </div>
                                </li>
                              );
                            })}
                          </ul>
                        )}
                      </div>

                      <div className="rounded-2xl border border-[#d3deef] bg-white p-6 dark:border-[#24365f] dark:bg-[#121f3a]">
                        <h2 className="font-display text-base font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                          {lang === 'ar' ? 'الأجهزة والمتصفحات' : 'Appareils & Navigateurs'}
                        </h2>
                        {analytics.devices.length === 0 ? (
                          <p className="mt-4 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                            {lang === 'ar' ? 'لا توجد بيانات أجهزة بعد.' : 'Aucune donnée appareil.'}
                          </p>
                        ) : (
                          <div className="mt-4 space-y-4">
                            <ul className="space-y-2">
                              {analytics.devices.map((dev) => (
                                <li
                                  key={dev.name}
                                  className="flex items-center justify-between rounded-lg bg-[#f4f7fc] px-3 py-2 text-xs font-semibold dark:bg-[#0b1426]"
                                >
                                  <span className="text-[#0d1a33] dark:text-[#eaf0fb]">{dev.name}</span>
                                  <span className="font-mono-tabular text-[#15803d] dark:text-[#4ade80]">
                                    {dev.count}
                                  </span>
                                </li>
                              ))}
                            </ul>
                            {analytics.browsers.length > 0 && (
                              <div className="border-t border-[#d3deef] pt-3 dark:border-[#24365f]">
                                <p className="mb-2 text-xs font-semibold text-[#4a5d80] dark:text-[#9db0d0]">
                                  {lang === 'ar' ? 'المتصفحات:' : 'Navigateurs :'}
                                </p>
                                <div className="flex flex-wrap gap-1.5">
                                  {analytics.browsers.map((b) => (
                                    <span
                                      key={b.name}
                                      className="rounded-md border border-[#d3deef] px-2 py-1 text-[11px] font-medium text-[#0d1a33] dark:border-[#24365f] dark:text-[#eaf0fb]"
                                    >
                                      {b.name}: {b.count}
                                    </span>
                                  ))}
                                </div>
                              </div>
                            )}
                          </div>
                        )}
                      </div>

                      <div className="rounded-2xl border border-[#d3deef] bg-white p-6 dark:border-[#24365f] dark:bg-[#121f3a]">
                        <h2 className="font-display text-base font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                          {lang === 'ar' ? 'الخدمات الأكثر طلبًا' : 'Services les plus demandés'}
                        </h2>
                        {analytics.topServices.length === 0 ? (
                          <p className="mt-4 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                            {lang === 'ar' ? 'لا توجد طلبات مسجّلة بعد.' : 'Aucune demande enregistrée.'}
                          </p>
                        ) : (
                          <ul className="mt-4 space-y-2">
                            {analytics.topServices.slice(0, 6).map((svc) => (
                              <li
                                key={svc.serviceId}
                                className="flex items-center justify-between rounded-lg bg-[#f4f7fc] px-3 py-2 text-xs font-semibold dark:bg-[#0b1426]"
                              >
                                <span className="text-[#0d1a33] dark:text-[#eaf0fb]">
                                  {getServiceName(svc.serviceId)}
                                </span>
                                <span className="font-mono-tabular text-[#cf2420] dark:text-[#e5322d]">
                                  {svc.count}
                                </span>
                              </li>
                            ))}
                          </ul>
                        )}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#d3deef] bg-white p-6 dark:border-[#24365f] dark:bg-[#121f3a]">
                      <h2 className="font-display text-base font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                        {lang === 'ar' ? 'النشاط خلال آخر 7 أيام' : 'Activité des 7 derniers jours'}
                      </h2>
                      <div className="mt-4 grid grid-cols-7 gap-2 items-end">
                        {(() => {
                          const maxVal = Math.max(
                            1,
                            ...analytics.dailyTrend.map((d) => d.visits)
                          );
                          return analytics.dailyTrend.map((day) => {
                            const heightPct = Math.round((day.visits / maxVal) * 100);
                            return (
                              <div key={day.date} className="flex flex-col items-center gap-1.5">
                                <span className="font-mono-tabular text-[11px] font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                                  {day.visits}
                                </span>
                                <div className="flex h-24 w-full items-end rounded-lg bg-[#f4f7fc] p-1 dark:bg-[#0b1426]">
                                  <div
                                    className="w-full rounded-md bg-[#1a63d8] dark:bg-[#4a93ff]"
                                    style={{ height: `${day.visits > 0 ? Math.max(12, heightPct) : 4}%` }}
                                  />
                                </div>
                                <span className="font-mono-tabular text-[10px] text-[#4a5d80] dark:text-[#9db0d0]">
                                  {day.date.slice(5)}
                                </span>
                              </div>
                            );
                          });
                        })()}
                      </div>
                    </div>

                    <div className="rounded-2xl border border-[#d3deef] bg-white p-6 dark:border-[#24365f] dark:bg-[#121f3a]">
                      <h2 className="font-display text-base font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                        {lang === 'ar' ? 'سجل الزوار الأخير (أحدث 30 زيارة)' : 'Derniers visiteurs (30 récents)'}
                      </h2>
                      {analytics.recentVisits.length === 0 ? (
                        <p className="mt-4 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                          {lang === 'ar'
                            ? 'سيظهر هنا سجل كل زائر يدخل الصفحة فورًا.'
                            : 'Chaque visite de la page apparaîtra ici en temps réel.'}
                        </p>
                      ) : (
                        <div className="mt-4 overflow-x-auto">
                          <table className="w-full border-collapse text-start text-xs">
                            <thead>
                              <tr className="border-b border-[#d3deef] text-[#4a5d80] dark:border-[#24365f] dark:text-[#9db0d0]">
                                <th className="py-2 pe-3 font-semibold text-start">
                                  {lang === 'ar' ? 'الوقت' : 'Date'}
                                </th>
                                <th className="py-2 px-3 font-semibold text-start">
                                  {lang === 'ar' ? 'المصدر' : 'Source'}
                                </th>
                                <th className="py-2 px-3 font-semibold text-start">
                                  {lang === 'ar' ? 'الجهاز' : 'Appareil'}
                                </th>
                                <th className="py-2 px-3 font-semibold text-start">
                                  {lang === 'ar' ? 'المتصفح' : 'Navigateur'}
                                </th>
                                <th className="py-2 px-3 font-semibold text-start">
                                  {lang === 'ar' ? 'اللغة' : 'Langue'}
                                </th>
                                <th className="py-2 ps-3 font-semibold text-start">
                                  {lang === 'ar' ? 'المسار' : 'Page'}
                                </th>
                              </tr>
                            </thead>
                            <tbody className="divide-y divide-[#d3deef] dark:divide-[#24365f]">
                              {analytics.recentVisits.map((v) => (
                                <tr key={v.id}>
                                  <td className="font-mono-tabular whitespace-nowrap py-2.5 pe-3 text-[#4a5d80] dark:text-[#9db0d0]">
                                    {formatDate(v.createdAt)}
                                  </td>
                                  <td className="whitespace-nowrap py-2.5 px-3 font-semibold text-[#1a63d8] dark:text-[#4a93ff]">
                                    {v.source}
                                  </td>
                                  <td className="whitespace-nowrap py-2.5 px-3 text-[#0d1a33] dark:text-[#eaf0fb]">
                                    {v.deviceType}
                                  </td>
                                  <td className="whitespace-nowrap py-2.5 px-3 text-[#4a5d80] dark:text-[#9db0d0]">
                                    {v.browser}
                                  </td>
                                  <td className="font-mono-tabular whitespace-nowrap py-2.5 px-3 uppercase text-[#0d1a33] dark:text-[#eaf0fb]">
                                    {v.lang}
                                  </td>
                                  <td dir="ltr" className="font-mono-tabular whitespace-nowrap py-2.5 ps-3 text-[#4a5d80] dark:text-[#9db0d0]">
                                    {v.path}
                                  </td>
                                </tr>
                              ))}
                            </tbody>
                          </table>
                        </div>
                      )}
                    </div>
                  </>
                )}
              </div>
            ) : activeView === 'workers' ? (
              workers.length === 0 ? (
                <div className="rounded-2xl border border-[#d3deef] bg-white p-8 text-center text-sm text-[#4a5d80] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#9db0d0]">
                  {lang === 'ar'
                    ? 'لا يوجد حرفيون مسجّلون بعد. يمكنهم التسجيل من «فضاء أصحاب الحرف».'
                    : 'Aucun artisan inscrit pour le moment.'}
                </div>
              ) : (
                <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                  {workers.map((w) => (
                    <article
                      key={w.uid}
                      className="rounded-2xl border border-[#d3deef] bg-white p-5 dark:border-[#24365f] dark:bg-[#121f3a]"
                    >
                      <div className="flex flex-wrap items-start justify-between gap-2 border-b border-[#d3deef] pb-3 dark:border-[#24365f]">
                        <div>
                          <h2 className="font-display text-base font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                            {w.fullName}
                          </h2>
                          <p className="mt-0.5 text-xs font-semibold text-[#1a63d8] dark:text-[#4a93ff]">
                            {getServiceName(w.tradeId)} · {w.commune}
                          </p>
                        </div>
                        <span
                          className={`rounded-md px-2.5 py-1 text-[11px] font-bold ${
                            w.status === 'active'
                              ? 'bg-[#15803d]/10 text-[#15803d] dark:text-[#4ade80]'
                              : 'bg-[#cf2420]/10 text-[#cf2420] dark:text-[#ff8f8c]'
                          }`}
                        >
                          {w.status === 'active'
                            ? lang === 'ar'
                              ? 'نشط'
                              : 'Actif'
                            : lang === 'ar'
                              ? 'معلّق'
                              : 'Suspendu'}
                        </span>
                      </div>

                      <div className="mt-3 flex flex-wrap items-center gap-3 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                        <a
                          href={`tel:${w.phone.replace(/\s+/g, '')}`}
                          dir="ltr"
                          className="font-mono-tabular font-bold text-[#0d1a33] hover:text-[#1a63d8] dark:text-[#eaf0fb]"
                        >
                          {w.phone}
                        </a>
                        <span aria-hidden="true">·</span>
                        <span>
                          {lang === 'ar'
                            ? `الخبرة: ${w.yearsExperience} سنوات`
                            : `${w.yearsExperience} ans d'exp.`}
                        </span>
                        <span aria-hidden="true">·</span>
                        <span>
                          {lang === 'ar'
                            ? `الطلبات المقبولة: ${w.claimedCount}`
                            : `Missions : ${w.claimedCount}`}
                        </span>
                      </div>

                      {w.bio && (
                        <p className="mt-2 text-xs leading-relaxed text-[#4a5d80] dark:text-[#9db0d0]">
                          {w.bio}
                        </p>
                      )}

                      <div className="mt-4 flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => handleToggleWorkerStatus(w.uid, w.status)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#d3deef] px-3 py-1.5 text-xs font-semibold text-[#0d1a33] hover:border-[#1a63d8] dark:border-[#24365f] dark:text-[#eaf0fb]"
                        >
                          {w.status === 'active' ? (
                            <>
                              <ShieldOff className="h-3.5 w-3.5 text-[#cf2420]" aria-hidden="true" />
                              <span>{lang === 'ar' ? 'تعليق الحساب' : 'Suspendre'}</span>
                            </>
                          ) : (
                            <>
                              <ShieldCheck className="h-3.5 w-3.5 text-[#15803d]" aria-hidden="true" />
                              <span>{lang === 'ar' ? 'تفعيل الحساب' : 'Activer'}</span>
                            </>
                          )}
                        </button>
                        <button
                          type="button"
                          onClick={() => handleDeleteWorker(w.uid)}
                          className="inline-flex min-h-[36px] items-center gap-1.5 rounded-lg border border-[#d3deef] px-3 py-1.5 text-xs font-semibold text-[#cf2420] hover:border-[#cf2420] dark:border-[#24365f] dark:text-[#ff8f8c]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                          <span>{copy.deleteAction}</span>
                        </button>
                      </div>
                    </article>
                  ))}
                </div>
              )
            ) : activeView === 'workspace' ? (
              <WorkspaceHub
                lang={lang}
                requests={requests}
                reviews={reviews}
                workers={workers}
                analytics={analytics}
                draftEmail={draftEmail}
                onClearDraftEmail={() => setDraftEmail(null)}
              />
            ) : reviews.length === 0 ? (
              <div className="rounded-2xl border border-[#d3deef] bg-white p-8 text-center text-sm text-[#4a5d80] dark:border-[#24365f] dark:bg-[#121f3a] dark:text-[#9db0d0]">
                {copy.emptyReviews}
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-4 md:grid-cols-2">
                {reviews.map((rev) => (
                  <article
                    key={rev.id}
                    className="rounded-2xl border border-[#d3deef] bg-white p-5 dark:border-[#24365f] dark:bg-[#121f3a]"
                  >
                    <div className="flex items-center justify-between gap-2 text-sm">
                      <span className="font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                        {rev.clientName}
                      </span>
                      <span className="font-mono-tabular font-semibold text-[#cf2420] dark:text-[#e5322d]">
                        {rev.rating} / 5
                      </span>
                    </div>
                    <p className="mt-1 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                      {getServiceName(rev.serviceId)}
                      {rev.referenceCode ? ` · ${rev.referenceCode}` : ''}
                    </p>
                    <p className="mt-3 text-sm text-[#0d1a33] dark:text-[#eaf0fb]">{rev.comment}</p>
                  </article>
                ))}
              </div>
            )}
          </div>
        )}
      </div>
    </section>
  );
}
