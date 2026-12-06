import StatusPage from "@/components/StatusPage";
export default function Missing() {
  return (
    <StatusPage
      code="404"
      title="Page unavailable"
      detail="Check the address or choose a repository from the workspace."
    />
  );
}
