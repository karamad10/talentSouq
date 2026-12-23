import { rpc } from "@/lib/supabase/public-rpc";
import { maintenanceNotice, type AppStatus } from "@/lib/maintenance";
import type { Locale } from "@/lib/i18n";

/**
 * A thin bar across the top of every page while maintenance is switched on in
 * the admin site. Checked at most once a minute; if the status can't be read
 * the site shows nothing rather than a false alarm.
 */
export async function MaintenanceBanner({ locale }: { locale: Locale }) {
  const text = maintenanceNotice(await rpc<AppStatus>("get_app_status", {}, 60, 2000), locale);
  if (!text) return null;
  return (
    <div role="status" data-testid="maintenance-banner" className="bg-[var(--ts-accent-tint)] px-4 py-2 text-center text-sm font-medium text-[var(--ts-ink)] border-b border-[var(--ts-line)]">
      {text}
    </div>
  );
}
