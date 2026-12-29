"use client";

import React, { useState, useEffect } from "react";

interface PageLoaderProps {
  message?: string;
  isInitialOnly?: boolean;
}

export default function PageLoader({
  message = "Loading Kenabecha...",
  isInitialOnly = true,
}: PageLoaderProps) {
  const [visible, setVisible] = useState(true);

  useEffect(() => {
    if (isInitialOnly) {
      const timer = setTimeout(() => {
        setVisible(false);
      }, 380);
      return () => clearTimeout(timer);
    }
  }, [isInitialOnly]);

  if (!visible) return null;

  return (
    <div
      id="kb-global-loader"
      className="fixed inset-0 z-50 flex flex-col items-center justify-center bg-[#faf8f4]/95 backdrop-blur-md transition-opacity duration-300"
    >
      <div className="flex flex-col items-center">
        {/* eslint-disable-next-line @next/next/no-img-element */}
        <img
          src="/images/brand-icon.png"
          alt="Kenabecha"
          className="w-20 h-20 object-contain animate-pulse"
        />
        <div className="w-44 h-1.5 bg-stone-200 rounded-full overflow-hidden mt-4">
          <div className="h-full bg-gradient-to-r from-[#114021] via-[#2a7221] to-[#d95d16] rounded-full animate-[shimmer_1.1s_infinite] w-full" />
        </div>
        <p className="mt-3 text-xs font-bold text-[#114021] tracking-wide">
          {message}
        </p>
      </div>
    </div>
  );
}
