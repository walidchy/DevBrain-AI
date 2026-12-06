"use client";
import StatusPage from "@/components/StatusPage";
export default function ErrorPage({
  reset,
}: {
  error: Error;
  reset: () => void;
}) {
  return (
    <StatusPage
      code="500"
      title="This view could not load"
      detail="Retry the view or return to the workspace to check service health."
      retry={reset}
    />
  );
}
