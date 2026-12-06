import RepositoryWorkbench from "@/components/RepositoryWorkbench";
export default async function Page({
  params,
}: {
  params: Promise<{ id: string }>;
}) {
  const { id } = await params;
  return <RepositoryWorkbench id={id} />;
}
