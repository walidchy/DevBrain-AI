import Header from "@/components/Header";
import RepositoryWorkbench from "@/components/RepositoryWorkbench";
export default async function RepositoryPage({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return (
    <>
      <Header page="workspace" />
      <RepositoryWorkbench id={id} />
    </>
  );
}
