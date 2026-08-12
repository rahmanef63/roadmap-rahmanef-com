"use client";

// The link table for one topic. Split out of topic-editor.tsx to keep both under
// the 200-line rule; it owns no state — the rows are whatever the parent's draft
// array says, and every edit hands a new array back.
import { MAX_LINKS_PER_TOPIC } from "@/convex/_shared/content";
import { LINK_TYPES, type Link, type LinkType } from "@/lib/content";

export function LinkRows({
  links,
  onChange,
}: {
  links: Link[];
  onChange: (links: Link[]) => void;
}) {
  const full = links.length >= MAX_LINKS_PER_TOPIC;
  const set = (at: number, patch: Partial<Link>) =>
    onChange(links.map((link, i) => (i === at ? { ...link, ...patch } : link)));

  return (
    <div className="space-y-2">
      <ul className="space-y-2">
        {/* Index keys are safe here precisely because a row holds no state of its
            own — it renders the parent's array and nothing else. */}
        {links.map((link, i) => (
          <li key={i} className="flex flex-wrap items-center gap-2">
            <select
              aria-label={`Link ${i + 1} type`}
              className="field w-32"
              value={link.type ?? ""}
              onChange={(e) =>
                set(i, { type: e.target.value ? (e.target.value as LinkType) : undefined })
              }
            >
              {/* No type is the honest default: the seeded links carry none, and
                  guessing one would be storing an opinion we don't have. */}
              <option value="">No type</option>
              {LINK_TYPES.map((type) => (
                <option key={type} value={type}>
                  {type}
                </option>
              ))}
            </select>
            <input
              aria-label={`Link ${i + 1} label`}
              className="field flex-1"
              placeholder="Label"
              value={link.label}
              onChange={(e) => set(i, { label: e.target.value })}
            />
            <input
              aria-label={`Link ${i + 1} URL`}
              className="field flex-1"
              type="url"
              placeholder="https://…"
              value={link.url}
              onChange={(e) => set(i, { url: e.target.value })}
            />
            <button
              type="button"
              className="btn-ghost px-3 py-1.5 text-xs"
              onClick={() => onChange(links.filter((_, at) => at !== i))}
            >
              {`Remove link ${i + 1}`}
            </button>
          </li>
        ))}
      </ul>
      {/* aria-disabled, not disabled: the button keeps its name and its place in
          the tab order, and `title` says why it won't do anything. */}
      <button
        type="button"
        aria-disabled={full}
        title={full ? `A topic can have ${MAX_LINKS_PER_TOPIC} links.` : undefined}
        className="btn-ghost px-3 py-1.5 text-xs aria-disabled:opacity-50"
        onClick={() => {
          if (!full) onChange([...links, { label: "", url: "" }]);
        }}
      >
        Add link
      </button>
    </div>
  );
}
