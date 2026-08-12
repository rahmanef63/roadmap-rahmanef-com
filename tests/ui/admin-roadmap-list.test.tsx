// /admin, gate and all. The four gate states are the feature (CHECKLIST §6),
// and the one that matters most is the third: a refused visitor must see a
// message and NO admin control, because the gate renders no children — nothing
// mounts a query that could only fail.
import { beforeEach, expect, test, vi } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import type { FunctionReturnType } from "convex/server";
import { api } from "@/convex/_generated/api";
import { ToastProvider } from "@/components/toast";
import { AdminGate } from "@/app/admin/admin-gate";
import { RoadmapList } from "@/components/admin/roadmap-list";
import { expectNoA11yViolations } from "./axe";
import { mutation, resetConvexMock, stubQuery } from "./fixtures";

// Argument-aware: this screen issues two queries (see ./fixtures).
vi.mock("convex/react", async () => (await import("./fixtures")).convexReact());

const push = vi.fn();
vi.mock("next/navigation", () => ({ useRouter: () => ({ push }) }));

// next/link needs an App Router context that jsdom has no reason to provide.
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

type Row = FunctionReturnType<typeof api.admin.roadmaps.list>[number];

const rows: Row[] = [
  {
    slug: "frontend",
    title: "Frontend Developer",
    tagline: "From your first HTML tag to a deployed React app.",
    group: undefined,
    order: 0,
    milestoneCount: 2,
    topicCount: 5,
    published: true,
  },
  {
    slug: "devops",
    title: "DevOps",
    tagline: "",
    group: "Ops",
    order: 1,
    milestoneCount: 0,
    topicCount: 0,
    published: false,
  },
];

beforeEach(() => {
  resetConvexMock();
  push.mockClear();
});

const renderAdmin = () =>
  render(
    <ToastProvider>
      <AdminGate>
        <RoadmapList />
      </AdminGate>
    </ToastProvider>,
  );

test("while `me` is loading it announces itself and shows nothing else", () => {
  renderAdmin();
  // `status` takes its name from the author — there is no "Loading admin" text
  // node to find, and the skeletons under it are aria-hidden.
  expect(screen.getByRole("status", { name: "Loading admin" })).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Create roadmap" })).toBeNull();
});

test("a signed-out visitor gets a way in, not an error", () => {
  stubQuery(api.users.me, null);
  renderAdmin();
  expect(screen.getByRole("link", { name: "Sign in" })).toHaveAttribute("href", "/login");
  expect(screen.queryByRole("button", { name: "Create roadmap" })).toBeNull();
});

test("a signed-in non-admin is told, and is given no controls", async () => {
  stubQuery(api.users.me, { email: "stranger@example.com", isAdmin: false });
  const { container } = renderAdmin();
  expect(screen.getByText("This account can't manage content.")).toBeInTheDocument();
  expect(screen.getByText("Signed in as stranger@example.com")).toBeInTheDocument();
  expect(screen.queryByRole("button", { name: "Create roadmap" })).toBeNull();
  expect(screen.queryByRole("list")).toBeNull();
  await expectNoA11yViolations(container);
});

test("an admin with no roadmaps is told what to do next", () => {
  stubQuery(api.users.me, { email: "owner@example.com", isAdmin: true });
  stubQuery(api.admin.roadmaps.list, []);
  renderAdmin();
  expect(screen.getByText("No roadmaps yet. Create the first one below.")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Create roadmap" })).toBeInTheDocument();
});

test("an admin sees every roadmap, drafts included, and can create one", async () => {
  stubQuery(api.users.me, { email: "owner@example.com", isAdmin: true });
  stubQuery(api.admin.roadmaps.list, rows);
  const create = mutation(api.admin.roadmaps.create).mockResolvedValue("new-roadmap");
  const { container } = renderAdmin();

  expect(screen.getByRole("link", { name: "Frontend Developer" })).toHaveAttribute(
    "href",
    "/admin/frontend",
  );
  // The word carries the state, so the word is what the test reads.
  expect(screen.getByText("Published")).toBeInTheDocument();
  expect(screen.getByText("Draft")).toBeInTheDocument();
  expect(screen.getByRole("button", { name: "Actions for DevOps" })).toBeInTheDocument();

  await userEvent.type(screen.getByRole("textbox", { name: "Roadmap title" }), "Data Engineer");
  await userEvent.click(screen.getByRole("button", { name: "Create roadmap" }));
  expect(create).toHaveBeenCalledWith({ title: "Data Engineer" });
  // create() answers with the slug it minted — the only place it is decided.
  expect(push).toHaveBeenCalledWith("/admin/new-roadmap");

  await expectNoA11yViolations(container);
});
