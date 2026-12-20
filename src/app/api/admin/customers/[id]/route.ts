import { NextResponse } from "next/server";
import { getAdminSession } from "@/lib/auth";
import { getSafeErrorMessage } from "@/lib/security";
import { deleteCustomerById, updateCustomerConsent } from "@/lib/sheets";
import { updateConsentSchema } from "@/lib/validation";

export async function PATCH(
  request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    const body = await request.json();
    const parsed = updateConsentSchema.safeParse(body);
    if (!parsed.success) {
      return NextResponse.json(
        { error: parsed.error.issues[0]?.message || "Invalid consent value." },
        { status: 400 }
      );
    }

    const customer = await updateCustomerConsent(id, parsed.data.marketingConsent);
    return NextResponse.json({ ok: true, customer });
  } catch (error) {
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to update customer.") },
      { status: 400 }
    );
  }
}

export async function DELETE(
  _request: Request,
  context: { params: Promise<{ id: string }> }
) {
  const session = await getAdminSession();
  if (!session) {
    return NextResponse.json({ error: "Unauthorized" }, { status: 401 });
  }

  try {
    const { id } = await context.params;
    await deleteCustomerById(id);
    return NextResponse.json({ ok: true });
  } catch (error) {
    return NextResponse.json(
      { error: getSafeErrorMessage(error, "Failed to delete customer.") },
      { status: 400 }
    );
  }
}
