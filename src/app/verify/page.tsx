import { requireAdminPage } from "@/lib/auth";
import { VerifyCouponClient } from "@/components/VerifyCouponClient";

export const dynamic = "force-dynamic";

export default async function VerifyPage() {
  await requireAdminPage("/admin/login?next=/verify");
  return <VerifyCouponClient />;
}
