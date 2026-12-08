import RepositoryLibrary from "@/components/RepositoryLibrary";

export default function RepositoryPage() {
  return (
    <main className="workspace-body work-content" id="main">
      <div className="page-heading">
        <h1>Repositories</h1>
        <p>Manage authorized local repositories and indexes.</p>
      </div>
      <RepositoryLibrary />
    </main>
  );
}
