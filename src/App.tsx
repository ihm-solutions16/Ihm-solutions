import { useEffect, useRef, useState } from 'react';
import { AdminConsole } from './components/AdminConsole';
import { ContactSection } from './components/ContactSection';
import { FloatingWhatsApp } from './components/FloatingWhatsApp';
import { Footer } from './components/Footer';
import { Hero } from './components/Hero';
import { Navbar } from './components/Navbar';
import { OfflineIndicator } from './components/OfflineIndicator';
import { ProcessSection } from './components/ProcessSection';
import { PromoVideoStudio } from './components/PromoVideoStudio';
import { PortalTab, RequestPortal } from './components/RequestPortal';
import { ServicesSection } from './components/ServicesSection';
import { ReviewRecord, TestimonialsSection } from './components/TestimonialsSection';
import { WorkersPortal } from './components/WorkersPortal';
import { Lang, ServiceItem, Theme } from './data/content';
import { fetchPublicReviews, logVisitEvent } from './lib/firestoreStore';

type ActiveView = 'site' | 'admin' | 'promo' | 'workers';

function getInitialLang(): Lang {
  try {
    const saved = localStorage.getItem('ihm-lang');
    if (saved === 'fr' || saved === 'ar') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'ar';
}

function getInitialTheme(): Theme {
  try {
    const saved = localStorage.getItem('ihm-theme');
    if (saved === 'light' || saved === 'dark') return saved;
  } catch {
    // Ignore storage access errors
  }
  return 'dark';
}

function getViewFromHash(): ActiveView {
  if (typeof window === 'undefined') return 'site';
  if (window.location.hash === '#admin') return 'admin';
  if (window.location.hash === '#promo') return 'promo';
  if (window.location.hash === '#workers') return 'workers';
  return 'site';
}

export default function App() {
  const [lang, setLang] = useState<Lang>(getInitialLang);
  const [theme, setTheme] = useState<Theme>(getInitialTheme);
  const [selectedService, setSelectedService] = useState<ServiceItem['id']>('interior');
  const [portalTab, setPortalTab] = useState<PortalTab>('request');
  const [reviews, setReviews] = useState<ReviewRecord[]>([]);
  const [reviewsLoading, setReviewsLoading] = useState(true);
  const [reviewsError, setReviewsError] = useState(false);
  const [activeView, setActiveView] = useState<ActiveView>(getViewFromHash);
  const visitLoggedRef = useRef(false);

  useEffect(() => {
    if (visitLoggedRef.current) return;
    if (typeof window === 'undefined' || window.location.hash === '#admin') return;
    visitLoggedRef.current = true;

    const params = new URLSearchParams(window.location.search);
    const utmSource = params.get('utm_source') || '';
    void logVisitEvent({
      path: `${window.location.pathname}${window.location.hash || ''}`,
      lang,
      referrer: document.referrer || '',
      utmSource,
    });
  }, []);

  useEffect(() => {
    let cancelled = false;
    async function loadReviews() {
      try {
        const items = await fetchPublicReviews(12);
        if (!cancelled) {
          setReviews(items);
          setReviewsError(false);
        }
      } catch {
        if (!cancelled) setReviewsError(true);
      } finally {
        if (!cancelled) setReviewsLoading(false);
      }
    }
    loadReviews();
    return () => {
      cancelled = true;
    };
  }, []);

  useEffect(() => {
    const root = document.documentElement;
    root.lang = lang;
    root.dir = lang === 'ar' ? 'rtl' : 'ltr';

    document.title =
      lang === 'ar'
        ? 'IHM SOLUTIONS – خدمات للمنازل والمؤسسات · القبة، الجزائر'
        : 'IHM SOLUTIONS – Services à domicile & entreprises · Alger';

    const descText =
      lang === 'ar'
        ? 'IHM SOLUTIONS في القبة، الجزائر: التهيئة الداخلية، السباكة، الكهرباء، الأمن، النقل، التنظيف، البناء والمناسبات. اتصل على 0774 61 73 89.'
        : 'IHM SOLUTIONS à Kouba, Alger : aménagement, plomberie, électricité, sécurité, transport, nettoyage, construction et événementiel. Appelez le 0774 61 73 89.';

    const metaDesc = document.querySelector('meta[name="description"]');
    if (metaDesc) metaDesc.setAttribute('content', descText);

    const canonicalUrl = `${window.location.origin}${window.location.pathname}`;
    let canonical = document.querySelector('link[rel="canonical"]');
    if (!canonical) {
      canonical = document.createElement('link');
      canonical.setAttribute('rel', 'canonical');
      document.head.appendChild(canonical);
    }
    canonical.setAttribute('href', canonicalUrl);

    let ogUrl = document.querySelector('meta[property="og:url"]');
    if (!ogUrl) {
      ogUrl = document.createElement('meta');
      ogUrl.setAttribute('property', 'og:url');
      document.head.appendChild(ogUrl);
    }
    ogUrl.setAttribute('content', canonicalUrl);

    try {
      localStorage.setItem('ihm-lang', lang);
    } catch {
      // Ignore storage access errors
    }
  }, [lang]);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    const themeColorMeta = document.querySelector('meta[name="theme-color"]');
    if (themeColorMeta) {
      themeColorMeta.setAttribute('content', theme === 'dark' ? '#0b1426' : '#f4f7fc');
    }
    try {
      localStorage.setItem('ihm-theme', theme);
    } catch {
      // Ignore storage access errors
    }
  }, [theme]);

  useEffect(() => {
    function handleHashChange() {
      setActiveView(getViewFromHash());
    }
    window.addEventListener('hashchange', handleHashChange);
    return () => window.removeEventListener('hashchange', handleHashChange);
  }, []);

  function handleSelectService(serviceId: ServiceItem['id']) {
    setSelectedService(serviceId);
    setPortalTab('request');
    setActiveView('site');
    const el = document.getElementById('request');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function handleWriteReview() {
    setPortalTab('review');
    setActiveView('site');
    const el = document.getElementById('request');
    if (el) {
      el.scrollIntoView({ behavior: 'smooth' });
    }
  }

  function handleReviewAdded(review: ReviewRecord) {
    setReviews((prev) => [review, ...prev]);
    setReviewsError(false);
  }

  function handleOpenView(view: ActiveView) {
    setActiveView(view);
    const nextHash =
      view === 'admin'
        ? '#admin'
        : view === 'promo'
          ? '#promo'
          : view === 'workers'
            ? '#workers'
            : '#accueil';
    window.history.replaceState(null, '', nextHash);
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }

  return (
    <div className="min-h-screen bg-[#f4f7fc] text-[#0d1a33] dark:bg-[#0b1426] dark:text-[#eaf0fb]">
      <Navbar lang={lang} onOpenWorkers={() => handleOpenView('workers')} />
      <main>
        {activeView === 'admin' ? (
          <AdminConsole lang={lang} onClose={() => handleOpenView('site')} />
        ) : activeView === 'promo' ? (
          <PromoVideoStudio lang={lang} onClose={() => handleOpenView('site')} />
        ) : activeView === 'workers' ? (
          <WorkersPortal lang={lang} onClose={() => handleOpenView('site')} />
        ) : (
          <>
            <Hero
              lang={lang}
              theme={theme}
              onChangeLang={setLang}
              onChangeTheme={setTheme}
              onOpenWorkers={() => handleOpenView('workers')}
            />
            <ServicesSection lang={lang} onSelectService={handleSelectService} />
            <TestimonialsSection
              lang={lang}
              reviews={reviews}
              loading={reviewsLoading}
              error={reviewsError}
              onWriteReview={handleWriteReview}
            />
            <ProcessSection lang={lang} />
            <RequestPortal
              lang={lang}
              activeTab={portalTab}
              onChangeTab={setPortalTab}
              selectedService={selectedService}
              onChangeService={setSelectedService}
              reviews={reviews}
              reviewsLoading={reviewsLoading}
              onReviewAdded={handleReviewAdded}
            />
            <ContactSection lang={lang} />
          </>
        )}
      </main>
      <Footer
        lang={lang}
        onOpenAdmin={() => handleOpenView('admin')}
        onOpenPromo={() => handleOpenView('promo')}
        onOpenWorkers={() => handleOpenView('workers')}
      />
      {activeView === 'site' && <FloatingWhatsApp lang={lang} />}
      <OfflineIndicator lang={lang} />
    </div>
  );
}
