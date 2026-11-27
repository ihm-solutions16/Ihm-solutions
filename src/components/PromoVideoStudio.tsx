import { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Download,
  Film,
  Pause,
  Play,
  RotateCcw,
} from 'lucide-react';
import { COMPANY, Lang, SERVICES } from '../data/content';

interface PromoVideoStudioProps {
  lang: Lang;
  onClose?: () => void;
}

type AspectMode = '9:16' | '16:9';

const DURATION_SEC = 20.5;

const STUDIO_COPY = {
  ar: {
    back: 'العودة إلى الموقع',
    title: 'استوديو الفيديو الإعلاني القصير',
    subtitle:
      'فيديو تعريفي متحرك يشرح للعملاء خطوات طلب الخدمة عبر الموقع، جاهز للمعاينة والتحميل والنشر على فيسبوك وإنستغرام وتيك توك.',
    aspectLabel: 'أبعاد الفيديو',
    vertical: '9:16 عمودي (Reels / TikTok)',
    landscape: '16:9 أفقي (Facebook / YouTube)',
    videoLangLabel: 'لغة الفيديو',
    play: 'تشغيل المعاينة',
    pause: 'إيقاف مؤقت',
    restart: 'إعادة من البداية',
    exportBtn: 'تسجيل وتحميل الفيديو',
    recording: 'جاري تسجيل الفيديو...',
    unsupported: 'متصفحك الحالي لا يدعم تصدير الفيديو المباشر؛ جرب متصفح Chrome أو Edge على الحاسوب.',
    scenes: [
      '01. الشعار والرسالة',
      '02. تصفح الـ 8 خدمات',
      '03. تقديم الطلب',
      '04. التتبع والواتساب',
      '05. أرقام التواصل',
    ],
  },
  fr: {
    back: 'Retour au site',
    title: 'Studio Vidéo Promotionnelle',
    subtitle:
      'Vidéo animée expliquant étape par étape comment commander un service sur le site, prête à télécharger pour Facebook, Instagram Reels et TikTok.',
    aspectLabel: 'Format vidéo',
    vertical: '9:16 Vertical (Reels / TikTok)',
    landscape: '16:9 Paysage (Facebook / YouTube)',
    videoLangLabel: 'Langue de la vidéo',
    play: 'Lire l’aperçu',
    pause: 'Pause',
    restart: 'Recommencer',
    exportBtn: 'Enregistrer et télécharger',
    recording: 'Enregistrement en cours...',
    unsupported:
      'Votre navigateur ne prend pas en charge l’exportation vidéo directe. Utilisez Chrome ou Edge sur ordinateur.',
    scenes: [
      '01. Identité & Accroche',
      '02. Les 8 métiers',
      '03. Demande en ligne',
      '04. Suivi & WhatsApp',
      '05. Appel à l’action',
    ],
  },
} as const;

function easeOutCubic(x: number): number {
  return 1 - Math.pow(1 - Math.min(1, Math.max(0, x)), 3);
}

function clamp01(x: number): number {
  return Math.min(1, Math.max(0, x));
}

function drawRoundedRect(
  ctx: CanvasRenderingContext2D,
  x: number,
  y: number,
  w: number,
  h: number,
  r: number
) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
}

function drawWrappedText(
  ctx: CanvasRenderingContext2D,
  text: string,
  x: number,
  y: number,
  maxWidth: number,
  lineHeight: number
) {
  const words = text.split(' ');
  let line = '';
  let currentY = y;
  for (let i = 0; i < words.length; i++) {
    const testLine = line ? `${line} ${words[i]}` : words[i];
    const metrics = ctx.measureText(testLine);
    if (metrics.width > maxWidth && line) {
      ctx.fillText(line, x, currentY);
      line = words[i];
      currentY += lineHeight;
    } else {
      line = testLine;
    }
  }
  if (line) {
    ctx.fillText(line, x, currentY);
  }
}

