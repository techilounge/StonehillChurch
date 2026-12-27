import { describe, expect, it } from "vitest";
import { altForPickedImage } from "@/lib/mediaAlt";

describe("altForPickedImage", () => {
  it("uses the media library alt text for a newly picked image", () => {
    expect(altForPickedImage({ previousUrl: "", previousAlt: "", pickedUrl: "https://x/a.jpg", media: { altText: " Children singing " } })).toBe("Children singing");
  });

  it("replaces the alt text of the image it replaces", () => {
    expect(altForPickedImage({ previousUrl: "https://x/old.jpg", previousAlt: "Old picture", pickedUrl: "https://x/a.jpg", media: { altText: "New picture" } })).toBe("New picture");
  });

  it("keeps the editor's alt text when the same image is picked again", () => {
    expect(altForPickedImage({ previousUrl: "https://x/a.jpg", previousAlt: "Edited here", pickedUrl: "https://x/a.jpg", media: { altText: "From media" } })).toBe("Edited here");
  });

  it("clears stale alt text when the new image has none in Media", () => {
    expect(altForPickedImage({ previousUrl: "https://x/old.jpg", previousAlt: "Old picture", pickedUrl: "https://x/a.jpg", media: { altText: "" } })).toBe("");
    expect(altForPickedImage({ previousUrl: undefined, previousAlt: undefined, pickedUrl: "https://x/a.jpg", media: undefined })).toBe("");
  });

  it("fills empty alt text even for the same image", () => {
    expect(altForPickedImage({ previousUrl: "https://x/a.jpg", previousAlt: "", pickedUrl: "https://x/a.jpg", media: { altText: "From media" } })).toBe("From media");
  });
});
