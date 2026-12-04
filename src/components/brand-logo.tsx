import Link from "next/link";
import { cn } from "@/lib/utils";
import { siteConfig } from "@/config/site";

interface BrandLogoProps {
  href?: string;
  size?: "sm" | "md" | "lg";
  showSubtitle?: boolean;
  className?: string;
}

export function BrandLogo({
  href = "/",
  size = "md",
  showSubtitle = false,
  className,
}: BrandLogoProps) {
  const iconDim = size === "lg" ? 40 : size === "sm" ? 28 : 34;
  const textSize =
    size === "lg" ? "text-2xl" : size === "sm" ? "text-base" : "text-xl";

  const content = (
    <span className={cn("inline-flex items-center gap-2.5 group", className)}>
      <svg
        width={iconDim}
        height={iconDim}
        viewBox="0 0 40 40"
        fill="none"
        xmlns="http://www.w3.org/2000/svg"
        className="shrink-0 transition-transform duration-200 group-hover:scale-105"
        aria-hidden="true"
      >
        <defs>
          <linearGradient id="ssLogoGrad" x1="0" y1="0" x2="40" y2="40" gradientUnits="userSpaceOnUse">
            <stop offset="0%" stopColor="#2563EB" />
            <stop offset="100%" stopColor="#0EA5E9" />
          </linearGradient>
        </defs>
        <rect width="40" height="40" rx="10" fill="url(#ssLogoGrad)" />
        {/* Stylized retail shelves + rising demand curve */}
        <rect x="8" y="26" width="24" height="3" rx="1.5" fill="white" fillOpacity="0.9" />
        <rect x="10" y="18" width="5" height="6" rx="1.2" fill="white" fillOpacity="0.85" />
        <rect x="17.5" y="14" width="5" height="10" rx="1.2" fill="white" fillOpacity="0.95" />
        <rect x="25" y="10" width="5" height="14" rx="1.2" fill="#BAE6FD" />
        <path
          d="M9 15.5L16 11.5L22 13L30 7.5"
          stroke="#FFFFFF"
          strokeWidth="2.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
        <circle cx="30" cy="7.5" r="2" fill="#FFFFFF" />
      </svg>
      <span className="flex flex-col leading-none">
        <span className={cn("font-bold tracking-tight text-foreground", textSize)}>
          {siteConfig.appName}
        </span>
        {showSubtitle && (
          <span className="text-[11px] font-medium text-muted-foreground mt-0.5">
            Retail Intelligence
          </span>
        )}
      </span>
    </span>
  );

  if (!href) return content;
  return <Link href={href}>{content}</Link>;
}
