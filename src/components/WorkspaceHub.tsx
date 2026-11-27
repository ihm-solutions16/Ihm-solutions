import { FormEvent, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  AlertCircle,
  CheckCircle2,
  ExternalLink,
  FolderUp,
  HardDrive,
  LogOut,
  Mail,
  RefreshCw,
  Send,
  ShieldAlert,
  Trash2,
  X,
} from 'lucide-react';
import { Lang } from '../data/content';
import {
  deleteDriveFile,
  type DriveFileItem,
  getAccessToken,
  type GmailMessageSummary,
  googleSignIn,
  initAuth,
  listDriveFiles,
  listRecentGmailMessages,
  logoutGoogleWorkspace,
  sendGmailMessage,
  uploadOrUpdateDriveBackup,
} from '../lib/googleWorkspace';

export interface WorkspaceDraftEmail {
  to: string;
  subject: string;
  body: string;
}

interface WorkspaceHubProps {
  lang: Lang;
  requests: unknown[];
  reviews: unknown[];
  workers: unknown[];
  analytics: unknown;
  draftEmail?: WorkspaceDraftEmail | null;
  onClearDraftEmail?: () => void;
}

type PendingConfirmation =
  | {
      kind: 'backup';
      existingFile: DriveFileItem | null;
    }
  | {
      kind: 'delete_file';
      file: DriveFileItem;
    }
  | {
      kind: 'send_email';
      to: string;
      subject: string;
      body: string;
    };

const BACKUP_FILE_NAME = 'IHM-SOLUTIONS-Backup.json';

