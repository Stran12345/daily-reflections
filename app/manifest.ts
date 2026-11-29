import type { MetadataRoute } from "next";
import { ICON_BACKGROUND } from "@/lib/app-icon";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Daily Reflections",
    short_name: "Reflections",
    description: "A private daily check-in.",
    start_url: "/",
    display: "standalone",
    background_color: ICON_BACKGROUND,
    theme_color: ICON_BACKGROUND,
    icons: [
      { src: "/icon/192", sizes: "192x192", type: "image/png" },
      { src: "/icon/512", sizes: "512x512", type: "image/png" },
    ],
  };
}