export function PromoVideoStudio({ lang, onClose }: PromoVideoStudioProps) {
  const copy = STUDIO_COPY[lang];
  const [aspect, setAspect] = useState<AspectMode>('9:16');
  const [videoLang, setVideoLang] = useState<Lang>(lang);
  const [isPlaying, setIsPlaying] = useState(true);
  const [currentTime, setCurrentTime] = useState(0);
  const [isRecording, setIsRecording] = useState(false);
  const [recordError, setRecordError] = useState<string | null>(null);

  const canvasRef = useRef<HTMLCanvasElement | null>(null);
  const logoImgRef = useRef<HTMLImageElement | null>(null);
  const timeRef = useRef(0);
  const playingRef = useRef(true);
  const recordingRef = useRef(false);

  const width = aspect === '9:16' ? 720 : 1280;
  const height = aspect === '9:16' ? 1280 : 720;

  useEffect(() => {
    const img = new Image();
    img.src = '/assets/ihm-logo.jpg';
    img.onload = () => {
      logoImgRef.current = img;
    };
  }, []);

  useEffect(() => {
    playingRef.current = isPlaying;
  }, [isPlaying]);

  function renderFrame(t: number) {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const W = canvas.width;
    const H = canvas.height;
    const isPortrait = H > W;
    const isAr = videoLang === 'ar';
    const fontFamily = isAr ? 'Cairo, sans-serif' : '"Plus Jakarta Sans", sans-serif';
    const monoFamily = '"JetBrains Mono", monospace';

    ctx.save();
    ctx.direction = isAr ? 'rtl' : 'ltr';

    // Background navy + subtle blueprint grid
    ctx.fillStyle = '#0b1426';
    ctx.fillRect(0, 0, W, H);

    const glow = ctx.createRadialGradient(W * 0.8, H * 0.1, 20, W * 0.8, H * 0.1, W * 0.85);
    glow.addColorStop(0, 'rgba(74, 147, 255, 0.22)');
    glow.addColorStop(1, 'rgba(11, 20, 38, 0)');
    ctx.fillStyle = glow;
    ctx.fillRect(0, 0, W, H);

    ctx.strokeStyle = 'rgba(36, 54, 95, 0.55)';
    ctx.lineWidth = 1;
    for (let y = 0; y < H; y += 64) {
      ctx.beginPath();
      ctx.moveTo(0, y);
      ctx.lineTo(W, y);
      ctx.stroke();
    }

    // Top persistent brand strip
    const padX = isPortrait ? 48 : 72;
    ctx.textAlign = 'left';
    ctx.direction = 'ltr';
    ctx.fillStyle = '#eaf0fb';
    ctx.font = `800 ${isPortrait ? 28 : 26}px "Plus Jakarta Sans", sans-serif`;
    ctx.fillText('IHM', padX, 58);
    const ihmWidth = ctx.measureText('IHM ').width;
    ctx.fillStyle = '#4a93ff';
    ctx.fillText('SOLUTIONS', padX + ihmWidth, 58);

    ctx.textAlign = 'right';
    ctx.fillStyle = '#9db0d0';
    ctx.font = `600 ${isPortrait ? 20 : 18}px ${monoFamily}`;
    ctx.fillText('0774 61 73 89', W - padX, 58);

    ctx.strokeStyle = '#24365f';
    ctx.beginPath();
    ctx.moveTo(padX, 82);
    ctx.lineTo(W - padX, 82);
    ctx.stroke();

    ctx.direction = isAr ? 'rtl' : 'ltr';

    // Determine scene
    // S1: 0 - 4.0
    // S2: 4.0 - 8.5
    // S3: 8.5 - 13.0
    // S4: 13.0 - 17.0
    // S5: 17.0 - 20.5

    if (t < 4.0) {
      const p = easeOutCubic(t / 0.8);
      ctx.globalAlpha = clamp01(t < 3.6 ? p : (4.0 - t) / 0.4);

      const centerX = W / 2;
      const logoSize = isPortrait ? 310 : 250;
      const logoY = isPortrait ? H * 0.19 : H * 0.22;

      if (logoImgRef.current) {
        ctx.save();
        drawRoundedRect(ctx, centerX - logoSize / 2, logoY, logoSize, logoSize, 28);
        ctx.clip();
        ctx.drawImage(logoImgRef.current, centerX - logoSize / 2, logoY, logoSize, logoSize);
        ctx.restore();

        ctx.strokeStyle = '#24365f';
        ctx.lineWidth = 3;
        drawRoundedRect(ctx, centerX - logoSize / 2, logoY, logoSize, logoSize, 28);
        ctx.stroke();
      }

      ctx.textAlign = 'center';
      const textTop = logoY + logoSize + (isPortrait ? 72 : 48);

      ctx.fillStyle = '#4a93ff';
      ctx.font = `700 ${isPortrait ? 24 : 20}px ${fontFamily}`;
      ctx.fillText(
        isAr ? 'خدمات للمنازل والمؤسسات · القبة، الجزائر' : 'Services à domicile & entreprises · Kouba, Alger',
        centerX,
        textTop
      );

      ctx.fillStyle = '#eaf0fb';
      ctx.font = `800 ${isPortrait ? 54 : 52}px ${fontFamily}`;
      ctx.fillText(
        isAr ? 'مكالمة هاتفية واحدة' : 'Un seul coup de fil',
        centerX,
        textTop + (isPortrait ? 82 : 68)
      );

      ctx.fillStyle = '#e5322d';
      ctx.fillText(
        isAr ? 'تكفي.' : 'suffit.',
        centerX,
        textTop + (isPortrait ? 150 : 128)
      );

      ctx.fillStyle = '#9db0d0';
      ctx.font = `600 ${isPortrait ? 26 : 22}px ${fontFamily}`;
      ctx.fillText(
        isAr ? 'كيف تطلب خدمتك عبر موقعنا في ثوانٍ؟' : 'Comment commander sur notre site en 3 étapes ?',
        centerX,
        textTop + (isPortrait ? 230 : 192)
      );
    } else if (t < 8.5) {
      const local = t - 4.0;
      const alpha = clamp01(local < 0.4 ? local / 0.4 : local > 4.1 ? (4.5 - local) / 0.4 : 1);
      ctx.globalAlpha = alpha;

      ctx.textAlign = 'center';
      ctx.fillStyle = '#4a93ff';
      ctx.font = `700 ${isPortrait ? 24 : 20}px ${fontFamily}`;
      ctx.fillText(isAr ? 'الخطوة 01' : 'ÉTAPE 01', W / 2, 145);

      ctx.fillStyle = '#eaf0fb';
      ctx.font = `800 ${isPortrait ? 44 : 40}px ${fontFamily}`;
      ctx.fillText(
        isAr ? 'اختر مجالك من بين 8 خدمات' : 'Choisissez parmi 8 métiers',
        W / 2,
        205
      );

      const cols = isPortrait ? 2 : 4;
      const cardGap = 18;
      const gridW = W - padX * 2;
      const cardW = (gridW - cardGap * (cols - 1)) / cols;
      const cardH = isPortrait ? 140 : 150;
      const startY = isPortrait ? 270 : 285;
      const displayServices = SERVICES.slice(0, 8);
      const activeIdx = Math.min(displayServices.length - 1, Math.floor(local / 0.55));

      displayServices.forEach((svc, idx) => {
        const col = idx % cols;
        const row = Math.floor(idx / cols);
        const x = padX + col * (cardW + cardGap);
        const y = startY + row * (cardH + cardGap);
        const isHighlighted = idx === activeIdx;

        ctx.fillStyle = isHighlighted ? '#1a2f57' : '#121f3a';
        ctx.strokeStyle = isHighlighted ? '#4a93ff' : '#24365f';
        ctx.lineWidth = isHighlighted ? 3 : 1.5;
        drawRoundedRect(ctx, x, y, cardW, cardH, 16);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = isAr ? 'right' : 'left';
        const tx = isAr ? x + cardW - 22 : x + 22;

        ctx.fillStyle = isHighlighted ? '#4a93ff' : '#9db0d0';
        ctx.font = `700 18px ${monoFamily}`;
        ctx.fillText(svc.num, tx, y + 36);

        ctx.fillStyle = '#eaf0fb';
        ctx.font = `700 ${isPortrait ? 23 : 20}px ${fontFamily}`;
        ctx.fillText(svc.title[videoLang], tx, y + 76);

        ctx.fillStyle = isHighlighted ? '#e5322d' : '#4a93ff';
        ctx.font = `600 17px ${fontFamily}`;
        ctx.fillText(
          isAr ? 'اطلب هذه الخدمة ←' : 'Demander ce service →',
          tx,
          y + cardH - 22
        );
      });
    } else if (t < 13.0) {
      const local = t - 8.5;
      const alpha = clamp01(local < 0.4 ? local / 0.4 : local > 4.1 ? (4.5 - local) / 0.4 : 1);
      ctx.globalAlpha = alpha;

      ctx.textAlign = 'center';
      ctx.fillStyle = '#4a93ff';
      ctx.font = `700 ${isPortrait ? 24 : 20}px ${fontFamily}`;
      ctx.fillText(isAr ? 'الخطوة 02' : 'ÉTAPE 02', W / 2, 145);

      ctx.fillStyle = '#eaf0fb';
      ctx.font = `800 ${isPortrait ? 42 : 38}px ${fontFamily}`;
      ctx.fillText(
        isAr ? 'سجّل طلبك واحصل على رقم متابعة' : 'Envoyez votre demande en ligne',
        W / 2,
        205
      );

      const boxW = Math.min(W - padX * 2, isPortrait ? 620 : 780);
      const boxH = isPortrait ? 680 : 390;
      const boxX = (W - boxW) / 2;
      const boxY = isPortrait ? 275 : 245;

      ctx.fillStyle = '#121f3a';
      ctx.strokeStyle = '#24365f';
      ctx.lineWidth = 2;
      drawRoundedRect(ctx, boxX, boxY, boxW, boxH, 24);
      ctx.fill();
      ctx.stroke();

      const fields = isAr
        ? [
            { label: 'الخدمة المختارة', val: '05 · الأمن والإنذار (كاميرات مراقبة)' },
            { label: 'المنطقة', val: 'القبة، الجزائر العاصمة' },
            { label: 'رقم الهاتف', val: '0774 61 73 89' },
          ]
        : [
            { label: 'Service choisi', val: '05 · Sécurité et alarmes' },
            { label: 'Secteur', val: 'Kouba, Alger' },
            { label: 'Téléphone', val: '0774 61 73 89' },
          ];

      fields.forEach((f, idx) => {
        const fy = boxY + 38 + idx * (isPortrait ? 130 : 88);
        const fW = boxW - 64;
        const fH = isPortrait ? 86 : 64;
        const fx = boxX + 32;

        ctx.textAlign = isAr ? 'right' : 'left';
        const tx = isAr ? fx + fW : fx;
        ctx.fillStyle = '#9db0d0';
        ctx.font = `600 18px ${fontFamily}`;
        ctx.fillText(f.label, tx, fy);

        ctx.fillStyle = '#0b1426';
        ctx.strokeStyle = local > idx * 0.7 ? '#4a93ff' : '#24365f';
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, fx, fy + 14, fW, fH - 18, 12);
        ctx.fill();
        ctx.stroke();

        if (local > idx * 0.7) {
          ctx.fillStyle = '#eaf0fb';
          ctx.font = `600 21px ${fontFamily}`;
          ctx.fillText(f.val, isAr ? fx + fW - 18 : fx + 18, fy + (isPortrait ? 56 : 46));
        }
      });

      // Confirmation badge pop-in after 2.4s
      const btnY = boxY + boxH - (isPortrait ? 170 : 94);
      if (local < 2.3) {
        ctx.fillStyle = '#e5322d';
        drawRoundedRect(ctx, boxX + 32, btnY, boxW - 64, 66, 14);
        ctx.fill();
        ctx.textAlign = 'center';
        ctx.fillStyle = '#ffffff';
        ctx.font = `700 24px ${fontFamily}`;
        ctx.fillText(isAr ? 'إرسال الطلب الآن' : 'Envoyer la demande', W / 2, btnY + 42);
      } else {
        const pop = easeOutCubic((local - 2.3) / 0.5);
        ctx.save();
        ctx.globalAlpha = alpha * pop;
        ctx.fillStyle = 'rgba(22, 163, 74, 0.16)';
        ctx.strokeStyle = '#4ade80';
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, boxX + 32, btnY - 12, boxW - 64, isPortrait ? 120 : 82, 16);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = 'center';
        ctx.fillStyle = '#4ade80';
        ctx.font = `700 22px ${fontFamily}`;
        ctx.fillText(
          isAr ? '✓ تم تسجيل طلبك بنجاح!' : '✓ Demande enregistrée avec succès !',
          W / 2,
          btnY + 24
        );
        ctx.fillStyle = '#eaf0fb';
        ctx.font = `700 26px ${monoFamily}`;
        ctx.fillText('REF: IHM-2026-1042', W / 2, btnY + (isPortrait ? 72 : 58));
        ctx.restore();
      }
    } else if (t < 17.0) {
      const local = t - 13.0;
      const alpha = clamp01(local < 0.4 ? local / 0.4 : local > 3.6 ? (4.0 - local) / 0.4 : 1);
      ctx.globalAlpha = alpha;

      ctx.textAlign = 'center';
      ctx.fillStyle = '#4a93ff';
      ctx.font = `700 ${isPortrait ? 24 : 20}px ${fontFamily}`;
      ctx.fillText(isAr ? 'الخطوة 03 · المتابعة والجودة' : 'ÉTAPE 03 · SUIVI & QUALITÉ', W / 2, 145);

      ctx.fillStyle = '#eaf0fb';
      ctx.font = `800 ${isPortrait ? 42 : 38}px ${fontFamily}`;
      ctx.fillText(
        isAr ? 'تدخّل سريع وتقييم مباشر' : 'Intervention rapide & suivi direct',
        W / 2,
        205
      );

      const cards = isAr
        ? [
            {
              title: '1. إرسال مختص مؤهّل',
              desc: 'نوجّه إليك شريكًا ذا خبرة في القبة والعاصمة دون تأخير.',
              accent: '#4a93ff',
            },
            {
              title: '2. تأكيد وتواصل عبر واتساب',
              desc: 'زر واتساب العائم يوصلك بنا مباشرة في أي وقت.',
              accent: '#4ade80',
            },
            {
              title: '3. تقييمك بعد انتهاء الخدمة',
              desc: 'تقيم الخدمة مباشرة من 5 نجوم لضمان أعلى جودة.',
              accent: '#e5322d',
            },
          ]
        : [
            {
              title: '1. Prestataire expérimenté envoyé',
              desc: 'Un professionnel qualifié intervient rapidement à Kouba et Alger.',
              accent: '#4a93ff',
            },
            {
              title: '2. Confirmation directe WhatsApp',
              desc: 'Écrivez-nous en 1 clic via le bouton WhatsApp du site.',
              accent: '#4ade80',
            },
            {
              title: '3. Vous évaluez la prestation',
              desc: 'Notez directement le prestataire pour garantir votre satisfaction.',
              accent: '#e5322d',
            },
          ];

      const cardW = isPortrait ? W - padX * 2 : (W - padX * 2 - 36) / 3;
      const cardH = isPortrait ? 195 : 290;

      cards.forEach((c, idx) => {
        const appear = easeOutCubic(clamp01((local - idx * 0.45) / 0.5));
        const x = isPortrait ? padX : padX + idx * (cardW + 18);
        const y = isPortrait ? 280 + idx * (cardH + 24) : 285;

        ctx.save();
        ctx.globalAlpha = alpha * appear;
        ctx.fillStyle = '#121f3a';
        ctx.strokeStyle = c.accent;
        ctx.lineWidth = 2;
        drawRoundedRect(ctx, x, y, cardW, cardH, 20);
        ctx.fill();
        ctx.stroke();

        ctx.textAlign = isAr ? 'right' : 'left';
        const tx = isAr ? x + cardW - 28 : x + 28;
        ctx.fillStyle = c.accent;
        ctx.font = `800 ${isPortrait ? 28 : 24}px ${fontFamily}`;
        ctx.fillText(c.title, tx, y + 60);

        ctx.fillStyle = '#eaf0fb';
        ctx.font = `500 ${isPortrait ? 22 : 20}px ${fontFamily}`;
        drawWrappedText(ctx, c.desc, tx, y + 115, cardW - 56, 34);
        ctx.restore();
      });
    } else {
      // Scene 5: Final Call To Action
      const local = t - 17.0;
      const pop = easeOutCubic(clamp01(local / 0.5));
      ctx.globalAlpha = pop;

      const centerX = W / 2;
      ctx.textAlign = 'center';

      ctx.fillStyle = '#e5322d';
      ctx.font = `700 ${isPortrait ? 28 : 22}px ${fontFamily}`;
      ctx.fillText('IHM SOLUTIONS · KOUBA, ALGER', centerX, isPortrait ? 250 : 185);

      ctx.fillStyle = '#eaf0fb';
      ctx.font = `800 ${isPortrait ? 52 : 48}px ${fontFamily}`;
      ctx.fillText(
        isAr ? 'اطلب خدمتك الآن' : 'Demandez votre intervention',
        centerX,
        isPortrait ? 340 : 260
      );

      // Phone box
      const ctaW = Math.min(W - padX * 2, 560);
      const ctaX = centerX - ctaW / 2;
      const ctaY = isPortrait ? 430 : 315;

      ctx.fillStyle = '#e5322d';
      drawRoundedRect(ctx, ctaX, ctaY, ctaW, 110, 22);
      ctx.fill();

      ctx.direction = 'ltr';
      ctx.fillStyle = '#ffffff';
      ctx.font = `800 ${isPortrait ? 42 : 40}px ${monoFamily}`;
      ctx.fillText(COMPANY.phones[0].display, centerX, ctaY + 68);

      ctx.fillStyle = '#9db0d0';
      ctx.font = `600 28px ${monoFamily}`;
      ctx.fillText(COMPANY.phones[1].display, centerX, ctaY + 170);

      ctx.fillStyle = '#4a93ff';
      ctx.font = `600 24px ${monoFamily}`;
      ctx.fillText(COMPANY.email, centerX, ctaY + 225);

      ctx.direction = isAr ? 'rtl' : 'ltr';
      ctx.fillStyle = '#eaf0fb';
      ctx.font = `600 ${isPortrait ? 24 : 20}px ${fontFamily}`;
      ctx.fillText(
        isAr ? 'ثقة، التزام، وجودة مضمونة · سجّل طلبك عبر الرابط' : 'Fiabilité et suivi direct · Commandez en ligne',
        centerX,
        ctaY + (isPortrait ? 310 : 285)
      );
    }

    // Bottom progress bar inside canvas
    ctx.globalAlpha = 1;
    ctx.direction = 'ltr';
    ctx.fillStyle = 'rgba(36, 54, 95, 0.7)';
    ctx.fillRect(0, H - 8, W, 8);
    ctx.fillStyle = '#e5322d';
    ctx.fillRect(0, H - 8, W * clamp01(t / DURATION_SEC), 8);

    ctx.restore();
  }

  useEffect(() => {
    let rafId = 0;
    let lastTs = performance.now();

    function tick(now: number) {
      const dt = (now - lastTs) / 1000;
      lastTs = now;

      if (playingRef.current) {
        let next = timeRef.current + dt;
        if (next >= DURATION_SEC) {
          if (recordingRef.current) {
            next = DURATION_SEC;
          } else {
            next = 0;
          }
        }
        timeRef.current = next;
        setCurrentTime(next);
      }

      renderFrame(timeRef.current);
      rafId = requestAnimationFrame(tick);
    }

    rafId = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(rafId);
  }, [aspect, videoLang]);

  async function handleExportVideo() {
    setRecordError(null);
    const canvas = canvasRef.current;
    if (!canvas || typeof canvas.captureStream !== 'function' || typeof MediaRecorder === 'undefined') {
      setRecordError(copy.unsupported);
      return;
    }

    const mimeCandidates = [
      'video/webm;codecs=vp9',
      'video/webm;codecs=vp8',
      'video/webm',
    ];
    const mimeType = mimeCandidates.find((m) => MediaRecorder.isTypeSupported(m)) || '';
    if (!mimeType) {
      setRecordError(copy.unsupported);
      return;
    }

    recordingRef.current = true;
    setIsRecording(true);
    timeRef.current = 0;
    setCurrentTime(0);
    setIsPlaying(true);
    playingRef.current = true;

    const stream = canvas.captureStream(30);
    const recorder = new MediaRecorder(stream, {
      mimeType,
      videoBitsPerSecond: 3_500_000,
    });
    const chunks: Blob[] = [];

    recorder.ondataavailable = (ev) => {
      if (ev.data && ev.data.size > 0) {
        chunks.push(ev.data);
      }
    };

    recorder.onstop = () => {
      recordingRef.current = false;
      setIsRecording(false);
      const blob = new Blob(chunks, { type: mimeType });
      const url = URL.createObjectURL(blob);
      const a = document.createElement('a');
      a.href = url;
      a.download = `ihm-solutions-promo-${aspect.replace(':', 'x')}-${videoLang}.webm`;
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 4000);
    };

    recorder.start(250);

    const checkInterval = window.setInterval(() => {
      if (timeRef.current >= DURATION_SEC - 0.05) {
        window.clearInterval(checkInterval);
        setTimeout(() => {
          if (recorder.state === 'recording') {
            recorder.stop();
          }
        }, 200);
      }
    }, 100);
  }

  const sceneTimes = [0, 4.0, 8.5, 13.0, 17.0];

  return (
    <section
      aria-labelledby="t-promo-studio"
      className="border-b border-[#d3deef] bg-[#f4f7fc] py-12 dark:border-[#24365f] dark:bg-[#0b1426] sm:py-16"
    >
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#d3deef] pb-6 dark:border-[#24365f]">
          <div>
            {onClose && (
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
            )}
            <div className="mt-2 flex items-center gap-3">
              <Film className="h-6 w-6 text-[#cf2420] dark:text-[#e5322d]" aria-hidden="true" />
              <h1
                id="t-promo-studio"
                className="font-display text-2xl font-bold text-[#0d1a33] dark:text-[#eaf0fb] sm:text-3xl"
              >
                {copy.title}
              </h1>
            </div>
            <p className="mt-2 max-w-[65ch] text-sm text-[#4a5d80] dark:text-[#9db0d0]">
              {copy.subtitle}
            </p>
          </div>
        </div>

        <div className="mt-8 grid grid-cols-1 items-start gap-8 lg:grid-cols-12">
          <div className="space-y-6 rounded-2xl border border-[#d3deef] bg-white p-6 dark:border-[#24365f] dark:bg-[#121f3a] lg:col-span-5">
            <div>
              <span className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]">
                {copy.aspectLabel}
              </span>
              <div className="mt-2 grid grid-cols-1 gap-2 sm:grid-cols-2">
                {(['9:16', '16:9'] as AspectMode[]).map((mode) => (
                  <button
                    key={mode}
                    type="button"
                    disabled={isRecording}
                    onClick={() => setAspect(mode)}
                    className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors duration-150 ${
                      aspect === mode
                        ? 'border-[#1a63d8] bg-[#1a63d8]/10 text-[#1a63d8] dark:border-[#4a93ff] dark:bg-[#4a93ff]/15 dark:text-[#4a93ff]'
                        : 'border-[#d3deef] bg-[#f4f7fc] text-[#4a5d80] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#9db0d0]'
                    }`}
                  >
                    {mode === '9:16' ? copy.vertical : copy.landscape}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]">
                {copy.videoLangLabel}
              </span>
              <div className="mt-2 grid grid-cols-2 gap-2">
                {(['ar', 'fr'] as Lang[]).map((l) => (
                  <button
                    key={l}
                    type="button"
                    disabled={isRecording}
                    onClick={() => setVideoLang(l)}
                    className={`min-h-[42px] rounded-xl border px-3 py-2 text-xs font-semibold transition-colors duration-150 ${
                      videoLang === l
                        ? 'border-[#1a63d8] bg-[#1a63d8]/10 text-[#1a63d8] dark:border-[#4a93ff] dark:bg-[#4a93ff]/15 dark:text-[#4a93ff]'
                        : 'border-[#d3deef] bg-[#f4f7fc] text-[#4a5d80] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#9db0d0]'
                    }`}
                  >
                    {l === 'ar' ? 'العربية' : 'Français'}
                  </button>
                ))}
              </div>
            </div>

            <div>
              <span className="block text-sm font-semibold text-[#0d1a33] dark:text-[#eaf0fb]">
                {lang === 'ar' ? 'مشاهد الفيديو' : 'Séquences du clip'}
              </span>
              <div className="mt-2 space-y-1.5">
                {copy.scenes.map((sceneName, idx) => {
                  const start = sceneTimes[idx];
                  const end = sceneTimes[idx + 1] ?? DURATION_SEC;
                  const active = currentTime >= start && currentTime < end;
                  return (
                    <button
                      key={sceneName}
                      type="button"
                      disabled={isRecording}
                      onClick={() => {
                        timeRef.current = start + 0.05;
                        setCurrentTime(start + 0.05);
                        renderFrame(timeRef.current);
                      }}
                      className={`flex min-h-[38px] w-full items-center justify-between rounded-lg border px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                        active
                          ? 'border-[#cf2420] bg-[#cf2420]/10 text-[#cf2420] dark:border-[#e5322d] dark:text-[#ff8f8c]'
                          : 'border-[#d3deef] bg-[#f4f7fc] text-[#4a5d80] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#9db0d0]'
                      }`}
                    >
                      <span>{sceneName}</span>
                      <span dir="ltr" className="font-mono-tabular">
                        {start}s
                      </span>
                    </button>
                  );
                })}
              </div>
            </div>

            <div className="flex flex-wrap items-center gap-2.5 border-t border-[#d3deef] pt-5 dark:border-[#24365f]">
              <button
                type="button"
                disabled={isRecording}
                onClick={() => setIsPlaying((p) => !p)}
                className="inline-flex min-h-[44px] flex-1 items-center justify-center gap-2 whitespace-nowrap rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-4 py-2 text-sm font-semibold text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
              >
                {isPlaying ? (
                  <Pause className="h-4 w-4 shrink-0" aria-hidden="true" />
                ) : (
                  <Play className="h-4 w-4 shrink-0" aria-hidden="true" />
                )}
                <span>{isPlaying ? copy.pause : copy.play}</span>
              </button>

              <button
                type="button"
                disabled={isRecording}
                onClick={() => {
                  timeRef.current = 0;
                  setCurrentTime(0);
                  setIsPlaying(true);
                }}
                aria-label={copy.restart}
                className="inline-flex min-h-[44px] items-center justify-center rounded-xl border border-[#d3deef] bg-[#f4f7fc] px-3.5 py-2 text-[#0d1a33] dark:border-[#24365f] dark:bg-[#0b1426] dark:text-[#eaf0fb]"
              >
                <RotateCcw className="h-4 w-4" aria-hidden="true" />
              </button>
            </div>

            <button
              type="button"
              disabled={isRecording}
              onClick={handleExportVideo}
              className="inline-flex min-h-[48px] w-full items-center justify-center gap-2 whitespace-nowrap rounded-xl bg-[#cf2420] px-5 py-3 text-sm font-semibold text-white transition-colors duration-150 hover:bg-[#b51d1a] disabled:opacity-70 dark:bg-[#e5322d]"
            >
              <Download className="h-4 w-4 shrink-0" aria-hidden="true" />
              <span>
                {isRecording
                  ? `${copy.recording} (${Math.round((currentTime / DURATION_SEC) * 100)}%)`
                  : copy.exportBtn}
              </span>
            </button>

            {recordError && (
              <p className="text-xs font-medium text-[#cf2420] dark:text-[#ff8f8c]">
                {recordError}
              </p>
            )}
          </div>

          <div className="flex flex-col items-center justify-center rounded-2xl border border-[#d3deef] bg-white p-4 dark:border-[#24365f] dark:bg-[#121f3a] sm:p-6 lg:col-span-7">
            <canvas
              ref={canvasRef}
              width={width}
              height={height}
              className={`rounded-xl border border-[#24365f] bg-[#0b1426] ${
                aspect === '9:16'
                  ? 'max-h-[640px] w-auto max-w-full'
                  : 'w-full max-w-[760px] h-auto'
              }`}
            />
            <div className="mt-4 flex w-full max-w-[760px] items-center justify-between text-xs text-[#4a5d80] dark:text-[#9db0d0]">
              <span className="font-mono-tabular" dir="ltr">
                {currentTime.toFixed(1)}s / {DURATION_SEC.toFixed(1)}s
              </span>
              <span className="font-mono-tabular" dir="ltr">
                {width} × {height} px · 30 fps
              </span>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
