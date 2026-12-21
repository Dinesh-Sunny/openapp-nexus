import type { MetadataRoute } from "next";

// Lets people install Openapp on a phone or desktop like an app.
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Openapp",
    short_name: "Openapp",
    description:
      "Find what you can win and let agents do the work. You only say yes.",
    start_url: "/studio",
    display: "standalone",
    background_color: "#f9f7f5", // design-allow: manifest needs a literal colour
    theme_color: "#f9f7f5", // design-allow: manifest needs a literal colour
    icons: [
      { src: "/icon.svg", sizes: "any", type: "image/svg+xml" },
      { src: "/apple-icon.png", sizes: "180x180", type: "image/png" },
    ],
  };
}
