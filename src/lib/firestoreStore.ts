import {
  collection,
  deleteDoc,
  deleteField,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  Timestamp,
  updateDoc,
  where,
  writeBatch,
} from 'firebase/firestore';
import { db, handleFirestoreError, OperationType } from './firebase';

export const VALID_SERVICE_IDS = new Set([
  'interior',
  'plumbing',
  'electricity',
  'transport',
  'cleaning',
  'security',
  'construction',
  'events',
]);

export interface ServiceRequestRecord {
  ref: string;
  fullName: string;
  phone: string;
  email: string;
  clientType: 'individual' | 'business';
  serviceId: string;
  commune: string;
  urgency: 'urgent' | '24h' | 'scheduled';
  details: string;
  status: 'received' | 'assigned' | 'completed';
  createdAt: string;
  updatedAt?: string;
  claimedByWorkerUid?: string;
  claimedByWorkerName?: string;
  claimedByWorkerPhone?: string;
  claimedAt?: string;
}

export interface RequestStatusRecord {
  ref: string;
  serviceId: string;
  commune: string;
  urgency: 'urgent' | '24h' | 'scheduled';
  clientType: 'individual' | 'business';
  status: 'received' | 'assigned' | 'completed';
  createdAt: string;
}

export interface WorkerProfileRecord {
  uid: string;
  email: string;
  fullName: string;
  phone: string;
  tradeId: string;
  commune: string;
  yearsExperience: number;
  bio: string;
  status: 'active' | 'suspended';
  createdAt: string;
}

export interface WorkerLeadRecord {
  ref: string;
  serviceId: string;
  commune: string;
  urgency: 'urgent' | '24h' | 'scheduled';
  clientType: 'individual' | 'business';
  details: string;
  status: 'received' | 'assigned' | 'completed';
  createdAt: string;
  claimedByMe: boolean;
  claimedByOther: boolean;
  claimedAt: string | null;
  clientName: string | null;
  phone: string;
  phoneUnlocked: boolean;
}

export interface ReviewRecordItem {
  id: string;
  clientName: string;
  serviceId: string;
  rating: number;
  comment: string;
  referenceCode: string;
  createdAt: string;
}

export interface VisitEventRecordItem {
  id: string;
  path: string;
  lang: 'ar' | 'fr';
  source: string;
  referrerHost: string;
  deviceType: 'Android' | 'iPhone/iPad' | 'Desktop' | 'Other';
  browser: string;
  createdAt: string;
}

export interface AdminAnalyticsPayload {
  totalVisits: number;
  todayVisits: number;
  last7DaysVisits: number;
  languages: { ar: number; fr: number };
  dailyTrend: Array<{ date: string; visits: number; requests: number }>;
  sources: Array<{ name: string; count: number }>;
  devices: Array<{ name: string; count: number }>;
  browsers: Array<{ name: string; count: number }>;
  topServices: Array<{ serviceId: string; count: number }>;
  requestsSummary: {
    total: number;
    received: number;
    assigned: number;
    completed: number;
    urgent: number;
  };
  reviewsSummary: {
    total: number;
    averageRating: number;
  };
  recentVisits: VisitEventRecordItem[];
}

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function toIsoString(val: unknown): string {
  if (val instanceof Timestamp) {
    return val.toDate().toISOString();
  }
  if (val && typeof val === 'object' && 'toDate' in val && typeof (val as { toDate: () => Date }).toDate === 'function') {
    return (val as { toDate: () => Date }).toDate().toISOString();
  }
  if (typeof val === 'string' && val) return val;
  return new Date().toISOString();
}

export function maskPhoneNumber(phone: string): string {
  const clean = phone.trim();
  if (clean.length <= 4) return '••••';
  return `${clean.slice(0, 4)} •• •• ${clean.slice(-2)}`;
}

function generateRequestRef(): string {
  const year = new Date().getFullYear();
  const timePart = String(Date.now()).slice(-4);
  const randPart = String(Math.floor(100 + Math.random() * 899));
  return `IHM-${year}-${timePart}${randPart}`;
}

