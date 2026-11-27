import { Lang, UI_COPY } from '../data/content';

interface ProcessSectionProps {
  lang: Lang;
}

export function ProcessSection({ lang }: ProcessSectionProps) {
  const copy = UI_COPY[lang].process;

  return (
    <section
      id="process"
      aria-labelledby="t-steps"
      className="border-b border-[#d3deef] bg-[#f4f7fc] py-16 dark:border-[#24365f] dark:bg-[#0b1426] sm:py-20"
    >
      <div className="mx-auto max-w-[1160px] px-4 sm:px-6">
        <p className="text-sm font-semibold text-[#1a63d8] dark:text-[#4a93ff]">
          {copy.eyebrow}
        </p>
        <h2
          id="t-steps"
          className="font-display mt-2 text-3xl font-bold tracking-tight text-[#0d1a33] dark:text-[#eaf0fb] sm:text-4xl"
        >
          {copy.title}
        </h2>
        <p className="mt-3 max-w-[60ch] text-base text-[#4a5d80] dark:text-[#9db0d0]">
          {copy.sub}
        </p>

        <ol className="mt-10 grid grid-cols-1 divide-y divide-[#d3deef] border-t border-[#d3deef] dark:divide-[#24365f] dark:border-[#24365f] md:grid-cols-3 md:divide-x md:divide-y-0 rtl:md:divide-x-reverse">
          {copy.steps.map((step) => (
            <li key={step.num} className="py-6 md:px-6 md:first:ps-0 md:last:pe-0">
              <div className="flex h-10 w-10 items-center justify-center rounded-full bg-[#cf2420] font-mono-tabular text-sm font-bold text-white dark:bg-[#e5322d]">
                {step.num}
              </div>
              <h3 className="font-display mt-5 text-xl font-bold text-[#0d1a33] dark:text-[#eaf0fb]">
                {step.title}
              </h3>
              <p className="mt-2.5 text-sm leading-relaxed text-[#4a5d80] dark:text-[#9db0d0]">
                {step.desc}
              </p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
