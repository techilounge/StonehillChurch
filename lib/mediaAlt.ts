/** What the media picker hands back besides the image address. */
export type PickedMedia = { altText: string };

/**
 * The alt text to use after an editor picks an image from the media library.
 *
 * - A new image takes the alt text saved with it in Media, so editors do not
 *   have to type it again.
 * - Re-picking the same image keeps whatever the editor wrote here.
 * - A new image without alt text in Media clears the old alt text, which
 *   described a different picture; the form then asks for one.
 */
export function altForPickedImage({
  previousUrl,
  previousAlt,
  pickedUrl,
  media,
}: {
  previousUrl: string | null | undefined;
  previousAlt: string | null | undefined;
  pickedUrl: string;
  media: PickedMedia | null | undefined;
}): string {
  const mediaAlt = media?.altText?.trim() ?? "";
  if ((previousUrl ?? "") === pickedUrl && (previousAlt ?? "").trim()) return previousAlt ?? "";
  return mediaAlt;
}
