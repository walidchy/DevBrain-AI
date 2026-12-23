import type { Metadata, Viewport } from "next";
import "./styles/base.css";
import "./styles/site.css";
import "./styles/shell.css";
import "./styles/repository.css";

export const metadata: Metadata = {
  metadataBase: new URL("http://127.0.0.1:3200"),
  title: {
    default: "DevBrain AI · Repository intelligence",
    template: "%s · DevBrain AI",
  },
  description:
    "A local software engineering workbench for understanding codebases.",
};
export const viewport: Viewport = {
  themeColor: [
    { media: "(prefers-color-scheme: light)", color: "#f4f6fa" },
    { media: "(prefers-color-scheme: dark)", color: "#090c13" },
  ],
};

// Runs before first paint. It applies a saved theme and keeps the opening mark
// to the first page of a browser session.
const prepare = `const d=document.documentElement.dataset;try{const t=localStorage.getItem("devbrain-theme");if(t==="light"||t==="dark")d.theme=t}catch{}try{if(sessionStorage.getItem("devbrain-opened"))d.opened="";sessionStorage.setItem("devbrain-opened","1")}catch{}`;

export default function Layout({
  children,
}: Readonly<{ children: React.ReactNode }>) {
  return (
    <html lang="en" suppressHydrationWarning>
      <head>
        <script dangerouslySetInnerHTML={{ __html: prepare }} />
      </head>
      <body>
        <a className="skip" href="#main">
          Skip to content
        </a>
        {children}
        <div className="opening" aria-hidden="true">
          <svg viewBox="0 0 33 32">
            <path d="M4 5h10l10 10v5h-5v-3L12 10H9v13h6v5H4z" />
            <path d="M16 4h8l5 5v5h-5v-3l-3-3h-5z" />
          </svg>
        </div>
      </body>
    </html>
  );
}
