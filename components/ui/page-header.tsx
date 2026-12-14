import type { ReactNode } from "react";

interface PageHeaderProps {
  label: string;
  heading: ReactNode;
  description?: string;
  aside?: ReactNode;
  /** Buttons that go right under the heading on phones (so they're on the first screen) and under the description from md up */
  actions?: ReactNode;
  children?: ReactNode;
}

export function PageHeader({
  label,
  heading,
  description,
  aside,
  actions,
  children,
}: PageHeaderProps) {
  const textContent = (
    <>
      <p className="text-sm font-bold uppercase tracking-widest text-horchata-700 dark:text-accent-light">
        {label}
      </p>
      <h1 className="mt-2 text-2xl font-black text-navy-900 max-[359px]:text-xl dark:text-horchata-100 sm:text-3xl md:text-4xl lg:text-5xl">
        {heading}
      </h1>
      {actions ? (
        <div className="flex flex-col">
          {description && (
            <p className="order-2 mt-4 max-w-2xl text-base text-navy-600 dark:text-white/70 sm:text-lg md:order-1">
              {description}
            </p>
          )}
          <div className="order-1 mt-6 flex flex-col gap-3 sm:flex-row sm:flex-wrap md:order-2">{actions}</div>
        </div>
      ) : (
        description && (
          <p className="mt-4 max-w-2xl text-base text-navy-600 dark:text-white/70 sm:text-lg">
            {description}
          </p>
        )
      )}
      {children}
    </>
  );

  return (
    <section className="min-h-[480px] bg-horchata-50 py-16 md:py-24 dark:bg-navy-900">
      <div className="mx-auto max-w-[var(--container-max)] px-6">
        {aside ? (
          <div className="flex flex-col items-center gap-10 md:flex-row md:items-center md:justify-between">
            <div className="order-2 max-w-2xl md:order-1">{textContent}</div>
            <div className="order-1 flex-shrink-0 md:order-2">{aside}</div>
          </div>
        ) : (
          textContent
        )}
      </div>
    </section>
  );
}
