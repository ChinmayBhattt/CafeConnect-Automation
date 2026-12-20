import { requireAdminPage } from "@/lib/auth";
import { getCafeSettings } from "@/lib/sheets";
import { AdminShell } from "@/components/AdminShell";
import { QrCodeClient } from "@/components/QrCodeClient";

export const dynamic = "force-dynamic";

export default async function AdminQrCodePage() {
  const session = await requireAdminPage("/admin/login?next=/admin/qr-code");
  const settings = await getCafeSettings();

  return (
    <AdminShell
      cafeName={settings.cafeName}
      cafeLogo={settings.cafeLogo}
      adminEmail={session.email}
    >
      <QrCodeClient
        cafeName={settings.cafeName}
        cafeAddress={settings.cafeAddress}
        discountPercentage={settings.discountPercentage}
      />
    </AdminShell>
  );
}
