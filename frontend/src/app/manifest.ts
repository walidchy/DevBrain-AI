import type { MetadataRoute } from "next";

export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "DevBrain AI",
    short_name: "DevBrain",
    description:
      "A local software engineering workbench for understanding codebases.",
    start_url: "/dashboard",
    display: "standalone",
    background_color: "#090c13",
    theme_color: "#090c13",
    icons: [
      { src: "/icon.svg", type: "image/svg+xml", sizes: "any" },
      { src: "/apple-icon.png", type: "image/png", sizes: "180x180" },
    ],
  };
}
