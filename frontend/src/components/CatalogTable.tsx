"use client";
import { useState } from "react";
import Link from "next/link";
import { ArrowUpRight, FolderGit2, GitBranch, Search } from "lucide-react";
import { ago, date, type Repository } from "@/lib/catalog";
export default function CatalogTable({ items }: { items: Repository[] }) {
  const [query, search] = useState(""),
    [filter, scope] = useState("All"),
    [sort, order] = useState("Updated"),
    [page, setPage] = useState(0);
  const rows = items
    .filter(
      (r) =>
        r.name.toLowerCase().includes(query.toLowerCase()) &&
        (filter === "All" ||
          (filter === "Archived" ? r.archived : !r.archived)),
    )
    .sort((a, b) =>
      sort === "Name"
        ? a.name.localeCompare(b.name)
        : sort === "Files"
          ? (b.files ?? 0) - (a.files ?? 0)
          : (b.last_scan_at || b.imported_at).localeCompare(
              a.last_scan_at || a.imported_at,
            ),
    );
  const most = Math.max(1, ...items.map((r) => r.files ?? 0));
  const current = Math.min(page, Math.max(0, Math.ceil(rows.length / 10) - 1));
  return (
    <>
      <div className="table-tools">
        <label className="search-box">
          <Search />
          <input
            aria-label="Search repositories"
            placeholder="Find repository…"
            value={query}
            onChange={(e) => {
              search(e.target.value);
              setPage(0);
            }}
          />
        </label>
        <select
          aria-label="Repository status"
          value={filter}
          onChange={(e) => {
            scope(e.target.value);
            setPage(0);
          }}
        >
          {["All", "Active", "Archived"].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
        <select
          aria-label="Sort repositories"
          value={sort}
          onChange={(e) => order(e.target.value)}
        >
          {["Updated", "Name", "Files"].map((o) => (
            <option key={o}>{o}</option>
          ))}
        </select>
      </div>
      {!rows.length ? (
        <p className="card-body">
          No repositories match these filters.{" "}
          <button
            className="text-link"
            onClick={() => {
              search("");
              scope("All");
            }}
          >
            Clear filters
          </button>
        </p>
      ) : (
        <table className="catalog-table">
          <caption className="sr-only">Local repositories</caption>
          <thead>
            <tr>
              <th>Repository</th>
              <th>Branch</th>
              <th>Files</th>
              <th>Scan status</th>
              <th className="last-scan">Last index</th>
            </tr>
          </thead>
          <tbody>
            {rows.slice(current * 10, current * 10 + 10).map((r) => (
              <tr key={r.id}>
                <th scope="row">
                  <Link
                    prefetch={false}
                    href={"/dashboard/repositories/" + r.id}
                  >
                    <FolderGit2 />
                    <span>
                      <strong>{r.name}</strong>
                      {r.description && <small>{r.description}</small>}
                    </span>
                    <ArrowUpRight />
                  </Link>
                </th>
                <td>
                  <span className="branch">
                    <GitBranch /> <code>{r.branch || "—"}</code>
                  </span>
                </td>
                <td className="file-count">
                  {r.files?.toLocaleString("en") ?? "—"}
                  <i aria-hidden="true">
                    <b style={{ width: (100 * (r.files ?? 0)) / most + "%" }} />
                  </i>
                </td>
                <td>
                  <span className={"state state-" + r.scan_state}>
                    {r.archived ? "Archived" : r.scan_state}
                  </span>
                </td>
                <td className="last-scan">
                  {r.last_scan_at ? (
                    <time
                      dateTime={r.last_scan_at}
                      title={date(r.last_scan_at)}
                    >
                      {ago(r.last_scan_at)}
                    </time>
                  ) : (
                    "Pending"
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      {rows.length > 10 && (
        <div className="pager">
          <button disabled={!current} onClick={() => setPage(current - 1)}>
            Previous
          </button>{" "}
          {current + 1} / {Math.ceil(rows.length / 10)}{" "}
          <button
            disabled={(current + 1) * 10 >= rows.length}
            onClick={() => setPage(current + 1)}
          >
            Next
          </button>
        </div>
      )}
    </>
  );
}
