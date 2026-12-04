import { useI18n } from "@/lib/i18n";
import { useSetting } from "@/lib/settings";

export function BrandMark({ compact = false }) {
  const { t } = useI18n();
  const siteName = useSetting("site_name");
  return (
    <span className="flex items-center gap-2.5">
      <span className="relative grid h-9 w-9 place-items-center rounded-xl bg-primary text-primary-foreground shadow-sm">
        <svg viewBox="0 0 24 24" className="h-5 w-5" fill="none" aria-hidden="true">
          <path d="M12 3.2c2.1 1.6 3.3 3.6 3.3 5.9 0 2.9-1.6 4.6-3.3 6.1-1.7-1.5-3.3-3.2-3.3-6.1 0-2.3 1.2-4.3 3.3-5.9Z" stroke="currentColor" strokeWidth="1.2" />
          <path d="M4.6 9.4h4.1M15.3 9.4h4.1M4.6 9.4c0 4.1 3.3 7.4 7.4 7.4s7.4-3.3 7.4-7.4" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
          <path d="M8.4 20.4h7.2" stroke="currentColor" strokeWidth="1.2" strokeLinecap="round" />
        </svg>
      </span>
      {!compact && (
        <span className="flex flex-col leading-none">
          <span className="font-display text-lg font-semibold tracking-tight">{siteName || t("brand.name")}</span>
          <span className="mt-1 hidden text-[10px] uppercase tracking-[0.18em] text-muted-foreground sm:block">
            {t("brand.tagline")}
          </span>
        </span>
      )}
    </span>
  );
}