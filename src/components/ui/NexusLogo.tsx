import { useState, useEffect } from "react";
import rawLogo from "@/assets/logo.png";

let cachedTransparentUrl: string | null = null;

export function NexusLogo({
  size = 36,
  className = "",
  animated = true,
}: {
  size?: number;
  className?: string;
  animated?: boolean;
}) {
  const [imgSrc, setImgSrc] = useState<string>(cachedTransparentUrl || rawLogo);

  useEffect(() => {
    if (cachedTransparentUrl) {
      setImgSrc(cachedTransparentUrl);
      return;
    }

    const img = new Image();
    img.crossOrigin = "anonymous";
    img.src = rawLogo;
    img.onload = () => {
      try {
        const canvas = document.createElement("canvas");
        const ctx = canvas.getContext("2d", { willReadFrequently: true });
        if (!ctx) return;

        canvas.width = img.naturalWidth || 512;
        canvas.height = img.naturalHeight || 512;
        ctx.drawImage(img, 0, 0);

        const imgData = ctx.getImageData(0, 0, canvas.width, canvas.height);
        const data = imgData.data;

        // Cleanly remove solid white / off-white background with smooth alpha feathering
        for (let i = 0; i < data.length; i += 4) {
          const r = data[i];
          const g = data[i + 1];
          const b = data[i + 2];

          const brightness = (r + g + b) / 3;
          if (brightness > 225) {
            const alphaFactor = Math.max(0, 1 - (brightness - 225) / 30);
            data[i + 3] = Math.round(data[i + 3] * alphaFactor);
          }
        }

        ctx.putImageData(imgData, 0, 0);
        const transparentDataUrl = canvas.toDataURL("image/png");
        cachedTransparentUrl = transparentDataUrl;
        setImgSrc(transparentDataUrl);
      } catch (err) {
        console.error("Failed to make logo transparent", err);
      }
    };
  }, []);

  return (
    <div
      className={`relative inline-flex items-center justify-center shrink-0 transition-transform duration-300 hover:scale-105 ${
        animated ? "group" : ""
      } ${className}`}
      style={{ width: `${size}px`, height: `${size}px` }}
    >
      {/* Clean Corporate Modern Nexus Loop - 100% Background-Free */}
      <img
        src={imgSrc}
        alt="Nexus BI Official Logo"
        className="size-full object-contain drop-shadow-sm dark:drop-shadow-[0_0_12px_rgba(14,165,233,0.4)] transition-all duration-300 group-hover:drop-shadow-[0_0_16px_rgba(14,165,233,0.65)]"
        width={size}
        height={size}
      />
    </div>
  );
}
