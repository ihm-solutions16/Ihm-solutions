import express, { type Request } from 'express';
import fs from 'fs';
import http from 'http';
import net from 'net';
import path from 'path';
import { fileURLToPath } from 'url';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT) || 3000;

interface NotificationRequestPayload {
  ref: string;
  fullName: string;
  phone: string;
  email: string;
  clientType: 'individual' | 'business';
  serviceId: string;
  commune: string;
  urgency: 'urgent' | '24h' | 'scheduled';
  details: string;
  status: 'received';
  createdAt: string;
}

const VALID_SERVICES = new Set([
  'interior',
  'plumbing',
  'electricity',
  'transport',
  'cleaning',
  'security',
  'construction',
  'events',
]);

function sanitizeText(value: unknown, maxLength: number): string {
  if (typeof value !== 'string') return '';
  return value.trim().slice(0, maxLength);
}

function isValidPhone(phone: string): boolean {
  const digits = phone.replace(/[\s\-().+]/g, '');
  return digits.length >= 9 && digits.length <= 15 && /^\d+$/.test(digits);
}

function isValidEmail(email: string): boolean {
  if (!email) return true;
  return /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email);
}

const SERVICE_DISPLAY_NAMES: Record<string, string> = {
  interior: 'التهيئة الداخلية / Aménagement intérieur',
  plumbing: 'السباكة والتجهيزات الصحية / Plomberie et sanitaire',
  electricity: 'الكهرباء العامة / Électricité générale',
  construction: 'أشغال البناء / Travaux de construction',
  security: 'الأمن والإنذار / Sécurité et alarmes',
  transport: 'النقل والخدمات اللوجستية / Transports et logistique',
  cleaning: 'التنظيف والصيانة / Nettoyage et entretien',
  events: 'المناسبات والإطعام / Événementiel et traiteur',
};

const URGENCY_LABELS: Record<NotificationRequestPayload['urgency'], string> = {
  urgent: 'تدخّل استعجالي / Urgent',
  '24h': 'خلال 24 ساعة / Sous 24h',
  scheduled: 'موعد مجدول / Planifié',
};

function isPrivateOrBlockedHost(hostname: string): boolean {
  const host = hostname.toLowerCase().replace(/^\[|\]$/g, '');
  if (!host) return true;
  if (
    host === 'localhost' ||
    host.endsWith('.localhost') ||
    host.endsWith('.local') ||
    host.endsWith('.internal')
  ) {
    return true;
  }

  const ipVersion = net.isIP(host);
  if (ipVersion === 4) {
    const parts = host.split('.').map(Number);
    if (parts.length !== 4 || parts.some((n) => Number.isNaN(n) || n < 0 || n > 255)) {
      return true;
    }
    const [a, b] = parts;
    if (a === 0 || a === 10 || a === 127) return true;
    if (a === 169 && b === 254) return true;
    if (a === 172 && b >= 16 && b <= 31) return true;
    if (a === 192 && b === 168) return true;
    if (a === 100 && b >= 64 && b <= 127) return true;
    if (a >= 224) return true;
    return false;
  }

  if (ipVersion === 6) {
    if (
      host === '::' ||
      host === '::1' ||
      host.startsWith('fe80:') ||
      host.startsWith('fc') ||
      host.startsWith('fd') ||
      host.startsWith('::ffff:')
    ) {
      return true;
    }
    return false;
  }

  return false;
}

function parseSafeWebhookUrl(rawUrl: string): URL | null {
  try {
    const parsed = new URL(rawUrl);
    if (parsed.protocol !== 'https:') return null;
    if (parsed.username || parsed.password) return null;
    if (isPrivateOrBlockedHost(parsed.hostname)) return null;
    return parsed;
  } catch {
    return null;
  }
}

async function dispatchNewRequestNotifications(
  record: NotificationRequestPayload
): Promise<void> {
  const tasks: Promise<void>[] = [];

  const tgToken = process.env.TELEGRAM_BOT_TOKEN?.trim() ?? '';
  const tgChatId = process.env.TELEGRAM_CHAT_ID?.trim() ?? '';
  if (tgToken && tgChatId) {
    const lines = [
      `🔔 طلب خدمة جديد — IHM SOLUTIONS`,
      `المرجع: ${record.ref}`,
      `الخدمة: ${SERVICE_DISPLAY_NAMES[record.serviceId] ?? record.serviceId}`,
      `العميل: ${record.fullName} (${record.clientType === 'business' ? 'مؤسسة' : 'فرد'})`,
      `الهاتف: ${record.phone}`,
      `البلدية: ${record.commune}`,
      `الأولوية: ${URGENCY_LABELS[record.urgency]}`,
      record.email ? `البريد: ${record.email}` : '',
      `التفاصيل: ${record.details}`,
    ]
      .filter(Boolean)
      .join('\n');

    tasks.push(
      (async () => {
        try {
          await fetch(`https://api.telegram.org/bot${encodeURIComponent(tgToken)}/sendMessage`, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({
              chat_id: tgChatId,
              text: lines,
            }),
            redirect: 'error',
            signal: AbortSignal.timeout(3500),
          });
        } catch {
          // Do not fail customer request notification if external notification fails
        }
      })()
    );
  }

  const webhookRaw = process.env.NOTIFY_WEBHOOK_URL?.trim() ?? '';
  if (webhookRaw) {
    const safeUrl = parseSafeWebhookUrl(webhookRaw);
    if (safeUrl) {
      tasks.push(
        (async () => {
          try {
            await fetch(safeUrl.toString(), {
              method: 'POST',
              headers: { 'Content-Type': 'application/json' },
              body: JSON.stringify({
                event: 'ihm.request.created',
                request: record,
              }),
              redirect: 'error',
              signal: AbortSignal.timeout(3500),
            });
          } catch {
            // Do not fail customer request notification if external webhook fails
          }
        })()
      );
    }
  }

  if (tasks.length > 0) {
    await Promise.allSettled(tasks);
  }
}

