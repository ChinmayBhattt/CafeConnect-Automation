import { requireAdminPage } from "@/lib/auth";
import { getCafeSettings } from "@/lib/sheets";
import { AdminShell } from "@/components/AdminShell";
import { AutomationClient } from "@/components/AutomationClient";

export const dynamic = "force-dynamic";

export default async function AdminAutomationPage() {
  const session = await requireAdminPage("/admin/login?next=/admin/automation");
  const settings = await getCafeSettings();

  return (
    <AdminShell
      cafeName={settings.cafeName}
      cafeLogo={settings.cafeLogo}
      adminEmail={session.email}
    >
      <AutomationClient />
    </AdminShell>
  );
}
