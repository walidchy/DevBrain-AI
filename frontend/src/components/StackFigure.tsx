"use client";
import { useState } from "react";
import { Database, Box, Monitor, ArrowRight } from "lucide-react";
const layers = [
  {
    name: "Interface",
    tech: "Next.js",
    detail: "Renders the workspace and forwards health checks.",
    Icon: Monitor,
  },
  {
    name: "Application",
    tech: "Spring Boot",
    detail: "Serves the API, authorizes previews and runs one scan worker.",
    Icon: Box,
  },
  {
    name: "Storage",
    tech: "PostgreSQL",
    detail: "Accepts authenticated connections from the API.",
    Icon: Database,
  },
];
export default function StackFigure() {
  const [active, choose] = useState(0);
  return (
    <figure className="runtime-map">
      <div>
        {layers.map(({ name, tech, Icon }, i) => (
          <div key={name}>
            <button
              aria-label={name}
              aria-pressed={active === i}
              onClick={() => choose(i)}
            >
              <Icon />
              <strong>{tech}</strong>
              <small>{name}</small>
            </button>
            {i < 2 && (
              <ArrowRight key={active + "-" + i} className="flow-arrow" />
            )}
          </div>
        ))}
      </div>
      <figcaption aria-live="polite">{layers[active].detail}</figcaption>
    </figure>
  );
}