export async function createServiceRequest(input: {
  fullName: string;
  phone: string;
  email: string;
  clientType: 'individual' | 'business';
  serviceId: string;
  commune: string;
  urgency: 'urgent' | '24h' | 'scheduled';
  details: string;
}): Promise<RequestStatusRecord> {
  const ref = generateRequestRef();
  const fullName = sanitizeText(input.fullName, 120);
  const phone = sanitizeText(input.phone, 32);
  const email = sanitizeText(input.email, 120);
  const clientType = input.clientType === 'business' ? 'business' : 'individual';
  const serviceId = VALID_SERVICE_IDS.has(input.serviceId) ? input.serviceId : 'interior';
  const commune = sanitizeText(input.commune, 100) || 'Kouba, Alger';
  const urgency =
    input.urgency === 'urgent' || input.urgency === 'scheduled' ? input.urgency : '24h';
  const details = sanitizeText(input.details, 1000);
  const maskedPhone = maskPhoneNumber(phone).slice(0, 32);

  if (fullName.length < 2) throw new Error('INVALID_NAME');
  const digits = phone.replace(/[\s\-().+]/g, '');
  if (digits.length < 9 || digits.length > 15 || !/^\d+$/.test(digits)) {
    throw new Error('INVALID_PHONE');
  }
  if (email && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) {
    throw new Error('INVALID_EMAIL');
  }
  if (details.length < 6) throw new Error('INVALID_DETAILS');

  const batch = writeBatch(db);
  const requestDocRef = doc(db, 'requests', ref);
  const statusDocRef = doc(db, 'requestStatus', ref);
  const previewDocRef = doc(db, 'leadPreviews', ref);

  batch.set(requestDocRef, {
    ref,
    fullName,
    phone,
    email,
    clientType,
    serviceId,
    commune,
    urgency,
    details,
    status: 'received',
    claimedByWorkerUid: '',
    claimedByWorkerName: '',
    claimedByWorkerPhone: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(statusDocRef, {
    ref,
    serviceId,
    commune,
    urgency,
    clientType,
    status: 'received',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.set(previewDocRef, {
    ref,
    serviceId,
    commune,
    urgency,
    clientType,
    details,
    maskedPhone,
    status: 'received',
    claimedByWorkerUid: '',
    createdAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, `requests/${ref}`);
  }

  // Non-blocking optional server webhook/Telegram alert
  void fetch('/api/notify-request', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({
      ref,
      fullName,
      phone,
      email,
      clientType,
      serviceId,
      commune,
      urgency,
      details,
    }),
  }).catch(() => {
    // Ignore optional webhook failure
  });

  return {
    ref,
    serviceId,
    commune,
    urgency,
    clientType,
    status: 'received',
    createdAt: new Date().toISOString(),
  };
}

export async function lookupRequestStatus(refRaw: string): Promise<RequestStatusRecord | null> {
  const ref = sanitizeText(refRaw, 40).toUpperCase();
  if (!ref || !/^[a-zA-Z0-9_\-]+$/.test(ref)) return null;
  const path = `requestStatus/${ref}`;
  try {
    const snap = await getDoc(doc(db, 'requestStatus', ref));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      ref: String(data.ref ?? ref),
      serviceId: String(data.serviceId ?? 'interior'),
      commune: String(data.commune ?? ''),
      urgency: (data.urgency === 'urgent' || data.urgency === 'scheduled'
        ? data.urgency
        : '24h') as RequestStatusRecord['urgency'],
      clientType: data.clientType === 'business' ? 'business' : 'individual',
      status: (data.status === 'assigned' || data.status === 'completed'
        ? data.status
        : 'received') as RequestStatusRecord['status'],
      createdAt: toIsoString(data.createdAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function fetchPublicReviews(maxItems = 12): Promise<ReviewRecordItem[]> {
  const path = 'reviews';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(maxItems));
    const snap = await getDocs(q);
    return snap.docs.map((d) => {
      const data = d.data();
      return {
        id: d.id,
        clientName: String(data.clientName ?? ''),
        serviceId: String(data.serviceId ?? 'interior'),
        rating: Number(data.rating ?? 5),
        comment: String(data.comment ?? ''),
        referenceCode: String(data.referenceCode ?? ''),
        createdAt: toIsoString(data.createdAt),
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createReview(input: {
  clientName: string;
  serviceId: string;
  rating: number;
  comment: string;
  referenceCode: string;
}): Promise<ReviewRecordItem> {
  const clientName = sanitizeText(input.clientName, 80);
  const serviceId = VALID_SERVICE_IDS.has(input.serviceId) ? input.serviceId : 'interior';
  const rating = Math.round(Number(input.rating));
  const comment = sanitizeText(input.comment, 600);
  const referenceCode = sanitizeText(input.referenceCode, 40).toUpperCase();

  if (clientName.length < 2) throw new Error('INVALID_NAME');
  if (!Number.isInteger(rating) || rating < 1 || rating > 5) throw new Error('INVALID_RATING');
  if (comment.length < 4) throw new Error('INVALID_COMMENT');

  const id = `REV-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`;
  const path = `reviews/${id}`;
  try {
    await setDoc(doc(db, 'reviews', id), {
      clientName,
      serviceId,
      rating,
      comment,
      referenceCode,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    id,
    clientName,
    serviceId,
    rating,
    comment,
    referenceCode,
    createdAt: new Date().toISOString(),
  };
}

function parseVisitSource(
  referrerRaw: string,
  utmSourceRaw: string,
  currentHostRaw: string
): { source: string; referrerHost: string } {
  const utm = utmSourceRaw.trim().toLowerCase().slice(0, 60);
  if (utm) {
    if (utm.includes('insta') || utm === 'ig') return { source: 'Instagram', referrerHost: utm };
    if (utm.includes('fb') || utm.includes('facebook')) return { source: 'Facebook', referrerHost: utm };
    if (utm.includes('wa') || utm.includes('whatsapp')) return { source: 'WhatsApp', referrerHost: utm };
    if (utm.includes('google')) return { source: 'Google', referrerHost: utm };
    if (utm.includes('tiktok')) return { source: 'TikTok', referrerHost: utm };
    return { source: utm, referrerHost: utm };
  }

  if (!referrerRaw) {
    return { source: 'Direct', referrerHost: '' };
  }

  try {
    const parsed = new URL(referrerRaw);
    const host = parsed.hostname.toLowerCase().replace(/^www\./, '').slice(0, 120);
    const currentHost = currentHostRaw.toLowerCase().split(':')[0].replace(/^www\./, '');
    if (!host || (currentHost && host === currentHost)) {
      return { source: 'Direct', referrerHost: '' };
    }
    if (host.includes('instagram.com')) return { source: 'Instagram', referrerHost: host };
    if (host.includes('facebook.com') || host === 'fb.com') {
      return { source: 'Facebook', referrerHost: host };
    }
    if (host.includes('google.')) return { source: 'Google', referrerHost: host };
    if (host.includes('whatsapp.com') || host === 'wa.me') {
      return { source: 'WhatsApp', referrerHost: host };
    }
    if (host.includes('tiktok.com')) return { source: 'TikTok', referrerHost: host };
    if (host === 't.co' || host.includes('x.com') || host.includes('twitter.com')) {
      return { source: 'X / Twitter', referrerHost: host };
    }
    return { source: host.slice(0, 60), referrerHost: host };
  } catch {
    return { source: 'Direct', referrerHost: '' };
  }
}

function parseDeviceInfo(uaRaw: string): {
  deviceType: VisitEventRecordItem['deviceType'];
  browser: string;
} {
  const ua = uaRaw || '';
  let deviceType: VisitEventRecordItem['deviceType'] = 'Other';
  if (/android/i.test(ua)) {
    deviceType = 'Android';
  } else if (/iphone|ipad|ipod/i.test(ua)) {
    deviceType = 'iPhone/iPad';
  } else if (/windows|macintosh|linux|x11/i.test(ua)) {
    deviceType = 'Desktop';
  }

  let browser = 'Other';
  if (/instagram/i.test(ua)) {
    browser = 'Instagram App';
  } else if (/fban|fbav/i.test(ua)) {
    browser = 'Facebook App';
  } else if (/whatsapp/i.test(ua)) {
    browser = 'WhatsApp';
  } else if (/samsungbrowser/i.test(ua)) {
    browser = 'Samsung Internet';
  } else if (/edg/i.test(ua)) {
    browser = 'Edge';
  } else if (/firefox|fxios/i.test(ua)) {
    browser = 'Firefox';
  } else if (/chrome|crios/i.test(ua)) {
    browser = 'Chrome';
  } else if (/safari/i.test(ua)) {
    browser = 'Safari';
  }

  return { deviceType, browser };
}

export async function logVisitEvent(input: {
  path: string;
  lang: 'ar' | 'fr';
  referrer: string;
  utmSource: string;
}): Promise<void> {
  const reqPath = sanitizeText(input.path, 120) || '/';
  if (reqPath.includes('#admin')) return;
  const lang = input.lang === 'fr' ? 'fr' : 'ar';
  const currentHost = typeof window !== 'undefined' ? window.location.host : '';
  const { source, referrerHost } = parseVisitSource(input.referrer, input.utmSource, currentHost);
  const ua = typeof navigator !== 'undefined' ? navigator.userAgent : '';
  const { deviceType, browser } = parseDeviceInfo(ua);

  const id = `VIS-${Date.now()}-${Math.floor(100 + Math.random() * 899)}`;
  try {
    await setDoc(doc(db, 'visits', id), {
      path: reqPath,
      lang,
      source: sanitizeText(source, 60) || 'Direct',
      referrerHost: sanitizeText(referrerHost, 120),
      deviceType,
      browser: sanitizeText(browser, 40) || 'Other',
      createdAt: serverTimestamp(),
    });
  } catch {
    // Do not interrupt browsing on analytics errors
  }
}

export async function getWorkerProfile(uid: string): Promise<WorkerProfileRecord | null> {
  const path = `workers/${uid}`;
  try {
    const snap = await getDoc(doc(db, 'workers', uid));
    if (!snap.exists()) return null;
    const data = snap.data();
    return {
      uid: String(data.uid ?? uid),
      email: String(data.email ?? ''),
      fullName: String(data.fullName ?? ''),
      phone: String(data.phone ?? ''),
      tradeId: String(data.tradeId ?? 'plumbing'),
      commune: String(data.commune ?? 'Kouba, Alger'),
      yearsExperience: Number(data.yearsExperience ?? 0),
      bio: String(data.bio ?? ''),
      status: data.status === 'suspended' ? 'suspended' : 'active',
      createdAt: toIsoString(data.createdAt),
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function registerWorkerProfile(
  uid: string,
  email: string,
  input: {
    fullName: string;
    phone: string;
    tradeId: string;
    commune: string;
    yearsExperience: number;
    bio: string;
  }
): Promise<WorkerProfileRecord> {
  const fullName = sanitizeText(input.fullName, 100);
  const phone = sanitizeText(input.phone, 32);
  const tradeId = VALID_SERVICE_IDS.has(input.tradeId) ? input.tradeId : '';
  const commune = sanitizeText(input.commune, 100) || 'Kouba, Alger';
  const yearsExperience = Math.max(0, Math.min(60, Math.round(Number(input.yearsExperience) || 0)));
  const bio = sanitizeText(input.bio, 300);
  const safeEmail = sanitizeText(email, 120);

  if (fullName.length < 2) throw new Error('INVALID_NAME');
  const digits = phone.replace(/[\s\-().+]/g, '');
  if (digits.length < 9 || digits.length > 15 || !/^\d+$/.test(digits)) {
    throw new Error('INVALID_PHONE');
  }
  if (!tradeId) throw new Error('INVALID_TRADE');

  const path = `workers/${uid}`;
  try {
    await setDoc(doc(db, 'workers', uid), {
      uid,
      email: safeEmail,
      fullName,
      phone,
      tradeId,
      commune,
      yearsExperience,
      bio,
      status: 'active',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }

  return {
    uid,
    email: safeEmail,
    fullName,
    phone,
    tradeId,
    commune,
    yearsExperience,
    bio,
    status: 'active',
    createdAt: new Date().toISOString(),
  };
}

export async function fetchWorkerLeads(workerUid: string): Promise<WorkerLeadRecord[]> {
  let openSnap;
  let claimedSnap;
  try {
    openSnap = await getDocs(
      query(collection(db, 'leadPreviews'), where('claimedByWorkerUid', '==', ''))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'leadPreviews');
  }

  try {
    claimedSnap = await getDocs(
      query(collection(db, 'requests'), where('claimedByWorkerUid', '==', workerUid))
    );
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, 'requests');
  }

  const byRef = new Map<string, WorkerLeadRecord>();

  for (const d of openSnap.docs) {
    const data = d.data();
    const ref = String(data.ref ?? d.id);
    byRef.set(ref, {
      ref,
      serviceId: String(data.serviceId ?? 'interior'),
      commune: String(data.commune ?? ''),
      urgency: (data.urgency === 'urgent' || data.urgency === 'scheduled'
        ? data.urgency
        : '24h') as WorkerLeadRecord['urgency'],
      clientType: data.clientType === 'business' ? 'business' : 'individual',
      details: String(data.details ?? ''),
      status: (data.status === 'assigned' || data.status === 'completed'
        ? data.status
        : 'received') as WorkerLeadRecord['status'],
      createdAt: toIsoString(data.createdAt),
      claimedByMe: false,
      claimedByOther: false,
      claimedAt: null,
      clientName: null,
      phone: String(data.maskedPhone ?? '••••'),
      phoneUnlocked: false,
    });
  }

  for (const d of claimedSnap.docs) {
    const data = d.data();
    const ref = String(data.ref ?? d.id);
    byRef.set(ref, {
      ref,
      serviceId: String(data.serviceId ?? 'interior'),
      commune: String(data.commune ?? ''),
      urgency: (data.urgency === 'urgent' || data.urgency === 'scheduled'
        ? data.urgency
        : '24h') as WorkerLeadRecord['urgency'],
      clientType: data.clientType === 'business' ? 'business' : 'individual',
      details: String(data.details ?? ''),
      status: (data.status === 'assigned' || data.status === 'completed'
        ? data.status
        : 'assigned') as WorkerLeadRecord['status'],
      createdAt: toIsoString(data.createdAt),
      claimedByMe: true,
      claimedByOther: false,
      claimedAt: data.claimedAt ? toIsoString(data.claimedAt) : null,
      clientName: String(data.fullName ?? ''),
      phone: String(data.phone ?? ''),
      phoneUnlocked: true,
    });
  }

  return Array.from(byRef.values()).sort(
    (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
  );
}

export async function claimLeadForWorker(
  refRaw: string,
  worker: WorkerProfileRecord
): Promise<WorkerLeadRecord> {
  const ref = sanitizeText(refRaw, 40).toUpperCase();
  const previewRef = doc(db, 'leadPreviews', ref);
  const requestRef = doc(db, 'requests', ref);
  const statusRef = doc(db, 'requestStatus', ref);

  let previewSnap;
  try {
    previewSnap = await getDoc(previewRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `leadPreviews/${ref}`);
  }

  if (!previewSnap.exists()) {
    throw new Error('NOT_FOUND');
  }
  const previewData = previewSnap.data();
  if (previewData.claimedByWorkerUid && previewData.claimedByWorkerUid !== worker.uid) {
    throw new Error('ALREADY_CLAIMED');
  }

  const currentStatus =
    previewData.status === 'assigned' || previewData.status === 'completed'
      ? previewData.status
      : 'received';
  const nextStatus = currentStatus === 'received' ? 'assigned' : currentStatus;

  const batch = writeBatch(db);
  batch.update(requestRef, {
    status: nextStatus,
    claimedByWorkerUid: worker.uid,
    claimedByWorkerName: sanitizeText(worker.fullName, 100),
    claimedByWorkerPhone: sanitizeText(worker.phone, 32),
    claimedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  batch.update(previewRef, {
    status: nextStatus,
    claimedByWorkerUid: worker.uid,
    claimedAt: serverTimestamp(),
    updatedAt: serverTimestamp(),
  });

  if (currentStatus === 'received') {
    batch.update(statusRef, {
      status: 'assigned',
      updatedAt: serverTimestamp(),
    });
  }

  try {
    await batch.commit();
  } catch (error) {
    if (error instanceof Error && error.message.toLowerCase().includes('permission')) {
      // Check if another worker claimed it concurrently
      const recheck = await getDoc(previewRef).catch(() => null);
      if (recheck && !recheck.exists()) throw new Error('NOT_FOUND');
      if (recheck && recheck.exists() && recheck.data().claimedByWorkerUid) {
        throw new Error('ALREADY_CLAIMED');
      }
    }
    handleFirestoreError(error, OperationType.UPDATE, `requests/${ref}`);
  }

  let fullSnap;
  try {
    fullSnap = await getDoc(requestRef);
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, `requests/${ref}`);
  }
  const fullData = fullSnap.data() ?? {};

  return {
    ref,
    serviceId: String(fullData.serviceId ?? previewData.serviceId ?? 'interior'),
    commune: String(fullData.commune ?? previewData.commune ?? ''),
    urgency: (fullData.urgency === 'urgent' || fullData.urgency === 'scheduled'
      ? fullData.urgency
      : '24h') as WorkerLeadRecord['urgency'],
    clientType: fullData.clientType === 'business' ? 'business' : 'individual',
    details: String(fullData.details ?? previewData.details ?? ''),
    status: nextStatus as WorkerLeadRecord['status'],
    createdAt: toIsoString(fullData.createdAt ?? previewData.createdAt),
    claimedByMe: true,
    claimedByOther: false,
    claimedAt: fullData.claimedAt ? toIsoString(fullData.claimedAt) : new Date().toISOString(),
    clientName: String(fullData.fullName ?? ''),
    phone: String(fullData.phone ?? ''),
    phoneUnlocked: true,
  };
}

export async function fetchAdminDashboardData(): Promise<{
  requests: ServiceRequestRecord[];
  reviews: ReviewRecordItem[];
  workers: Array<WorkerProfileRecord & { claimedCount: number }>;
  analytics: AdminAnalyticsPayload;
}> {
  const [reqSnap, revSnap, wrkSnap, visSnap] = await Promise.all([
    getDocs(query(collection(db, 'requests'), orderBy('createdAt', 'desc'))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, 'requests')
    ),
    getDocs(query(collection(db, 'reviews'), orderBy('createdAt', 'desc'))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, 'reviews')
    ),
    getDocs(query(collection(db, 'workers'), orderBy('createdAt', 'desc'))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, 'workers')
    ),
    getDocs(query(collection(db, 'visits'), orderBy('createdAt', 'desc'), limit(1000))).catch((e) =>
      handleFirestoreError(e, OperationType.LIST, 'visits')
    ),
  ]);

  const requests: ServiceRequestRecord[] = reqSnap.docs.map((d) => {
    const data = d.data();
    return {
      ref: String(data.ref ?? d.id),
      fullName: String(data.fullName ?? ''),
      phone: String(data.phone ?? ''),
      email: String(data.email ?? ''),
      clientType: data.clientType === 'business' ? 'business' : 'individual',
      serviceId: String(data.serviceId ?? 'interior'),
      commune: String(data.commune ?? ''),
      urgency: (data.urgency === 'urgent' || data.urgency === 'scheduled'
        ? data.urgency
        : '24h') as ServiceRequestRecord['urgency'],
      details: String(data.details ?? ''),
      status: (data.status === 'assigned' || data.status === 'completed'
        ? data.status
        : 'received') as ServiceRequestRecord['status'],
      createdAt: toIsoString(data.createdAt),
      claimedByWorkerUid: data.claimedByWorkerUid ? String(data.claimedByWorkerUid) : undefined,
      claimedByWorkerName: data.claimedByWorkerName ? String(data.claimedByWorkerName) : undefined,
      claimedByWorkerPhone: data.claimedByWorkerPhone ? String(data.claimedByWorkerPhone) : undefined,
      claimedAt: data.claimedAt ? toIsoString(data.claimedAt) : undefined,
    };
  });

  const reviews: ReviewRecordItem[] = revSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      clientName: String(data.clientName ?? ''),
      serviceId: String(data.serviceId ?? 'interior'),
      rating: Number(data.rating ?? 5),
      comment: String(data.comment ?? ''),
      referenceCode: String(data.referenceCode ?? ''),
      createdAt: toIsoString(data.createdAt),
    };
  });

  const claimedCounts = new Map<string, number>();
  for (const r of requests) {
    if (r.claimedByWorkerUid) {
      claimedCounts.set(r.claimedByWorkerUid, (claimedCounts.get(r.claimedByWorkerUid) ?? 0) + 1);
    }
  }

  const workers = wrkSnap.docs.map((d) => {
    const data = d.data();
    const uid = String(data.uid ?? d.id);
    return {
      uid,
      email: String(data.email ?? ''),
      fullName: String(data.fullName ?? ''),
      phone: String(data.phone ?? ''),
      tradeId: String(data.tradeId ?? 'interior'),
      commune: String(data.commune ?? ''),
      yearsExperience: Number(data.yearsExperience ?? 0),
      bio: String(data.bio ?? ''),
      status: (data.status === 'suspended' ? 'suspended' : 'active') as 'active' | 'suspended',
      createdAt: toIsoString(data.createdAt),
      claimedCount: claimedCounts.get(uid) ?? 0,
    };
  });

  const visits: VisitEventRecordItem[] = visSnap.docs.map((d) => {
    const data = d.data();
    return {
      id: d.id,
      path: String(data.path ?? '/'),
      lang: data.lang === 'fr' ? 'fr' : 'ar',
      source: String(data.source ?? 'Direct'),
      referrerHost: String(data.referrerHost ?? ''),
      deviceType: (['Android', 'iPhone/iPad', 'Desktop', 'Other'].includes(String(data.deviceType))
        ? String(data.deviceType)
        : 'Other') as VisitEventRecordItem['deviceType'],
      browser: String(data.browser ?? 'Other'),
      createdAt: toIsoString(data.createdAt),
    };
  });

  const now = new Date();
  const todayKey = now.toISOString().slice(0, 10);
  const last7DaysKeys: string[] = [];
  for (let i = 6; i >= 0; i -= 1) {
    const d = new Date(now);
    d.setUTCDate(now.getUTCDate() - i);
    last7DaysKeys.push(d.toISOString().slice(0, 10));
  }
  const last7Set = new Set(last7DaysKeys);

  const sourceCounts = new Map<string, number>();
  const deviceCounts = new Map<string, number>();
  const browserCounts = new Map<string, number>();
  const dailyVisitsMap = new Map<string, number>();
  const dailyRequestsMap = new Map<string, number>();

  let todayVisits = 0;
  let last7DaysVisits = 0;
  let arVisits = 0;
  let frVisits = 0;

  for (const v of visits) {
    const day = v.createdAt.slice(0, 10);
    if (day === todayKey) todayVisits += 1;
    if (last7Set.has(day)) {
      last7DaysVisits += 1;
      dailyVisitsMap.set(day, (dailyVisitsMap.get(day) ?? 0) + 1);
    }
    if (v.lang === 'fr') frVisits += 1;
    else arVisits += 1;

    sourceCounts.set(v.source, (sourceCounts.get(v.source) ?? 0) + 1);
    deviceCounts.set(v.deviceType, (deviceCounts.get(v.deviceType) ?? 0) + 1);
    browserCounts.set(v.browser, (browserCounts.get(v.browser) ?? 0) + 1);
  }

  const serviceCounts = new Map<string, number>();
  let receivedCount = 0;
  let assignedCount = 0;
  let completedCount = 0;
  let urgentCount = 0;

  for (const r of requests) {
    const day = r.createdAt.slice(0, 10);
    if (last7Set.has(day)) {
      dailyRequestsMap.set(day, (dailyRequestsMap.get(day) ?? 0) + 1);
    }
    serviceCounts.set(r.serviceId, (serviceCounts.get(r.serviceId) ?? 0) + 1);
    if (r.status === 'received') receivedCount += 1;
    else if (r.status === 'assigned') assignedCount += 1;
    else if (r.status === 'completed') completedCount += 1;
    if (r.urgency === 'urgent') urgentCount += 1;
  }

  const sortEntries = (map: Map<string, number>) =>
    Array.from(map.entries())
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count);

  const ratingTotal = reviews.reduce((sum, rev) => sum + rev.rating, 0);
  const averageRating =
    reviews.length > 0 ? Number((ratingTotal / reviews.length).toFixed(1)) : 0;

  return {
    requests,
    reviews,
    workers,
    analytics: {
      totalVisits: visits.length,
      todayVisits,
      last7DaysVisits,
      languages: { ar: arVisits, fr: frVisits },
      dailyTrend: last7DaysKeys.map((date) => ({
        date,
        visits: dailyVisitsMap.get(date) ?? 0,
        requests: dailyRequestsMap.get(date) ?? 0,
      })),
      sources: sortEntries(sourceCounts),
      devices: sortEntries(deviceCounts),
      browsers: sortEntries(browserCounts),
      topServices: Array.from(serviceCounts.entries())
        .map(([serviceId, count]) => ({ serviceId, count }))
        .sort((a, b) => b.count - a.count),
      requestsSummary: {
        total: requests.length,
        received: receivedCount,
        assigned: assignedCount,
        completed: completedCount,
        urgent: urgentCount,
      },
      reviewsSummary: {
        total: reviews.length,
        averageRating,
      },
      recentVisits: visits.slice(0, 30),
    },
  };
}

export async function adminUpdateRequestStatus(
  refRaw: string,
  nextStatus: 'received' | 'assigned' | 'completed'
): Promise<void> {
  const ref = sanitizeText(refRaw, 40).toUpperCase();
  const batch = writeBatch(db);
  const requestRef = doc(db, 'requests', ref);
  const statusRef = doc(db, 'requestStatus', ref);
  const previewRef = doc(db, 'leadPreviews', ref);

  if (nextStatus === 'received') {
    batch.update(requestRef, {
      status: 'received',
      claimedByWorkerUid: '',
      claimedByWorkerName: '',
      claimedByWorkerPhone: '',
      claimedAt: deleteField(),
      updatedAt: serverTimestamp(),
    });
    batch.update(previewRef, {
      status: 'received',
      claimedByWorkerUid: '',
      claimedAt: deleteField(),
      updatedAt: serverTimestamp(),
    });
  } else {
    batch.update(requestRef, {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
    batch.update(previewRef, {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  }

  batch.update(statusRef, {
    status: nextStatus,
    updatedAt: serverTimestamp(),
  });

  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, `requests/${ref}`);
  }
}

export async function adminDeleteRequest(refRaw: string): Promise<void> {
  const ref = sanitizeText(refRaw, 40).toUpperCase();
  const batch = writeBatch(db);
  batch.delete(doc(db, 'requests', ref));
  batch.delete(doc(db, 'requestStatus', ref));
  batch.delete(doc(db, 'leadPreviews', ref));
  try {
    await batch.commit();
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, `requests/${ref}`);
  }
}

export async function adminUpdateWorkerStatus(
  workerUid: string,
  nextStatus: 'active' | 'suspended'
): Promise<void> {
  const path = `workers/${workerUid}`;
  try {
    await updateDoc(doc(db, 'workers', workerUid), {
      status: nextStatus,
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function adminDeleteWorker(workerUid: string): Promise<void> {
  const path = `workers/${workerUid}`;
  try {
    await deleteDoc(doc(db, 'workers', workerUid));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}
