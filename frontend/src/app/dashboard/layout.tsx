import WorkspaceData from "@/components/WorkspaceData";
import WorkspaceShell from "@/components/WorkspaceShell";
export default function Layout({ children }: { children: React.ReactNode }) {
  return (
    <WorkspaceData>
      <WorkspaceShell>{children}</WorkspaceShell>
    </WorkspaceData>
  );
}
