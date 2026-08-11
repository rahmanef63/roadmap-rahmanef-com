// Roadmap CONTENT is static and lives in git — the same call roadmap.sh makes.
// Convex stores only what a signed-in learner did with it (convex/progress.ts),
// keyed by the `id`s below, so adding a topic is a code change, not a migration.
import { frontend } from "./frontend";
import { backend } from "./backend";
import { devops } from "./devops";

export type Link = { label: string; url: string };

// A markable box on the board. `id` must match convex/progress.ts's ID shape
// (lowercase, digits, dashes) and be unique inside its roadmap.
export type Topic = {
  id: string;
  title: string;
  desc: string;
  links?: Link[];
};

// A step on the spine. Not markable itself — its topics are.
export type Milestone = { id: string; title: string; topics: Topic[] };

export type Roadmap = {
  slug: string;
  title: string;
  tagline: string;
  description: string;
  milestones: Milestone[];
};

export const ROADMAPS: Roadmap[] = [frontend, backend, devops];

export function getRoadmap(slug: string): Roadmap | undefined {
  return ROADMAPS.find((r) => r.slug === slug);
}

export function topicsOf(roadmap: Roadmap): Topic[] {
  return roadmap.milestones.flatMap((m) => m.topics);
}