export function WorkspaceHub({
  lang,
  requests,
  reviews,
  workers,
  analytics,
  draftEmail,
  onClearDraftEmail,
}: WorkspaceHubProps) {
  const [user, setUser] = useState<User | null>(null);
  const [needsAuth, setNeedsAuth] = useState(true);
  const [isLoggingIn, setIsLoggingIn] = useState(false);

  const [driveFiles, setDriveFiles] = useState<DriveFileItem[]>([]);
  const [gmailMessages, setGmailMessages] = useState<GmailMessageSummary[]>([]);
  const [workspaceLoading, setWorkspaceLoading] = useState(false);
  const [workspaceError, setWorkspaceError] = useState<string | null>(null);
  const [workspaceSuccess, setWorkspaceSuccess] = useState<string | null>(null);

  const [emailTo, setEmailTo] = useState('');
  const [emailSubject, setEmailSubject] = useState('');
  const [emailBody, setEmailBody] = useState('');

  const [pendingConfirm, setPendingConfirm] = useState<PendingConfirmation | null>(null);
  const [executingMutation, setExecutingMutation] = useState(false);

  useEffect(() => {
    const unsubscribe = initAuth(
      (signedInUser) => {
        setUser(signedInUser);
        setNeedsAuth(false);
      },
      () => {
        setUser(null);
        setNeedsAuth(true);
        setDriveFiles([]);
        setGmailMessages([]);
      }
    );
    return () => unsubscribe();
  }, []);

  useEffect(() => {
    if (draftEmail) {
      setEmailTo(draftEmail.to);
      setEmailSubject(draftEmail.subject);
      setEmailBody(draftEmail.body);
      onClearDraftEmail?.();
    }
  }, [draftEmail, onClearDraftEmail]);

  async function loadWorkspaceData(explicitToken?: string) {
    const token = explicitToken || (await getAccessToken());
    if (!token) {
      setNeedsAuth(true);
      return;
    }
    setWorkspaceLoading(true);
    setWorkspaceError(null);
    try {
      const [files, messages] = await Promise.all([
        listDriveFiles(token),
        listRecentGmailMessages(token),
      ]);
      setDriveFiles(files);
      setGmailMessages(messages);
    } catch {
      setWorkspaceError(
        lang === 'ar'
          ? 'تعذر جلب بيانات Google Drive أو Gmail. أعد تسجيل الدخول بجوجل لمنح الصلاحية.'
          : 'Impossible de charger Google Drive ou Gmail. Reconnectez votre compte Google.'
      );
    } finally {
      setWorkspaceLoading(false);
    }
  }

  async function handleGoogleLogin() {
    setIsLoggingIn(true);
    setWorkspaceError(null);
    setWorkspaceSuccess(null);
    try {
      const result = await googleSignIn();
      setUser(result.user);
      setNeedsAuth(false);
      await loadWorkspaceData(result.accessToken);
    } catch {
      setWorkspaceError(
        lang === 'ar'
          ? 'تعذر إكمال تسجيل الدخول عبر Google. تأكد من السماح بالنوافذ المنبثقة ثم حاول مجددًا.'
          : 'Connexion Google interrompue. Autorisez la fenêtre contextuelle et réessayez.'
      );
    } finally {
      setIsLoggingIn(false);
    }
  }

  async function handleGoogleLogout() {
    await logoutGoogleWorkspace();
    setUser(null);
    setNeedsAuth(true);
    setDriveFiles([]);
    setGmailMessages([]);
    setWorkspaceSuccess(null);
  }

  function requestDriveBackupConfirmation() {
    setWorkspaceError(null);
    setWorkspaceSuccess(null);
    const existing = driveFiles.find((f) => f.name === BACKUP_FILE_NAME) ?? null;
    setPendingConfirm({ kind: 'backup', existingFile: existing });
  }

  function requestDeleteFileConfirmation(file: DriveFileItem) {
    setWorkspaceError(null);
    setWorkspaceSuccess(null);
    setPendingConfirm({ kind: 'delete_file', file });
  }

  function handleComposeSubmit(e: FormEvent) {
    e.preventDefault();
    setWorkspaceError(null);
    setWorkspaceSuccess(null);

    const cleanTo = emailTo.trim();
    const cleanSubject = emailSubject.trim();
    const cleanBody = emailBody.trim();

    if (!/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(cleanTo)) {
      setWorkspaceError(
        lang === 'ar' ? 'يرجى إدخال بريد إلكتروني صحيح للمستلم.' : 'Adresse e-mail destinataire invalide.'
      );
      return;
    }
    if (!cleanSubject || !cleanBody) {
      setWorkspaceError(
        lang === 'ar'
          ? 'يرجى كتابة موضوع الرسالة ونصّها.'
          : 'Veuillez renseigner l’objet et le message.'
      );
      return;
    }

    setPendingConfirm({
      kind: 'send_email',
      to: cleanTo,
      subject: cleanSubject,
      body: cleanBody,
    });
  }

  async function executeConfirmedAction() {
    if (!pendingConfirm) return;
    const token = await getAccessToken();
    if (!token) {
      setPendingConfirm(null);
      setNeedsAuth(true);
      return;
    }

    setExecutingMutation(true);
    setWorkspaceError(null);
    setWorkspaceSuccess(null);

    try {
      if (pendingConfirm.kind === 'backup') {
        const snapshot = {
          company: 'IHM SOLUTIONS',
          exportedAt: new Date().toISOString(),
          counts: {
            requests: requests.length,
            workers: workers.length,
            reviews: reviews.length,
          },
          requests,
          workers,
          reviews,
          analytics,
        };
        const saved = await uploadOrUpdateDriveBackup(
          token,
          BACKUP_FILE_NAME,
          snapshot,
          pendingConfirm.existingFile?.id
        );
        setWorkspaceSuccess(
          lang === 'ar'
            ? `تم حفظ النسخة الاحتياطية «${saved.name}» بنجاح في Google Drive.`
            : `Sauvegarde « ${saved.name} » enregistrée dans Google Drive.`
        );
        await loadWorkspaceData(token);
      } else if (pendingConfirm.kind === 'delete_file') {
        await deleteDriveFile(token, pendingConfirm.file.id);
        setDriveFiles((prev) => prev.filter((f) => f.id !== pendingConfirm.file.id));
        setWorkspaceSuccess(
          lang === 'ar'
            ? `تم حذف الملف «${pendingConfirm.file.name}» من Google Drive.`
            : `Fichier « ${pendingConfirm.file.name} » supprimé de Google Drive.`
        );
      } else if (pendingConfirm.kind === 'send_email') {
        await sendGmailMessage(token, {
          to: pendingConfirm.to,
          subject: pendingConfirm.subject,
          body: pendingConfirm.body,
        });
        setWorkspaceSuccess(
          lang === 'ar'
            ? `تم إرسال البريد الإلكتروني إلى ${pendingConfirm.to} عبر Gmail بنجاح.`
            : `E-mail envoyé à ${pendingConfirm.to} via Gmail.`
        );
        setEmailSubject('');
        setEmailBody('');
        await loadWorkspaceData(token);
      }
    } catch {
      setWorkspaceError(
        lang === 'ar'
          ? 'فشل تنفيذ العملية عبر Google Workspace. تأكد من صلاحية الجلسة ثم أعد المحاولة.'
          : 'L’opération Google Workspace a échoué. Vérifiez votre connexion Google.'
      );
    } finally {
      setExecutingMutation(false);
      setPendingConfirm(null);
    }
  }

  return (
    <div className="space-y-6">
      {pendingConfirm && (
        <div
          role="dialog"
          aria-modal="true"
          aria-labelledby="workspace-confirm-title"
          className="fixed inset-0 z-50 flex items-center justify-center bg-black/60 p-4 backdrop-blur-xs"
        >
          <div className="w-full max-w-md rounded-2xl border border-[#d3deef] bg-white p-6 shadow-2xl dark:border-[#24365f] dark:bg-[#121f3a]">
            <div className="flex items-start justify-between gap-3">
              <div className="flex items-center gap-2.5 text-[#cf2420] dark:text-[#ff8f8c]">
                <ShieldAlert className="h-5 w-5 shrink-0" aria-hidden="true" />
                <h3
                  id="workspace-confirm-title"
                  className="font-display text-base font-bold text-[#0d1a33] dark:text-[#eaf0fb]"
                >
                  {lang === 'ar' ? 'تأكيد العملية على حسابك' : 'Confirmation requise'}
                </h3>
              </div>
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                disabled={executingMutation}
                aria-label={lang === 'ar' ? 'إغلاق' : 'Fermer'}
                className="rounded-lg p-1 text-[#4a5d80] hover:text-[#0d1a33] dark:text-[#9db0d0]"
              >
                <X className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <div className="mt-4 space-y-2 text-sm leading-relaxed text-[#4a5d80] dark:text-[#9db0d0]">
              {pendingConfirm.kind === 'backup' && (
                <p>
                  {lang === 'ar'
                    ? pendingConfirm.existingFile
                      ? `هل تريد تحديث الملف «${BACKUP_FILE_NAME}» على Google Drive بالبيانات الحالية (${requests.length} طلب، ${workers.length} حرفي، ${reviews.length} تقييم)؟`
                      : `هل تريد إنشاء وحفظ ملف النسخة الاحتياطية «${BACKUP_FILE_NAME}» على Google Drive (${requests.length} طلب، ${workers.length} حرفي، ${reviews.length} تقييم)؟`
                    : pendingConfirm.existingFile
                      ? `Mettre à jour « ${BACKUP_FILE_NAME} » sur Google Drive avec ${requests.length} demandes, ${workers.length} artisans et ${reviews.length} avis ?`
                      : `Créer et enregistrer « ${BACKUP_FILE_NAME} » sur Google Drive (${requests.length} demandes, ${workers.length} artisans, ${reviews.length} avis) ?`}
                </p>
              )}

              {pendingConfirm.kind === 'delete_file' && (
                <p>
                  {lang === 'ar'
                    ? `هل أنت متأكد من حذف الملف «${pendingConfirm.file.name}» من Google Drive؟ لا يمكن التراجع عن هذا الإجراء.`
                    : `Voulez-vous vraiment supprimer « ${pendingConfirm.file.name} » de Google Drive ? Cette action est irréversible.`}
                </p>
              )}

              {pendingConfirm.kind === 'send_email' && (
                <div className="space-y-2">
                  <p>
                    {lang === 'ar'
                      ? 'سيتم إرسال هذه الرسالة عبر حساب Gmail الخاص بك:'
                      : 'Cet e-mail sera envoyé depuis votre compte Gmail :'}
                  </p>
                  <div className="rounded-xl border border-[#d3deef] bg-[#f4f7fc] p-3 text-xs dark:border-[#24365f] dark:bg-[#0b1426]">
                    <p className="font-semibold text-[#0d1a33] dark:text-[#eaf0fb]">
                      {lang === 'ar' ? 'إلى:' : 'À :'} <span dir="ltr">{pendingConfirm.to}</span>
                    </p>
                    <p className="mt-1 font-semibold text-[#0d1a33] dark:text-[#eaf0fb]">
                      {lang === 'ar' ? 'الموضوع:' : 'Objet :'} {pendingConfirm.subject}
                    </p>
                    <p className="mt-2 whitespace-pre-line text-[#4a5d80] dark:text-[#9db0d0]">
                      {pendingConfirm.body}
                    </p>
                  </div>
                </div>
              )}
            </div>

            <div className="mt-6 flex items-center justify-end gap-2.5">
              <button
                type="button"
                onClick={() => setPendingConfirm(null)}
                disabled={executingMutation}
                className="min-h-[40px] rounded-lg border border-[#d3deef] px-4 py-2 text-xs font-semibold text-[#0d1a33] dark:border-[#24365f] dark:text-[#eaf0fb]"
              >
                {lang === 'ar' ? 'إلغاء' : 'Annuler'}
              </button>
              <button
                type="button"
                onClick={executeConfirmedAction}
                disabled={executingMutation}
                className={`min-h-[40px] rounded-lg px-4 py-2 text-xs font-semibold text-white disabled:opacity-60 ${
                  pendingConfirm.kind === 'delete_file'
                    ? 'bg-[#cf2420] hover:bg-[#b51d1a]'
                    : 'bg-[#1a63d8] hover:bg-[#1552b5] dark:bg-[#4a93ff] dark:text-[#0b1426]'
                }`}
              >
                {executingMutation
                  ? lang === 'ar'
                    ? 'جاري التنفيذ...'
                    : 'En cours...'
                  : lang === 'ar'
                    ? 'تأكيد وتنفيذ'
                    : 'Confirmer'}
              </button>
            </div>
          </div>
        </div>
      )}

      {workspaceError && (
        <div
          role="alert"
          className="flex items-start gap-2 rounded-xl border border-[#cf2420]/40 bg-[#cf2420]/10 px-4 py-3 text-xs font-medium text-[#cf2420] dark:text-[#ff8f8c]"
        >
          <AlertCircle className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{workspaceError}</span>
        </div>
      )}

      {workspaceSuccess && (
        <div
          role="status"
          className="flex items-start gap-2 rounded-xl border border-[#15803d]/40 bg-[#15803d]/10 px-4 py-3 text-xs font-medium text-[#15803d] dark:text-[#4ade80]"
        >
          <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0" aria-hidden="true" />
          <span>{workspaceSuccess}</span>
        </div>
      )}

      {needsAuth || !user ? (
        <div className="rounded-2xl border border-[#d3deef] bg-white p-6 dark:border-[#24365f] dark:bg-[#121f3a] sm:p-8">
          <h2 className="font-display text-lg font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
            {lang === 'ar'
              ? 'ربط حساب Google Drive و Gmail'
              : 'Connexion à Google Drive & Gmail'}
          </h2>
          <p className="mt-2 max-w-[60ch] text-sm text-[#4a5d80] dark:text-[#9db0d0]">
            {lang === 'ar'
              ? 'سجّل الدخول بحساب Google لحفظ نسخ احتياطية دائمة للطلبات والحرفيين والإحصائيات في Google Drive، وقراءة وإرسال رسائل البريد الإلكتروني للزبائن عبر Gmail.'
              : 'Connectez votre compte Google pour sauvegarder vos demandes dans Google Drive et lire ou envoyer des e-mails clients via Gmail.'}
          </p>

          <div className="mt-6">
            <button
              type="button"
              onClick={handleGoogleLogin}
              disabled={isLoggingIn}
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
                  {isLoggingIn
                    ? lang === 'ar'
                      ? 'جاري الاتصال بـ Google...'
                      : 'Connexion...'
                    : 'Sign in with Google'}
                </span>
              </div>
            </button>
          </div>
        </div>
      ) : (
        <div className="space-y-6">
          <div className="flex flex-wrap items-center justify-between gap-4 rounded-2xl border border-[#d3deef] bg-white p-5 dark:border-[#24365f] dark:bg-[#121f3a]">
            <div>
              <p className="text-xs font-semibold text-[#15803d] dark:text-[#4ade80]">
                {lang === 'ar' ? 'متصل بحساب Google Workspace' : 'Connecté à Google Workspace'}
              </p>
              <p className="font-display mt-1 text-base font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                {user.displayName || user.email}
              </p>
              {user.email && (
                <p dir="ltr" className="font-mono-tabular text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                  {user.email}
                </p>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <button
                type="button"
                onClick={() => loadWorkspaceData()}
                disabled={workspaceLoading}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#d3deef] px-3.5 py-1.5 text-xs font-semibold text-[#0d1a33] hover:border-[#1a63d8] dark:border-[#24365f] dark:text-[#eaf0fb]"
              >
                <RefreshCw
                  className={`h-3.5 w-3.5 ${workspaceLoading ? 'animate-spin' : ''}`}
                  aria-hidden="true"
                />
                <span>{lang === 'ar' ? 'تحديث' : 'Actualiser'}</span>
              </button>
              <button
                type="button"
                onClick={handleGoogleLogout}
                className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg border border-[#d3deef] px-3.5 py-1.5 text-xs font-semibold text-[#cf2420] hover:border-[#cf2420] dark:border-[#24365f] dark:text-[#ff8f8c]"
              >
                <LogOut className="h-3.5 w-3.5" aria-hidden="true" />
                <span>{lang === 'ar' ? 'فصل الحساب' : 'Déconnecter'}</span>
              </button>
            </div>
          </div>

          <div className="grid grid-cols-1 gap-6 lg:grid-cols-2">
            <div className="rounded-2xl border border-[#d3deef] bg-white p-6 dark:border-[#24365f] dark:bg-[#121f3a]">
              <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[#d3deef] pb-4 dark:border-[#24365f]">
                <div className="flex items-center gap-2">
                  <HardDrive className="h-5 w-5 text-[#1a63d8] dark:text-[#4a93ff]" aria-hidden="true" />
                  <h3 className="font-display text-base font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                    Google Drive
                  </h3>
                </div>
                <button
                  type="button"
                  onClick={requestDriveBackupConfirmation}
                  className="inline-flex min-h-[38px] items-center gap-1.5 rounded-lg bg-[#1a63d8] px-3.5 py-1.5 text-xs font-semibold text-white hover:bg-[#1552b5] dark:bg-[#4a93ff] dark:text-[#0b1426]"
                >
                  <FolderUp className="h-3.5 w-3.5" aria-hidden="true" />
                  <span>
                    {lang === 'ar' ? 'حفظ نسخة احتياطية' : 'Sauvegarder sur Drive'}
                  </span>
                </button>
              </div>

              {driveFiles.length === 0 ? (
                <p className="mt-4 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                  {lang === 'ar'
                    ? 'لا توجد ملفات معروضة حاليًا. اضغط «حفظ نسخة احتياطية» لحفظ الطلبات والإحصائيات.'
                    : 'Aucun fichier affiché. Cliquez sur « Sauvegarder sur Drive ».'}
                </p>
              ) : (
                <ul className="mt-4 divide-y divide-[#d3deef] dark:divide-[#24365f]">
                  {driveFiles.slice(0, 10).map((file) => (
                    <li
                      key={file.id}
                      className="flex items-center justify-between gap-3 py-3 first:pt-0 last:pb-0"
                    >
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-xs font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                          {file.name}
                        </p>
                        {file.modifiedTime && (
                          <p className="font-mono-tabular mt-0.5 text-[11px] text-[#4a5d80] dark:text-[#9db0d0]">
                            {file.modifiedTime.slice(0, 16).replace('T', ' ')}
                          </p>
                        )}
                      </div>
                      <div className="flex shrink-0 items-center gap-2">
                        {file.webViewLink && (
                          <a
                            href={file.webViewLink}
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={file.name}
                            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d3deef] text-[#1a63d8] hover:border-[#1a63d8] dark:border-[#24365f] dark:text-[#4a93ff]"
                          >
                            <ExternalLink className="h-3.5 w-3.5" aria-hidden="true" />
                          </a>
                        )}
                        <button
                          type="button"
                          onClick={() => requestDeleteFileConfirmation(file)}
                          aria-label={`${lang === 'ar' ? 'حذف' : 'Supprimer'} ${file.name}`}
                          className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#d3deef] text-[#cf2420] hover:border-[#cf2420] dark:border-[#24365f] dark:text-[#ff8f8c]"
                        >
                          <Trash2 className="h-3.5 w-3.5" aria-hidden="true" />
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>

            <div className="space-y-6">
              <div className="rounded-2xl border border-[#d3deef] bg-white p-6 dark:border-[#24365f] dark:bg-[#121f3a]">
                <div className="flex items-center gap-2 border-b border-[#d3deef] pb-4 dark:border-[#24365f]">
                  <Mail className="h-5 w-5 text-[#cf2420] dark:text-[#e5322d]" aria-hidden="true" />
                  <h3 className="font-display text-base font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                    {lang === 'ar' ? 'إرسال بريد عبر Gmail' : 'Envoyer un e-mail via Gmail'}
                  </h3>
                </div>

                <form onSubmit={handleComposeSubmit} className="mt-4 space-y-3">
                  <div>
                    <label
                      htmlFor="gmail-to"
                      className="block text-xs font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                    >
                      {lang === 'ar' ? 'البريد المستلم' : 'Destinataire'}
                    </label>
                    <input
                      id="gmail-to"
                      type="email"
                      dir="ltr"
                      required
                      value={emailTo}
                      onChange={(e) => setEmailTo(e.target.value)}
                      placeholder="client@example.dz"
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3 py-2 text-xs text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="gmail-subject"
                      className="block text-xs font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                    >
                      {lang === 'ar' ? 'الموضوع' : 'Objet'}
                    </label>
                    <input
                      id="gmail-subject"
                      type="text"
                      required
                      value={emailSubject}
                      onChange={(e) => setEmailSubject(e.target.value)}
                      placeholder={
                        lang === 'ar'
                          ? 'تأكيد طلب الخدمة — IHM SOLUTIONS'
                          : 'Confirmation de demande — IHM SOLUTIONS'
                      }
                      className="mt-1 min-h-[42px] w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3 py-2 text-xs text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="gmail-body"
                      className="block text-xs font-semibold text-[#0d1a33] dark:text-[#eaf0fb]"
                    >
                      {lang === 'ar' ? 'نص الرسالة' : 'Message'}
                    </label>
                    <textarea
                      id="gmail-body"
                      rows={4}
                      required
                      value={emailBody}
                      onChange={(e) => setEmailBody(e.target.value)}
                      placeholder={
                        lang === 'ar'
                          ? 'السلام عليكم، نؤكد لكم متابعة طلبكم...'
                          : 'Bonjour, nous confirmons la prise en charge...'
                      }
                      className="mt-1 w-full rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3 py-2 text-xs text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
                    />
                  </div>
                  <button
                    type="submit"
                    className="inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#cf2420] px-4 py-2 text-xs font-semibold text-white hover:bg-[#b51d1a] dark:bg-[#e5322d]"
                  >
                    <Send className="h-3.5 w-3.5" aria-hidden="true" />
                    <span>
                      {lang === 'ar' ? 'مراجعة وإرسال عبر Gmail' : 'Vérifier et envoyer'}
                    </span>
                  </button>
                </form>
              </div>

              <div className="rounded-2xl border border-[#d3deef] bg-white p-6 dark:border-[#24365f] dark:bg-[#121f3a]">
                <h3 className="font-display text-base font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                  {lang === 'ar' ? 'أحدث رسائل Gmail' : 'Messages Gmail récents'}
                </h3>
                {gmailMessages.length === 0 ? (
                  <p className="mt-3 text-xs text-[#4a5d80] dark:text-[#9db0d0]">
                    {lang === 'ar' ? 'لا توجد رسائل للعرض.' : 'Aucun message à afficher.'}
                  </p>
                ) : (
                  <ul className="mt-3 divide-y divide-[#d3deef] dark:divide-[#24365f]">
                    {gmailMessages.map((msg) => (
                      <li key={msg.id} className="py-3 first:pt-0 last:pb-0">
                        <p className="text-xs font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                          {msg.subject}
                        </p>
                        <p className="mt-0.5 text-[11px] font-medium text-[#1a63d8] dark:text-[#4a93ff]">
                          {msg.from}
                        </p>
                        <p className="mt-1 line-clamp-2 text-[11px] text-[#4a5d80] dark:text-[#9db0d0]">
                          {msg.snippet}
                        </p>
                      </li>
                    ))}
                  </ul>
                )}
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
