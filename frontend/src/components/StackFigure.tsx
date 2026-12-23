"use client";
import { useState } from "react";
import { Database, Box, Monitor } from "lucide-react";

const layers = [
  {
    name: "Interface",
    tech: "Next.js",
    port: "3200",
    detail:
      "Renders the workspace, keeps the session in an HttpOnly cookie and forwards requests from its own origin.",
    Icon: Monitor,
  },
  {
    name: "Application",
    tech: "Spring Boot",
    port: "8180",
    detail:
      "Serves the API, authorizes previews and runs one scan worker with its Python and Node analyzers.",
    Icon: Box,
  },
  {
    name: "Storage",
    tech: "PostgreSQL",
    port: "55432",
    detail:
      "Accepts authenticated connections from the API and keeps the catalog, symbols and search index.",
    Icon: Database,
  },
];
export default function StackFigure() {
  const [active, choose] = useState(0);
  return (
    <figure className="runtime-map">
      <div>
        {layers.map(({ name, tech, port, Icon }, i) => (
          <button
            key={name}
            aria-label={name}
            aria-pressed={active === i}
            onClick={() => choose(i)}
          >
            <Icon />
            <strong>{tech}</strong>
            <small>{name}</small>
            <code>127.0.0.1:{port}</code>
          </button>
        ))}
      </div>
      <figcaption aria-live="polite">{layers[active].detail}</figcaption>
    </figure>
  );
}