async function startServer() {
  const app = express();
  const httpServer = http.createServer(app);
  app.use(express.json({ limit: '64kb' }));

  function resolveBaseUrl(req: Request): string {
    const envUrl = process.env.APP_URL?.trim();
    if (envUrl && envUrl !== 'MY_APP_URL') {
      return envUrl.replace(/\/+$/, '');
    }
    const rawProto = (req.headers['x-forwarded-proto'] as string) || req.protocol || 'https';
    const proto = rawProto === 'http' ? 'http' : 'https';
    const rawHost =
      (req.headers['x-forwarded-host'] as string) || req.get('host') || 'localhost:3000';
    const safeHost = rawHost.replace(/[^a-zA-Z0-9.-:]/g, '') || 'localhost:3000';
    return `${proto}://${safeHost}`;
  }

  function escapeXml(value: string): string {
    return value
      .replace(/&/g, '&amp;')
      .replace(/</g, '&lt;')
      .replace(/>/g, '&gt;')
      .replace(/"/g, '&quot;')
      .replace(/'/g, '&apos;');
  }

  app.get('/robots.txt', (req, res) => {
    const baseUrl = resolveBaseUrl(req);
    res
      .type('text/plain; charset=utf-8')
      .send(`User-agent: *\nAllow: /\nDisallow: /api/\n\nSitemap: ${baseUrl}/sitemap.xml\n`);
  });

  app.get('/sitemap.xml', (req, res) => {
    const baseUrl = escapeXml(resolveBaseUrl(req));
    const lastmod = new Date().toISOString().split('T')[0];
    const xml = `<?xml version="1.0" encoding="UTF-8"?>
<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">
  <url>
    <loc>${baseUrl}/</loc>
    <lastmod>${lastmod}</lastmod>
    <changefreq>weekly</changefreq>
    <priority>1.0</priority>
  </url>
</urlset>`;
    res.type('application/xml; charset=utf-8').send(xml);
  });

  app.get('/api/health', (_req, res) => {
    res.json({ ok: true });
  });

  app.post('/api/notify-request', async (req, res) => {
    const body = req.body ?? {};
    const ref = sanitizeText(body.ref, 40).toUpperCase();
    const fullName = sanitizeText(body.fullName, 120);
    const phone = sanitizeText(body.phone, 32);
    const email = sanitizeText(body.email, 120);
    const clientType = body.clientType === 'business' ? 'business' : 'individual';
    const serviceId = sanitizeText(body.serviceId, 40);
    const commune = sanitizeText(body.commune, 100) || 'Kouba, Alger';
    const urgency =
      body.urgency === 'urgent' || body.urgency === 'scheduled' ? body.urgency : '24h';
    const details = sanitizeText(body.details, 1000);

    if (!ref || !/^[A-Z0-9_-]{4,40}$/.test(ref)) {
      res.status(400).json({ error: 'INVALID_REF' });
      return;
    }
    if (fullName.length < 2) {
      res.status(400).json({ error: 'INVALID_NAME' });
      return;
    }
    if (!isValidPhone(phone)) {
      res.status(400).json({ error: 'INVALID_PHONE' });
      return;
    }
    if (!isValidEmail(email)) {
      res.status(400).json({ error: 'INVALID_EMAIL' });
      return;
    }
    if (!VALID_SERVICES.has(serviceId)) {
      res.status(400).json({ error: 'INVALID_SERVICE' });
      return;
    }
    if (details.length < 6) {
      res.status(400).json({ error: 'INVALID_DETAILS' });
      return;
    }

    await dispatchNewRequestNotifications({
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
      createdAt: new Date().toISOString(),
    });

    res.json({ ok: true });
  });

  if (process.env.NODE_ENV !== 'production') {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: {
        middlewareMode: true,
        hmr: false,
        ws: { server: httpServer },
      },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    const indexPath = path.join(distDir, 'index.html');
    app.use(
      express.static(distDir, {
        index: false,
        setHeaders: (res, filePath) => {
          if (filePath.endsWith('.webmanifest')) {
            res.setHeader('Content-Type', 'application/manifest+json; charset=utf-8');
          } else if (filePath.endsWith('sw.js')) {
            res.setHeader('Cache-Control', 'no-cache');
          }
        },
      })
    );
    app.get('*', (req, res) => {
      const baseUrl = escapeXml(resolveBaseUrl(req));
      if (fs.existsSync(indexPath)) {
        const html = fs
          .readFileSync(indexPath, 'utf8')
          .replace(
            '<meta property="og:image" content="/assets/ihm-logo.jpg" />',
            `<meta property="og:image" content="${baseUrl}/assets/ihm-logo.jpg" />`
          )
          .replace(
            '<meta name="twitter:image" content="/assets/ihm-logo.jpg" />',
            `<meta name="twitter:image" content="${baseUrl}/assets/ihm-logo.jpg" />`
          )
          .replace(
            '</head>',
            `  <meta property="og:url" content="${baseUrl}/" />\n    <link rel="canonical" href="${baseUrl}/" />\n  </head>`
          );
        res.type('text/html; charset=utf-8').send(html);
        return;
      }
      res.status(404).send('Not found');
    });
  }

  httpServer.listen(PORT, '0.0.0.0', () => {
    console.log(`IHM SOLUTIONS server listening on http://localhost:${PORT}`);
  });
}

startServer();
