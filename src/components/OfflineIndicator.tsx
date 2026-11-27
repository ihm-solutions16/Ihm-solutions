import { useEffect, useState } from 'react';
import { WifiOff } from 'lucide-react';
import { Lang } from '../data/content';

interface OfflineIndicatorProps {
  lang: Lang;
}

export function OfflineIndicator({ lang }: OfflineIndicatorProps) {
  const [isOnline, setIsOnline] = useState(
    typeof navigator !== 'undefined' ? navigator.onLine : true
  );

  useEffect(() => {
    const handleOnline = () => setIsOnline(true);
    const handleOffline = () => setIsOnline(false);

    window.addEventListener('online', handleOnline);
    window.addEventListener('offline', handleOffline);

    return () => {
      window.removeEventListener('online', handleOnline);
      window.removeEventListener('offline', handleOffline);
    };
  }, []);

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="fixed bottom-5 left-5 z-50 inline-flex items-center gap-2 rounded-xl border border-[#f59e0b]/40 bg-[#0b1426] px-3.5 py-2 text-xs font-semibold text-[#fbbf24] shadow-lg"
    >
      <WifiOff className="h-4 w-4 shrink-0" aria-hidden="true" />
      <span>
        {lang === 'ar'
          ? 'وضع عدم الاتصال — تصفح النسخة المحفوظة'
          : 'Hors ligne — version en cache'}
      </span>
    </div>
  );
}
