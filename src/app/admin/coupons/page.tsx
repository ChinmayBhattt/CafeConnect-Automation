import { requireAdminPage } from "@/lib/auth";
import { getCafeSettings } from "@/lib/sheets";
import { AdminShell } from "@/components/AdminShell";
import { CouponsClient } from "@/components/CouponsClient";

export const dynamic = "force-dynamic";

export default async function AdminCouponsPage() {
  const session = await requireAdminPage("/admin/login?next=/admin/coupons");
  const settings = await getCafeSettings();

  return (
    <AdminShell
      cafeName={settings.cafeName}
      cafeLogo={settings.cafeLogo}
      adminEmail={session.email}
    >
      <CouponsClient />
    </AdminShell>
  );
}
