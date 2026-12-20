import { requireAdminPage } from "@/lib/auth";
import { getCafeSettings } from "@/lib/sheets";
import { AdminShell } from "@/components/AdminShell";
import { SettingsClient } from "@/components/SettingsClient";

export const dynamic = "force-dynamic";

export default async function AdminSettingsPage() {
  const session = await requireAdminPage("/admin/login?next=/admin/settings");
  const settings = await getCafeSettings();

  return (
    <AdminShell
      cafeName={settings.cafeName}
      cafeLogo={settings.cafeLogo}
      adminEmail={session.email}
    >
      <SettingsClient initialSettings={settings} />
    </AdminShell>
  );
}
