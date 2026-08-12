// The board renders static content but reads its marks from Convex, so the
// hooks are mocked: this suite is about what a signed-in learner SEES (the
// marked topic, the percentage) and that opening a topic is reachable — the
// backend rules are pinned in tests/progress.test.ts.
import { expect, test, vi, beforeEach } from "vitest";
import { render, screen } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ToastProvider } from "@/components/toast";
import { RoadmapBoard } from "@/components/roadmap/roadmap-board";
import { frontend } from "./fixtures";
import { expectNoA11yViolations } from "./axe";

const setMark = vi.fn();

vi.mock("convex/react", () => ({
  useConvexAuth: () => ({ isAuthenticated: true, isLoading: false }),
  useQuery: () => [{ _id: "1", roadmap: "frontend", nodeId: "http", status: "done" }],
  useMutation: () => setMark,
}));

// next/link needs an App Router context that jsdom has no reason to provide.
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

beforeEach(() => setMark.mockClear());

const renderBoard = () =>
  render(
    <ToastProvider>
      <RoadmapBoard roadmap={frontend} />
    </ToastProvider>,
  );

test("shows the roadmap, its milestones, and the marked progress", async () => {
  const { container } = renderBoard();
  expect(screen.getByRole("heading", { level: 1, name: frontend.title })).toBeInTheDocument();
  expect(screen.getByRole("heading", { level: 2, name: /How the web works/ })).toBeInTheDocument();

  const total = frontend.milestones.flatMap((m) => m.topics).length;
  expect(screen.getByRole("progressbar")).toHaveAttribute(
    "aria-valuenow",
    String(Math.round((1 / total) * 100)),
  );
  expect(screen.getByText(new RegExp(`of ${total} done`))).toBeInTheDocument();
  // Nothing on this board is carried by hue alone, so the glyphs need a key.
  expect(screen.getByRole("list", { name: "Status legend" })).toBeInTheDocument();
  await expectNoA11yViolations(container);
});

test("the mark button says what it will change, and clicking it writes", async () => {
  renderBoard();
  await userEvent.click(screen.getByRole("button", { name: /Mark HTTP & HTTPS \(currently done\)/ }));
  expect(setMark).toHaveBeenCalledWith({ roadmap: "frontend", nodeId: "http", status: "none" });
});

test("opening a topic shows its resources and mark options", async () => {
  const { container } = renderBoard();
  await userEvent.click(screen.getByRole("button", { name: "DNS & hosting" }));

  const panel = screen.getByRole("dialog", { name: "DNS & hosting" });
  expect(panel).toBeInTheDocument();
  expect(screen.getByRole("link", { name: /How DNS works/ })).toHaveAttribute(
    "href",
    "https://howdns.works/",
  );
  await userEvent.click(screen.getByRole("button", { name: "Skipped" }));
  expect(setMark).toHaveBeenCalledWith({
    roadmap: "frontend",
    nodeId: "dns-hosting",
    status: "skipped",
  });
  await expectNoA11yViolations(container);
});
