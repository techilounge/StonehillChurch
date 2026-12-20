import Image from "next/image";
import { resolveImageDisplay, type ImageCropSettings } from "@/lib/mediaHandling";
import { cn } from "@/lib/utils";

type ContentImageProps = ImageCropSettings & {
  imageUrl: string;
  alt: string;
  className?: string;
  priority?: boolean;
};

/**
 * The main image on an event or announcement page, shown the way the editor's
 * crop preview shows it: the whole image at its original ratio (flyers stay
 * readable), or cropped to the chosen ratio around the focal point.
 */
export function ContentImage({ imageUrl, alt, className, priority, ...settings }: ContentImageProps) {
  const display = resolveImageDisplay(settings, imageUrl);

  if (!display.cssAspectRatio) {
    // A plain <img> so the browser uses the file's real size: next/image's
    // srcset made a 576×1037 flyer render about 216px wide. Capped to the
    // column width and the screen height, keeping its shape.
    return (
      // eslint-disable-next-line @next/next/no-img-element
      <img
        src={imageUrl}
        alt={alt}
        loading={priority ? "eager" : "lazy"}
        decoding="async"
        className={cn("mx-auto block h-auto max-h-[85vh] w-auto max-w-full rounded-2xl", className)}
      />
    );
  }

  return (
    <div
      className={cn("relative w-full overflow-hidden rounded-2xl bg-slate-100", className)}
      style={{ aspectRatio: display.cssAspectRatio }}
    >
      <Image
        src={imageUrl}
        alt={alt}
        fill
        sizes="(min-width: 1024px) 720px, 100vw"
        priority={priority}
        className="object-cover"
        style={{ objectPosition: display.objectPosition }}
      />
    </div>
  );
}
