"use client";

import React, { useState } from "react";

interface TechImageProps {
  src: string;
  alt: string;
  className?: string;
  priority?: boolean;
}

export default function TechImage({
  src,
  alt,
  className = "object-contain",
  priority = false,
}: TechImageProps) {
  const [prevSrc, setPrevSrc] = useState(src);
  const [imgSrc, setImgSrc] = useState(src || "/images/loading-animation.png");
  const [triedThumb, setTriedThumb] = useState(false);

  if (src !== prevSrc) {
    setPrevSrc(src);
    setImgSrc(src || "/images/loading-animation.png");
    setTriedThumb(false);
  }

  const handleError = () => {
    if (!triedThumb && imgSrc.includes("-500x500.")) {
      setTriedThumb(true);
      setImgSrc(
        imgSrc
          .replace("-500x500.webp", "-228x228.webp")
          .replace("-500x500.jpg", "-228x228.jpg")
          .replace("-500x500.png", "-228x228.png")
      );
    } else if (imgSrc !== "/globe.svg") {
      setImgSrc("/globe.svg");
    }
  };

  return (
    // eslint-disable-next-line @next/next/no-img-element
    <img
      src={imgSrc}
      alt={alt}
      loading={priority ? "eager" : "lazy"}
      decoding="async"
      onError={handleError}
      className={`w-full h-full ${className}`}
    />
  );
}
