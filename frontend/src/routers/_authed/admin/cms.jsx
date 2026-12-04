import { createFileRoute } from "@tanstack/react-router";
import { PagesPanel } from "@/components/admin/PagesPanel";

export const Route = createFileRoute("/_authed/admin/cms")({
  component: PagesPanel,
});