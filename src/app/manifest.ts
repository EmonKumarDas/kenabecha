import type { MetadataRoute } from "next";

export const dynamic = "force-static";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Kenabecha — Tech & Electronics Store",
    short_name: "Kenabecha",
    description:
      "Complete Star Tech Bangladesh catalog at a flat 13% instant discount.",
    start_url: "/",
    display: "standalone",
    background_color: "#faf8f4",
    theme_color: "#114021",
    icons: [
      {
        src: "/images/brand-icon.png",
        sizes: "512x512",
        type: "image/png",
      },
    ],
  };
}
