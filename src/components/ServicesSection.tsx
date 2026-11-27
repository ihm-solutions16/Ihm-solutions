import { useState } from 'react';
import {
  ArrowUpLeft,
  ArrowUpRight,
  Building2,
  CalendarCheck,
  Droplets,
  Home,
  ShieldCheck,
  Truck,
  Wrench,
  Zap,
} from 'lucide-react';
import { Lang, ServiceCategory, ServiceItem, SERVICES, UI_COPY } from '../data/content';

interface ServicesSectionProps {
  lang: Lang;
  onSelectService: (serviceId: ServiceItem['id']) => void;
}

const SERVICE_ICONS: Record<ServiceItem['id'], typeof Home> = {
  interior: Home,
  plumbing: Wrench,
  electricity: Zap,
  construction: Building2,
  security: ShieldCheck,
  transport: Truck,
  cleaning: Droplets,
  events: CalendarCheck,
};

export function ServicesSection({ lang, onSelectService }: ServicesSectionProps) {
  const [category, setCategory] = useState<ServiceCategory>('all');
  const copy = UI_COPY[lang].services;

  const filtered =
    category === 'all' ? SERVICES : SERVICES.filter((item) => item.category === category);

  const filterKeys: ServiceCategory[] = ['all', 'building', 'operations', 'specialized'];

  return (
    <section
      id="services"
      aria-labelledby="t-services"
      className="border-b border-[#d3deef] bg-[#f4f7fc] py-16 dark:border-[#24365f] dark:bg-[#0b1426] sm:py-20"
    >
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
        <div className="flex flex-col justify-between gap-6 lg:flex-row lg:items-end">
          <div>
            <p className="text-sm font-semibold text-[#1a63d8] dark:text-[#4a93ff]">
              {copy.eyebrow}
            </p>
            <h2
              id="t-services"
              className="font-display mt-2 text-3xl font-bold tracking-tight text-[#0d1a33] dark:text-[#eaf0fb] sm:text-4xl"
            >
              {copy.title}
            </h2>
            <p className="mt-3 max-w-[60ch] text-base text-[#4a5d80] dark:text-[#9db0d0]">
              {copy.sub}
            </p>
          </div>

          <div
            role="tablist"
            aria-label={copy.eyebrow}
            className="flex flex-wrap items-center gap-1.5 rounded-xl border border-[#d3deef] bg-white p-1.5 dark:border-[#24365f] dark:bg-[#121f3a]"
          >
            {filterKeys.map((key) => {
              const active = category === key;
              return (
                <button
                  key={key}
                  type="button"
                  role="tab"
                  aria-selected={active}
                  onClick={() => setCategory(key)}
                  className={`min-h-[38px] shrink-0 whitespace-nowrap rounded-lg px-3.5 py-1.5 text-xs font-semibold transition-colors duration-150 ${
                    active
                      ? 'bg-[#1a63d8] text-white dark:bg-[#4a93ff] dark:text-[#0b1426]'
                      : 'text-[#4a5d80] hover:text-[#0d1a33] dark:text-[#9db0d0] dark:hover:text-[#eaf0fb]'
                  }`}
                >
                  {copy.filters[key]}
                </button>
              );
            })}
          </div>
        </div>

        <div className="mt-10 grid grid-cols-1 gap-4 md:grid-cols-2 lg:grid-cols-3">
          {filtered.map((service) => {
            const Icon = SERVICE_ICONS[service.id];
            const isWide = category === 'all' && service.featured;

            return (
              <article
                key={service.id}
                className={`flex flex-col justify-between rounded-2xl border border-[#d3deef] bg-white p-6 transition-colors duration-150 hover:border-[#1a63d8] dark:border-[#24365f] dark:bg-[#121f3a] dark:hover:border-[#4a93ff] ${
                  isWide ? 'md:col-span-2 lg:col-span-2' : ''
                }`}
              >
                <div>
                  <div className="flex items-start justify-between gap-4">
                    <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#1a63d8]/10 text-[#1a63d8] dark:bg-[#4a93ff]/15 dark:text-[#4a93ff]">
                      <Icon className="h-5 w-5" aria-hidden="true" />
                    </div>
                    <span className="font-mono-tabular text-sm font-semibold text-[#4a5d80] dark:text-[#9db0d0]">
                      {service.num}
                    </span>
                  </div>

                  <h3 className="font-display mt-5 text-xl font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                    {service.title[lang]}
                  </h3>

                  <p className="mt-2 text-sm leading-relaxed text-[#4a5d80] dark:text-[#9db0d0]">
                    {service.summary[lang]}
                  </p>

                  <ul
                    className={`mt-4 space-y-1.5 border-t border-[#d3deef] pt-4 text-sm text-[#0d1a33] dark:border-[#24365f] dark:text-[#eaf0fb] ${
                      isWide ? 'sm:grid sm:grid-cols-2 sm:gap-3 sm:space-y-0' : ''
                    }`}
                  >
                    {service.deliverables[lang].map((point) => (
                      <li key={point} className="flex items-baseline gap-2">
                        <span
                          aria-hidden="true"
                          className="text-xs font-bold text-[#cf2420] dark:text-[#e5322d]"
                        >
                          ·
                        </span>
                        <span>{point}</span>
                      </li>
                    ))}
                  </ul>
                </div>

                <div className="mt-6 pt-2">
                  <button
                    type="button"
                    onClick={() => onSelectService(service.id)}
                    className="inline-flex min-h-[40px] items-center gap-2 whitespace-nowrap text-sm font-semibold text-[#1a63d8] transition-colors duration-150 hover:text-[#cf2420] dark:text-[#4a93ff] dark:hover:text-[#e5322d]"
                  >
                    <span>{copy.orderAction}</span>
                    {lang === 'ar' ? (
                      <ArrowUpLeft className="h-4 w-4 shrink-0" aria-hidden="true" />
                    ) : (
                      <ArrowUpRight className="h-4 w-4 shrink-0" aria-hidden="true" />
                    )}
                  </button>
                </div>
              </article>
            );
          })}
        </div>
      </div>
    </section>
  );
}
