import type { Metadata } from "next";
import "@fontsource-variable/dm-sans";
import "@fontsource/ibm-plex-mono/400.css";
import "./globals.css";
import "./catalog.css";

export const metadata: Metadata = {
  title: {
    default: "DevBrain AI · Repository intelligence",
    template: "%s · DevBrain AI",
  },
  description:
    "A local software engineering workbench for understanding codebases.",
};

// Apply a saved preference before first paint, including on a cold navigation.
const restoreTheme = `try{const t=localStorage.getItem("devbrain-theme");if(t==="light"||t==="dark")document.documentElement.dataset.theme=t}catch{}`;

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: restoreTheme }} />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        {children}
      </body>
    </html>
  );
}
