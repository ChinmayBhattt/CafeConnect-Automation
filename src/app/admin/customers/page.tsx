import { requireAdminPage } from "@/lib/auth";
import { getCafeSettings } from "@/lib/sheets";
import { AdminShell } from "@/components/AdminShell";
import { CustomersClient } from "@/components/CustomersClient";

export const dynamic = "force-dynamic";

export default async function AdminCustomersPage() {
  const session = await requireAdminPage("/admin/login?next=/admin/customers");
  const settings = await getCafeSettings();

  return (
    <AdminShell
      cafeName={settings.cafeName}
      cafeLogo={settings.cafeLogo}
      adminEmail={session.email}
    >
      <CustomersClient />
    </AdminShell>
  );
}
