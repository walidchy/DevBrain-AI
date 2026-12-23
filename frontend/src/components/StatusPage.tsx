import Link from "next/link";
import { ArrowRight, RotateCw } from "lucide-react";
import { Brand } from "./Header";

/** A trace that stops before it reaches its file. */
function BrokenTrace({ code }: { code: string }) {
  return (
    <svg className="broken-trace" viewBox="0 0 640 220" aria-hidden="true">
      <path d="M0 176H92Q106 176 106 162V74Q106 60 120 60H168" />
      <path d="M0 196H214Q228 196 228 182V150" />
      <path d="M640 40H560Q546 40 546 54V146Q546 160 532 160H476" />
      <path d="M640 20H436Q422 20 422 34V62" />
      <path
        className="lost"
        d="M168 60H190M228 150V132M476 160H452M422 62V82"
      />
      <circle cx="168" cy="60" r="5" />
      <circle cx="228" cy="150" r="5" />
      <circle cx="476" cy="160" r="5" />
      <circle cx="422" cy="62" r="5" />
      <text x="325" y="140" textAnchor="middle">
        {code}
      </text>
    </svg>
  );
}
export default function StatusPage({
  code,
  title,
  detail,
  retry,
}: {
  code: string;
  title: string;
  detail: string;
  retry?: () => void;
}) {
  return (
    <main id="main" className="status-page">
      <Brand />
      <div>
        <p className="sr-only">Status {code}</p>
        <BrokenTrace code={code} />
        <h1>{title}</h1>
        <p>{detail}</p>
        <div className="hero-actions">
          {retry && (
            <button className="button large" onClick={retry}>
              <RotateCw /> Try again
            </button>
          )}
          <Link className="button primary large" href="/dashboard">
            Back to workspace <ArrowRight />
          </Link>
        </div>
      </div>
    </main>
  );
}
