// The drawer is the one modal in the app, so this suite is mostly about the
// parts a refactor breaks silently: that it is announced as a dialog named
// after its topic, that both ways out work, that Tab cannot escape it, and that
// the documented shortcuts do what the footer claims. The marks themselves are
// props in and callbacks out — the writes are pinned in tests/progress.test.ts.
import { beforeEach, describe, expect, test, vi } from "vitest";
import { render, screen, within } from "@testing-library/react";
import userEvent from "@testing-library/user-event";
import { TopicPanel } from "@/components/roadmap/topic-panel";
import type { Topic } from "@/lib/content";
import type { Status } from "@/lib/status";
import { expectNoA11yViolations } from "./axe";

// Deliberately out of display order: `official` sorts first and the untyped
// link sorts last, whatever order they were stored in.
const topic: Topic = {
  id: "dns-hosting",
  title: "DNS & hosting",
  desc: "What a domain points at, and where your files actually sit.",
  links: [
    { label: "How DNS works", url: "https://howdns.works/" },
    { label: "The DNS episode", url: "https://example.com/podcast", type: "podcast" },
    { label: "RFC 1035", url: "https://example.com/official", type: "official" },
  ],
};

const bare: Topic = { id: "browsers", title: "How browsers render", desc: "Parse, layout, paint." };

const onMark = vi.fn();
const onClose = vi.fn();

beforeEach(() => {
  onMark.mockClear();
  onClose.mockClear();
});

const open = (t: Topic = topic, status?: Status) =>
  render(<TopicPanel topic={t} status={status} onMark={onMark} onClose={onClose} />);

const dialog = () => screen.getByRole("dialog", { name: topic.title });

test("it is a modal dialog named after its topic", async () => {
  const { container } = open();
  expect(dialog()).toHaveAttribute("aria-modal", "true");
  expect(screen.getByText(topic.desc)).toBeInTheDocument();
  await expectNoA11yViolations(container);
});

describe("closing", () => {
  test("Escape closes it", async () => {
    open();
    await userEvent.keyboard("{Escape}");
    expect(onClose).toHaveBeenCalled();
  });

  test("clicking the overlay closes it", async () => {
    open();
    // The overlay is aria-hidden and has no role — it is pointer-only scenery,
    // sitting immediately before the dialog so it is reachable from it.
    const overlay = dialog().previousElementSibling as HTMLElement;
    await userEvent.click(overlay);
    expect(onClose).toHaveBeenCalled();
  });
});

test("focus opens on Close and Tab cannot leave the panel", async () => {
  open();
  const close = screen.getByRole("button", { name: "Close" });
  expect(close).toHaveFocus();

  const links = screen.getAllByRole("link");
  const last = links[links.length - 1];
  last.focus();
  await userEvent.tab();
  expect(close).toHaveFocus(); // wrapped forwards

  await userEvent.tab({ shift: true });
  expect(last).toHaveFocus(); // and backwards
});

describe("resources", () => {
  test("render in LINK_SORT order, and only typed links get a chip", () => {
    open();
    // Two lists in the drawer: the resources, then the shortcut footer.
    const [resources] = screen.getAllByRole("list");
    const items = within(resources).getAllByRole("listitem");
    expect(items.map((li) => li.textContent)).toEqual([
      "officialRFC 1035 ↗",
      "podcastThe DNS episode ↗",
      "How DNS works ↗",
    ]);
    expect(items[2].querySelector("span")).toBeNull();
    expect(within(items[0]).getByRole("link")).toHaveAttribute(
      "href",
      "https://example.com/official",
    );
  });

  test("a topic with no links says so", () => {
    open(bare);
    expect(screen.getByText("No resources yet.")).toBeInTheDocument();
  });
});

describe("the segmented control", () => {
  test("marks, and clearing is clicking the active one again", async () => {
    const { rerender } = open();
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onMark).toHaveBeenCalledWith("done");

    rerender(<TopicPanel topic={topic} status="done" onMark={onMark} onClose={onClose} />);
    await userEvent.click(screen.getByRole("button", { name: "Done" }));
    expect(onMark).toHaveBeenLastCalledWith("none");
  });

  test("aria-pressed tracks the current status", () => {
    open(topic, "learning");
    const group = screen.getByRole("group", { name: "Mark as" });
    const pressed = within(group)
      .getAllByRole("button")
      .filter((b) => b.getAttribute("aria-pressed") === "true");
    expect(pressed.map((b) => b.textContent)).toEqual(["Learning"]);
  });
});

describe("keyboard shortcuts", () => {
  test.each([
    ["d", "done"],
    ["l", "learning"],
    ["s", "skipped"],
  ])("%s marks it %s", async (key, status) => {
    open();
    await userEvent.keyboard(key);
    expect(onMark).toHaveBeenCalledWith(status);
  });

  test("R clears an existing mark and does nothing without one", async () => {
    const { unmount } = open(topic, "done");
    await userEvent.keyboard("r");
    expect(onMark).toHaveBeenCalledWith("none");
    unmount();

    onMark.mockClear();
    open();
    await userEvent.keyboard("r");
    expect(onMark).not.toHaveBeenCalled(); // already unmarked — no write
  });

  test("a letter typed into a field is text, not a command", async () => {
    render(
      <>
        <input aria-label="Somewhere else" />
        <TopicPanel topic={topic} onMark={onMark} onClose={onClose} />
      </>,
    );
    await userEvent.type(screen.getByRole("textbox", { name: "Somewhere else" }), "ds");
    expect(onMark).not.toHaveBeenCalled();
  });
});
