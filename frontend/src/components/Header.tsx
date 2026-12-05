import Link from "next/link";
import { ArrowUpRight, Layers3 } from "lucide-react";
import ThemeToggle from "./ThemeToggle";

export function Brand() {
  return (
    <Link href="/" className="brand" aria-label="DevBrain AI home">
      <span className="brand-icon">
        <Layers3 size={22} strokeWidth={2.5} />
      </span>
      DevBrain <span className="brand-ai">AI</span>
    </Link>
  );
}

export default function Header({
  page = "overview",
}: {
  page?: "overview" | "workspace" | "roadmap";
}) {
  const workspace = page === "workspace";
  return (
    <header className="top">
      <div className="wrap navbar">
        <Brand />
        <nav aria-label="Main navigation">
          <Link
            href="/"
            aria-current={page === "overview" ? "page" : undefined}
          >
            Overview
          </Link>
          <Link href="/#architecture">Architecture</Link>
          <Link
            href="/roadmap"
            aria-current={page === "roadmap" ? "page" : undefined}
          >
            Roadmap
          </Link>
        </nav>
        <div className="nav-actions">
          <ThemeToggle />
          <Link
            className="button nav-cta"
            href={workspace ? "/" : "/dashboard"}
          >
            {workspace ? "Overview" : "Workspace"} <ArrowUpRight size={15} />
          </Link>
        </div>
      </div>
    </header>
  );
}
