"use client";
import { useId, useState } from "react";
import { Box, Crosshair, Database, Layers3, Monitor } from "lucide-react";

const layers = [
  {
    name: "Interface",
    tech: "Next.js",
    detail: "Renders the workspace and forwards health checks.",
    Icon: Monitor,
    y: 51,
  },
  {
    name: "Application",
    tech: "Spring Boot",
    detail: "Serves the API and checks its database connection.",
    Icon: Box,
    y: 115,
  },
  {
    name: "Storage",
    tech: "PostgreSQL",
    detail: "Accepts authenticated connections from the API.",
    Icon: Database,
    y: 179,
  },
];

export default function StackFigure() {
  const [active, select] = useState(0);
  const id = useId().replace(/:/g, "");
  return (
    <figure className="figure">
      <div className="fig-head">
        <span>
          <Crosshair size={15} /> SYSTEM TOPOLOGY
        </span>
      </div>
      <div className="schematic">
        <svg
          viewBox="0 0 450 310"
          role="img"
          aria-label="Exploded view of the three local runtime layers"
        >
          <defs>
            <pattern
              id={id + "mesh"}
              width="17"
              height="17"
              patternUnits="userSpaceOnUse"
              patternTransform="matrix(1 .48 -1 .48 0 0)"
            >
              <path
                d="M17 0H0V17"
                fill="none"
                stroke="var(--mesh)"
                strokeWidth=".9"
              />
            </pattern>
            <linearGradient
              id={id + "plate"}
              x2="1"
              y2="1"
              gradientUnits="objectBoundingBox"
            >
              <stop stopColor="var(--plate-top)" />
              <stop offset="1" stopColor="var(--plate-end)" />
            </linearGradient>
          </defs>
          <g stroke="var(--trace)" fill="none" strokeDasharray="3 6">
            <path d="M64 104v123m98-170v124m98-77v124m-98-76v120" />
          </g>
          {[2, 1, 0].map((i) => {
            const y = layers[i].y;
            const outline = i === active ? "var(--accent)" : "var(--edge)";
            return (
              <g key={i} transform={`translate(0 ${y})`} strokeLinejoin="round">
                <path
                  d="m60 49 102 49 102-49v12l-102 49L60 61Z"
                  fill="var(--plate-side)"
                  stroke={outline}
                />
                <path
                  d="m60 49 102-49 102 49-102 49Z"
                  fill={`url(#${id}plate)`}
                  stroke={outline}
                />
                <path d="m64 49 98-47 98 47-98 47Z" fill={`url(#${id}mesh)`} />
                <path
                  d="m78 49 84-40 84 40-84 40Z"
                  fill="none"
                  stroke={outline}
                  opacity=".65"
                />
                <path d="m253 45 32-16h24" fill="none" stroke={outline} />
                <circle cx="309" cy="29" r="2.5" fill={outline} />
                <text x="320" y="31" className="svg-label">
                  {layers[i].name.toUpperCase()}
                </text>
                <text x="320" y="46" className="svg-sub">
                  {layers[i].tech}
                </text>
                {i === 0 && (
                  <g
                    transform="matrix(1 .48 -1 .48 162 28)"
                    fill="none"
                    stroke="var(--accent)"
                    strokeWidth="2.6"
                  >
                    <rect
                      x="0"
                      y="0"
                      width="43"
                      height="43"
                      rx="5"
                      fill="var(--plate-side)"
                    />
                    <path d="m16 12-8 9 8 9m11-18 8 9-8 9m-3-21-5 24" />
                  </g>
                )}
              </g>
            );
          })}
        </svg>
      </div>
      <div className="layer-tabs" aria-label="Inspect a layer">
        {layers.map(({ name, Icon }, i) => (
          <button
            key={name}
            aria-pressed={active === i}
            onClick={() => select(i)}
          >
            <Icon size={14} />
            {name}
          </button>
        ))}
      </div>
      <figcaption aria-live="polite">
        <Layers3 size={14} />
        {layers[active].detail}
      </figcaption>
    </figure>
  );
}
