import type { MetadataRoute } from "next";

/** Lets phones show the church logo and name when the site is added to a home screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Stonehill Seventh-day Adventist Church",
    short_name: "Stonehill SDA",
    start_url: "/",
    display: "browser",
    background_color: "#ffffff",
    theme_color: "#1e3f66",
    icons: [
      { src: "/icon-192.png", sizes: "192x192", type: "image/png" },
      { src: "/icon-512.png", sizes: "512x512", type: "image/png" },
    ],
  };
}
