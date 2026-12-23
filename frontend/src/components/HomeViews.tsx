"use client";
import { useState } from "react";
import {
  Braces,
  CircleGauge,
  FunctionSquare,
  LayoutGrid,
  ListTree,
  Search,
  TextSearch,
} from "lucide-react";
import FilePath from "./FilePath";
import Measure from "./Measure";
import RepositoryMap from "./RepositoryMap";
import demo from "@/lib/demo.json";

const views = [
  {
    name: "Map",
    Icon: LayoutGrid,
    title: "See the shape before you read",
    text: "Every indexed file is a block in its folder. A click opens it in the explorer, with its line numbers and its fingerprint.",
  },
  {
    name: "Outline",
    Icon: ListTree,
    title: "Jump to a definition",
    text: "Python, JavaScript and TypeScript are parsed into classes, functions and types. Each one keeps its line range.",
  },
  {
    name: "Search",
    Icon: TextSearch,
    title: "Find words and identifiers",
    text: "PostgreSQL ranks passages of the indexed source. Camel case and underscores count as separate words.",
  },
  {
    name: "Quality",
    Icon: CircleGauge,
    title: "Know what deserves a second look",
    text: "Long functions and long parameter lists become review prompts, with the number that was measured.",
  },
] as const;
type Name = (typeof views)[number]["name"];

function Outline() {
  return (
    <div className="home-outline">
      <p>
        <FilePath path={demo.outline.path} />
      </p>
      <ul>
        {demo.outline.definitions.map((item) => {
          const Icon = ["class", "interface", "type"].includes(item.kind)
            ? Braces
            : FunctionSquare;
          return (
            <li key={item.name + item.start_line} data-nested={item.nested}>
              <Icon />
              <strong>{item.name}</strong>
              <span>{item.kind}</span>
              <code>
                L{item.start_line}–{item.end_line}
              </code>
            </li>
          );
        })}
      </ul>
    </div>
  );
}
function Found() {
  return (
    <div className="home-search">
      <p className="search-box">
        <Search /> {demo.search.query}
      </p>
      <ol>
        {demo.search.passages.map((passage) => (
          <li key={passage.path + passage.start_line}>
            <FilePath path={passage.path} />
            <code>
              L{passage.start_line}–{passage.end_line}
            </code>
          </li>
        ))}
      </ol>
    </div>
  );
}
function Findings() {
  return (
    <ul className="findings">
      {demo.findings.map((finding) => (
        <li key={finding.name}>
          <Measure finding={finding} />
        </li>
      ))}
    </ul>
  );
}

export default function HomeViews() {
  const [active, choose] = useState<Name>("Map");
  const view = views.find((item) => item.name === active)!;
  return (
    <div className="home-views">
      <div className="home-view-tabs" role="group" aria-label="Product views">
        {views.map(({ name, Icon, title, text }) => (
          <button
            key={name}
            aria-pressed={name === active}
            onClick={() => choose(name)}
          >
            <Icon />
            <span>
              <strong>{title}</strong>
              <small>{text}</small>
            </span>
          </button>
        ))}
      </div>
      <figure className="home-view card" key={active}>
        <div className="card-head">
          <h3>
            <view.Icon /> {active}
          </h3>
          <span className="chip">{demo.name}</span>
        </div>
        <div className="card-body">
          {active === "Map" ? (
            <RepositoryMap files={demo.files} />
          ) : active === "Outline" ? (
            <Outline />
          ) : active === "Search" ? (
            <Found />
          ) : (
            <Findings />
          )}
        </div>
      </figure>
    </div>
  );
}
