// /admin/[slug]. One query holds the whole document (it is nested), and every
// control below sends a DELTA — so what this suite pins is that each control
// sends the smallest correct payload, that the destructive ones ask first, and
// that a refusal from the server is visible to the person who caused it.
import { beforeEach, expect, test, vi } from "vitest";
import { fireEvent, render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { ConvexError } from "convex/values";
import { api } from "@/convex/_generated/api";
import { ToastProvider } from "@/components/toast";
import { RoadmapEditor } from "@/components/admin/roadmap-editor";
import { MILESTONE, TOPIC } from "@/components/admin/dnd";
import type { RoadmapDoc } from "@/lib/content";
import { MAX_LINKS_PER_TOPIC } from "@/convex/_shared/content";
import { expectNoA11yViolations } from "./axe";
import { frontend, mutation, resetConvexMock, stubQuery } from "./fixtures";

vi.mock("convex/react", async () => (await import("./fixtures")).convexReact());
vi.mock("next/navigation", () => ({ useRouter: () => ({ push: vi.fn() }) }));
vi.mock("next/link", () => ({
  default: ({ href, children, ...rest }: { href: string; children: React.ReactNode }) => (
    <a href={href} {...rest}>
      {children}
    </a>
  ),
}));

beforeEach(resetConvexMock);

const renderEditor = () =>
  render(
    <ToastProvider>
      <RoadmapEditor slug="frontend" />
    </ToastProvider>,
  );

test("it shows skeletons until the document arrives", () => {
  const { container } = renderEditor(); // no stub => useQuery is undefined
  expect(container.querySelectorAll(".skeleton")).toHaveLength(3);
  expect(screen.queryByRole("heading")).toBeNull();
});

test("a slug with no roadmap says so and offers the way back", () => {
  stubQuery(api.admin.roadmaps.get, null);
  renderEditor();
  expect(
    screen.getByRole("heading", { level: 1, name: "That roadmap doesn't exist." }),
  ).toBeInTheDocument();
  expect(screen.getByRole("link", { name: "Back to roadmaps" })).toHaveAttribute("href", "/admin");
});

test("it renders the roadmap's metadata and outline", async () => {
  stubQuery(api.admin.roadmaps.get, frontend);
  const { container } = renderEditor();
  expect(screen.getByRole("heading", { level: 1, name: frontend.title })).toBeInTheDocument();
  expect(screen.getByRole("textbox", { name: "Title" })).toHaveValue(frontend.title);
  // Permanent, and shown as such — it is what every learner's mark points at.
  expect(screen.getByRole("textbox", { name: "Slug" })).toHaveAttribute("readonly");
  expect(screen.getByRole("textbox", { name: 'Title of "HTML"' })).toBeInTheDocument();
  await expectNoA11yViolations(container);
});

test("renaming a milestone sends only the rename", async () => {
  stubQuery(api.admin.roadmaps.get, frontend);
  const update = mutation(api.admin.milestones.update);
  renderEditor();

  const input = screen.getByRole("textbox", { name: 'Title of "How the web works"' });
  await userEvent.clear(input);
  await userEvent.type(input, "Foundations");
  await userEvent.click(screen.getByRole("button", { name: 'Save "How the web works"' }));

  expect(update).toHaveBeenCalledWith({
    slug: "frontend",
    milestoneId: "how-the-web-works",
    title: "Foundations",
  });
});

test("adding a topic names the milestone it lands in", async () => {
  stubQuery(api.admin.roadmaps.get, frontend);
  const add = mutation(api.admin.topics.add);
  renderEditor();

  await userEvent.type(screen.getByRole("textbox", { name: 'New topic in "HTML"' }), "Tables");
  await userEvent.click(screen.getByRole("button", { name: 'Add topic to "HTML"' }));
  expect(add).toHaveBeenCalledWith({ slug: "frontend", milestoneId: "html", title: "Tables" });
});

test("deleting a milestone asks first", async () => {
  stubQuery(api.admin.roadmaps.get, frontend);
  const remove = mutation(api.admin.milestones.remove);
  renderEditor();

  await userEvent.click(screen.getByRole("button", { name: 'Delete "HTML"' }));
  expect(remove).not.toHaveBeenCalled();
  expect(screen.getByText('Delete "HTML" and its topics?')).toBeInTheDocument();

  await userEvent.click(screen.getByRole("button", { name: "Yes" }));
  expect(remove).toHaveBeenCalledWith({ slug: "frontend", milestoneId: "html" });
});

test("Add link stops at the cap without going dead", async () => {
  const full: RoadmapDoc = {
    ...frontend,
    milestones: [
      {
        ...frontend.milestones[0],
        topics: [
          {
            ...frontend.milestones[0].topics[0],
            links: Array.from({ length: MAX_LINKS_PER_TOPIC }, (_, i) => ({
              label: `Link ${i}`,
              url: `https://example.com/${i}`,
            })),
          },
        ],
      },
    ],
  };
  stubQuery(api.admin.roadmaps.get, full);
  renderEditor();

  await userEvent.click(screen.getByRole("button", { name: /HTTP & HTTPS/ }));
  const add = screen.getByRole("button", { name: "Add link" });
  // aria-disabled, not disabled: it keeps its name and its place in the tab
  // order, and the reason is on the button itself.
  expect(add).toHaveAttribute("aria-disabled", "true");
  expect(add).toHaveAttribute("title", `A topic can have ${MAX_LINKS_PER_TOPIC} links.`);
  await userEvent.click(add);
  expect(screen.getAllByRole("textbox", { name: /^Link \d+ label$/ })).toHaveLength(
    MAX_LINKS_PER_TOPIC,
  );
});

// The drag itself is the browser's; what this pins is the wiring — which index
// a drop reports, and that it goes to `place` (absolute) rather than `move`
// (one step). The handles are aria-hidden by design, so they are found by their
// title, the way a mouse finds them.
function transfer(kind: string, id: string) {
  return {
    types: [kind],
    getData: (k: string) => (k === kind ? id : ""),
    setData: vi.fn(),
    dropEffect: "none",
    effectAllowed: "none",
  };
}

const rowOf = (container: HTMLElement, title: string) =>
  container.querySelector(`[title='Drag "${title}" to reorder']`)!.closest("li")!;

test("dropping a topic on a row sends that row's index", async () => {
  stubQuery(api.admin.roadmaps.get, frontend);
  const place = mutation(api.admin.topics.place);
  const { container } = renderEditor();

  const target = rowOf(container, "How browsers render"); // index 2 of its milestone
  fireEvent.drop(target, { dataTransfer: transfer(TOPIC, "http") });

  // Once, with the index: the row stops the drop from also reaching the card
  // behind it, which would have appended the topic instead.
  expect(place).toHaveBeenCalledTimes(1);
  expect(place).toHaveBeenCalledWith({
    slug: "frontend",
    topicId: "http",
    toMilestoneId: "how-the-web-works",
    toIndex: 2,
  });
});

test("dropping a topic on another milestone's card appends it there", async () => {
  stubQuery(api.admin.roadmaps.get, frontend);
  const place = mutation(api.admin.topics.place);
  const { container } = renderEditor();

  const card = container.querySelector(`[title='Drag "HTML" to reorder']`)!.parentElement!
    .parentElement!;
  fireEvent.drop(card, { dataTransfer: transfer(TOPIC, "http") });

  // No index: the end of the list is the only position a card-drop can mean.
  expect(place).toHaveBeenCalledWith({
    slug: "frontend",
    topicId: "http",
    toMilestoneId: "html",
  });
});

test("dropping a milestone takes the target's place in the spine", async () => {
  stubQuery(api.admin.roadmaps.get, frontend);
  const place = mutation(api.admin.milestones.place);
  const { container } = renderEditor();

  const first = container.querySelector(`[title='Drag "How the web works" to reorder']`)!
    .parentElement!.parentElement!;
  fireEvent.drop(first, { dataTransfer: transfer(MILESTONE, "html") });

  expect(place).toHaveBeenCalledWith({ slug: "frontend", milestoneId: "html", toIndex: 0 });
});

test("a refused mutation says why, where the user is looking", async () => {
  stubQuery(api.admin.roadmaps.get, frontend);
  mutation(api.admin.milestones.update).mockRejectedValue(
    new ConvexError({ code: "BAD_INPUT", message: "Title is required." }),
  );
  renderEditor();

  await userEvent.click(screen.getByRole("button", { name: 'Save "HTML"' }));
  const toasts = screen.getByRole("status");
  expect(await within(toasts).findByText("Title is required.")).toBeInTheDocument();
});
