interface StatusBadgeProps {
  status: string;
}

export function StatusBadge({ status }: StatusBadgeProps) {
  const normalized = status.toLowerCase();

  let classes = "bg-cream-100 text-coffee-700 border-cream-200";
  if (["active", "accepted", "sent", "delivered", "read", "yes"].includes(normalized)) {
    classes = "bg-emerald-50 text-emerald-700 border-emerald-200";
  } else if (["redeemed"].includes(normalized)) {
    classes = "bg-blue-50 text-blue-700 border-blue-200";
  } else if (["expired", "failed", "no"].includes(normalized)) {
    classes = "bg-red-50 text-red-700 border-red-200";
  } else if (["test logged", "skipped", "pending"].includes(normalized)) {
    classes = "bg-amber-50 text-amber-800 border-amber-200";
  }

  return (
    <span
      className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-xs font-semibold whitespace-nowrap ${classes}`}
    >
      {status}
    </span>
  );
}
