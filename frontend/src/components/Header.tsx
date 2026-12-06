import Link from "next/link";
import { ArrowUpRight } from "lucide-react";
import ThemeToggle from "./ThemeToggle";
export function Brand() {
  return (
    <Link
      prefetch={false}
      href="/"
      className="brand"
      aria-label="DevBrain AI home"
    >
      <span aria-hidden="true" className="brand-mark" />
      DevBrain <span className="brand-suffix">AI</span>
    </Link>
  );
}
export default function Header({
  page = "overview",
}: {
  page?: "overview" | "roadmap" | "guide" | "workspace";
}) {
  return (
    <header className="public-header">
      <div className="wrap">
        <Brand />
        <nav aria-label="Product navigation">
          <Link prefetch={false} href="/#product">
            Product
          </Link>
          <Link
            prefetch={false}
            href="/roadmap"
            aria-current={page === "roadmap" ? "page" : undefined}
          >
            Roadmap
          </Link>
          <Link
            prefetch={false}
            href="/guide"
            aria-current={page === "guide" ? "page" : undefined}
          >
            Guide
          </Link>
        </nav>
        <div className="head-actions">
          <ThemeToggle />
          <Link prefetch={false} href="/dashboard" className="button">
            Workspace <ArrowUpRight size={14} />
          </Link>
        </div>
      </div>
    </header>
  );
}
