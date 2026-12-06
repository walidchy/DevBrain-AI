import Link from "next/link";
import { Brand } from "./Header";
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
      <small>{code}</small>
      <h1>{title}</h1>
      <p>{detail}</p>
      <div className="hero-actions">
        {retry && (
          <button className="button" onClick={retry}>
            Try again
          </button>
        )}
        <Link className="button primary" href="/dashboard">
          Back to workspace
        </Link>
      </div>
    </main>
  );
}
