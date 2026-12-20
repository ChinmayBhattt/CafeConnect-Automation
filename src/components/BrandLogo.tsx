import { Coffee } from "lucide-react";

interface BrandLogoProps {
  name?: string;
  logoUrl?: string;
  subtitle?: string;
  size?: "sm" | "md" | "lg";
}

export function BrandLogo({
  name = "CafeConnect",
  logoUrl,
  subtitle,
  size = "md",
}: BrandLogoProps) {
  const iconBox =
    size === "lg"
      ? "h-12 w-12 rounded-2xl"
      : size === "sm"
        ? "h-8 w-8 rounded-lg"
        : "h-10 w-10 rounded-xl";
  const iconSize = size === "lg" ? 24 : size === "sm" ? 16 : 20;
  const titleClass =
    size === "lg" ? "text-2xl" : size === "sm" ? "text-base" : "text-lg";

  return (
    <div className="flex items-center gap-3">
      {logoUrl ? (
        <img
          src={logoUrl}
          alt={name}
          className={`${iconBox} object-cover border border-cream-200 bg-white`}
        />
      ) : (
        <div
          className={`${iconBox} flex items-center justify-center bg-coffee-700 text-cream-50 shadow-sm`}
        >
          <Coffee size={iconSize} strokeWidth={2} />
        </div>
      )}
      <div className="leading-tight">
        <span className={`block font-serif font-bold tracking-tight text-coffee-900 ${titleClass}`}>
          {name}
        </span>
        {subtitle && (
          <span className="block text-xs font-medium text-coffee-400">
            {subtitle}
          </span>
        )}
      </div>
    </div>
  );
}
