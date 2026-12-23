"use client";
import { useMemo, useState, type CSSProperties } from "react";
import { colorOf, families, type Family } from "@/lib/languages";
import type { SourceFile } from "@/lib/catalog";
import { squarify, type Box } from "@/lib/treemap";

type Style = CSSProperties & { "--file": string };
type MapFile = Pick<SourceFile, "path" | "language" | "lines">;
const wide: Box = { x: 0, y: 0, width: 1000, height: 420 };
const tall: Box = { x: 0, y: 0, width: 400, height: 460 };
const label = 21;

type Placed = MapFile & Box;
type Folder = Box & { name: string; files: Placed[]; title: boolean };
function layout(files: MapFile[], area: Box): Folder[] {
  const groups = Map.groupBy(files, (file) =>
    file.path.includes("/") ? file.path.split("/")[0] : "Top level",
  );
  // A square root keeps one long file from covering the small ones.
  const weigh = (file: MapFile) => Math.sqrt(Math.max(4, file.lines));
  return squarify(
    [...groups].map(([name, members]) => ({
      name,
      members,
      weight: members.reduce((sum, file) => sum + weigh(file), 0),
    })),
    area,
  ).map(({ name, members, x, y, width, height }) => {
    const title = height > 54 && width > 48;
    const inner = {
      x: x + 3,
      y: y + (title ? label : 3),
      width: Math.max(0, width - 6),
      height: Math.max(0, height - (title ? label + 3 : 6)),
    };
    return {
      name,
      x,
      y,
      width,
      height,
      title,
      files: squarify(
        members.map((file) => ({ ...file, weight: weigh(file) })),
        inner,
      ),
    };
  });
}
function MapDrawing({
  files,
  list,
  area,
  hovered,
  hover,
  open,
}: {
  files: MapFile[];
  list: Family[];
  area: Box;
  hovered: string;
  hover: (path: string) => void;
  open?: (path: string) => void;
}) {
  const folders = useMemo(() => layout(files, area), [files, area]);
  return (
    <svg viewBox={`0 0 ${area.width} ${area.height}`} aria-hidden="true">
      {folders.map((folder) => (
        <g key={folder.name}>
          <rect
            className="map-folder"
            x={folder.x + 1}
            y={folder.y + 1}
            width={Math.max(0, folder.width - 2)}
            height={Math.max(0, folder.height - 2)}
            rx="5"
          />
          {folder.title && (
            <text
              className="map-folder-name"
              x={folder.x + 8}
              y={folder.y + 15}
            >
              {folder.name.slice(0, Math.floor((folder.width - 14) / 6.6))}
            </text>
          )}
          {folder.files.map((file) => {
            const name = file.path.split("/").at(-1)!;
            return (
              <g
                key={file.path}
                className={file.path === hovered ? "map-file on" : "map-file"}
                onPointerEnter={() => hover(file.path)}
                onClick={() => open?.(file.path)}
              >
                <rect
                  x={file.x + 1}
                  y={file.y + 1}
                  width={Math.max(0, file.width - 2)}
                  height={Math.max(0, file.height - 2)}
                  rx="3"
                  style={{ "--file": colorOf(file.language, list) } as Style}
                />
                {file.width > name.length * 6.3 + 12 && file.height > 20 && (
                  <text x={file.x + 8} y={file.y + 16}>
                    {name}
                  </text>
                )}
              </g>
            );
          })}
        </g>
      ))}
    </svg>
  );
}

/** Every indexed file as a block. The Explorer offers the same files as a tree. */
export default function RepositoryMap({
  files,
  open,
}: {
  files: MapFile[];
  open?: (path: string) => void;
}) {
  const [hovered, hover] = useState("");
  const list = useMemo(() => families(files), [files]);
  const current = files.find((file) => file.path === hovered);
  const props = { files, list, hovered, hover, open };
  return (
    <figure className="repo-map">
      <div
        role="img"
        aria-label={
          files.length +
          " indexed files, grouped by folder. " +
          list.map((f) => f.name + " " + f.files + " files").join(", ")
        }
        data-open={!!open}
        onPointerLeave={() => hover("")}
      >
        <div className="map-wide">
          <MapDrawing {...props} area={wide} />
        </div>
        <div className="map-tall">
          <MapDrawing {...props} area={tall} />
        </div>
      </div>
      <figcaption>
        {current ? (
          <span className="map-current">
            <i style={{ background: colorOf(current.language, list) }} />
            {current.path} · {current.lines.toLocaleString("en")} lines
          </span>
        ) : (
          list.map((family) => (
            <span key={family.name}>
              <i style={{ background: family.color }} />
              {family.name}
            </span>
          ))
        )}
      </figcaption>
    </figure>
  );
}
