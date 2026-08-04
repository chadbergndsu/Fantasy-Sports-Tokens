import { Outlet, createFileRoute, redirect } from "@tanstack/react-router";
import { isSportId } from "@/lib/fantasy/sports";

export const Route = createFileRoute("/sport/$sportId")({
  beforeLoad: ({ params }) => {
    if (!isSportId(params.sportId)) {
      throw redirect({ to: "/" });
    }
  },
  component: SportLayout,
});

function SportLayout() {
  return <Outlet />;
}
