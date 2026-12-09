"use client";

export function PageHeaderBanner({
  sectionNumber,
  title,
  subtitle,
  badgeText,
  action,
}: {
  sectionNumber?: string;
  title: string;
  subtitle: string;
  badgeText?: string;
  action?: React.ReactNode;
}) {
  return (
    <div className="animate-page-enter relative overflow-hidden bg-white dark:bg-[#0F172A] border border-[#E2E8F0] dark:border-[#334155] rounded-[22px] pl-6 pr-5 py-5 flex flex-col md:flex-row md:items-center md:justify-between gap-4 shadow-xs transition-colors duration-200">
      <div
        aria-hidden="true"
        className="absolute left-0 top-0 bottom-0 w-[10px] bg-[#088491] dark:bg-[#22D3EE]"
      />
      <div className="space-y-1">
        <div className="flex items-center gap-2.5">
          {sectionNumber ? (
            <span className="inline-flex items-center justify-center w-9 h-6 rounded-[10px] bg-[#ECFEFF] dark:bg-[#1E293B] border border-[#A5F3FC] dark:border-[#475569] text-[12px] font-bold text-[#088491] dark:text-[#22D3EE] font-mono-code">
              {sectionNumber}
            </span>
          ) : null}
          <h1 className="font-heading text-xl sm:text-[24px] font-bold tracking-tight text-[#0F172A] dark:text-[#F8FAFC]">
            {title}
          </h1>
        </div>
        <p className="text-[13px] font-semibold text-[#334155] dark:text-[#CBD5E1]">
          {subtitle}
        </p>
      </div>

      <div className="flex flex-wrap items-center gap-3">
        {badgeText ? (
          <span className="inline-flex items-center h-9 px-4 rounded-full bg-[#0F172A] dark:bg-[#1E293B] border border-transparent dark:border-[#475569] text-[#F8FAFC] text-[12px] font-bold font-mono-code">
            {badgeText}
          </span>
        ) : null}
        {action}
      </div>
    </div>
  );
}
