import React from "react";

interface BrandLogoProps {
  variant?: "dark" | "light";
  compact?: boolean;
}

export default function BrandLogo({ variant = "light", compact = false }: BrandLogoProps) {
  return (
    <div className="inline-flex items-center select-none group">
      <div
        className={`relative flex items-center justify-center transition-transform duration-200 group-hover:scale-[1.02] ${
          variant === "dark"
            ? "bg-white px-3 py-1.5 rounded-xl shadow-sm"
            : ""
        }`}
      >
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/Logo.png"
          alt="Kenabecha"
          className={compact ? "h-8 sm:h-9 w-auto object-contain" : "h-9 sm:h-11 w-auto object-contain"}
        />
      </div>
    </div>
  );
}
