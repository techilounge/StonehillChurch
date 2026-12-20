import * as React from "react";

export function getAutoFocalPoint(imageUrl: string): { x: number; y: number } {
  if (!imageUrl) return { x: 50, y: 50 };
  const lower = imageUrl.toLowerCase();
  
  if (
    lower.includes("portrait") ||
    lower.includes("face") ||
    lower.includes("person") ||
    lower.includes("leader") ||
    lower.includes("avatar") ||
    lower.includes("profile")
  ) {
    return { x: 50, y: 35 }; // Face is usually in the upper-middle region
  }
  
  if (
    lower.includes("group") ||
    lower.includes("members") ||
    lower.includes("crowd") ||
    lower.includes("audience") ||
    lower.includes("choir")
  ) {
    return { x: 50, y: 45 }; // Group photos are usually slightly upper centered
  }
  
  return { x: 50, y: 50 }; // Center weighted by default
}

export function resolveImageStyles(
  aspectRatio: string | undefined,
  focalX: number | undefined,
  focalY: number | undefined,
  defaultRatio: string,
  imageUrl?: string
): React.CSSProperties {
  const finalRatio = aspectRatio && aspectRatio !== "default" ? aspectRatio : defaultRatio;
  
  // If focal point isn't explicitly set, try auto-detection
  let fx = 50;
  let fy = 50;
  if (typeof focalX === "number" && typeof focalY === "number") {
    fx = focalX;
    fy = focalY;
  } else if (imageUrl) {
    const autoPt = getAutoFocalPoint(imageUrl);
    fx = autoPt.x;
    fy = autoPt.y;
  }
  
  const style: React.CSSProperties = {
    objectFit: "cover",
    objectPosition: `${fx}% ${fy}%`,
  };
  
  if (finalRatio && finalRatio !== "auto") {
    const parts = finalRatio.split(":");
    if (parts.length === 2) {
      style.aspectRatio = `${parts[0]} / ${parts[1]}`;
    }
  }
  
  return style;
}

export type ImageCropSettings = {
  aspectRatio?: string | null;
  focalPointX?: number | null;
  focalPointY?: number | null;
  focalPointAuto?: boolean | null;
};

/**
 * How an image with these crop settings is shown, shared by the public pages
 * and the admin crop preview so the two always match.
 *
 * - ratio "auto" (Original ratio / no crop), or "default" where the module's
 *   default is "auto": the whole image is shown, never cropped (flyers keep
 *   their text);
 * - "16:9", "4:3", "1:1": cropped to that shape around the focal point.
 */
export function resolveImageDisplay(
  settings: ImageCropSettings,
  imageUrl: string,
  defaultRatio = "auto",
): { ratio: string | null; cssAspectRatio: string | null; objectPosition: string } {
  const chosen = settings.aspectRatio && settings.aspectRatio !== "default" ? settings.aspectRatio : defaultRatio;
  const parts = chosen.split(":");
  const ratio = parts.length === 2 && Number(parts[0]) > 0 && Number(parts[1]) > 0 ? chosen : null;

  const manual =
    settings.focalPointAuto === false &&
    typeof settings.focalPointX === "number" &&
    typeof settings.focalPointY === "number";
  const point = manual
    ? { x: settings.focalPointX as number, y: settings.focalPointY as number }
    : getAutoFocalPoint(imageUrl);

  return {
    ratio,
    cssAspectRatio: ratio ? `${parts[0]} / ${parts[1]}` : null,
    objectPosition: `${point.x}% ${point.y}%`,
  };
}
