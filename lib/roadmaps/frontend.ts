import type { Roadmap } from "./index";

export const frontend: Roadmap = {
  slug: "frontend",
  title: "Frontend Developer",
  tagline: "From your first HTML tag to a deployed React app.",
  description:
    "The path most people take into frontend work: how the web moves bytes, the three languages that render a page, then the tooling and framework layers on top.",
  milestones: [
    {
      id: "how-the-web-works",
      title: "How the web works",
      topics: [
        {
          id: "http",
          title: "HTTP & HTTPS",
          desc: "Requests, responses, status codes, headers, and why TLS is not optional.",
          links: [
            { label: "MDN — HTTP overview", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Overview" },
          ],
        },
        {
          id: "dns-hosting",
          title: "DNS & hosting",
          desc: "What a domain points at, what a record type means, and where your files actually sit.",
          links: [{ label: "How DNS works", url: "https://howdns.works/" }],
        },
        {
          id: "browsers",
          title: "How browsers render",
          desc: "Parse → DOM → layout → paint. Knowing the order explains most performance bugs.",
          links: [
            { label: "MDN — Critical rendering path", url: "https://developer.mozilla.org/en-US/docs/Web/Performance/Critical_rendering_path" },
          ],
        },
      ],
    },
    {
      id: "html",
      title: "HTML",
      topics: [
        {
          id: "semantic-html",
          title: "Semantic elements",
          desc: "Use the element that means the thing. Half of accessibility is free if you do.",
          links: [{ label: "MDN — HTML elements", url: "https://developer.mozilla.org/en-US/docs/Web/HTML/Element" }],
        },
        {
          id: "forms",
          title: "Forms & validation",
          desc: "Native inputs, labels, and constraint validation before you reach for a library.",
          links: [{ label: "MDN — Client-side validation", url: "https://developer.mozilla.org/en-US/docs/Learn/Forms/Form_validation" }],
        },
        {
          id: "accessibility",
          title: "Accessibility basics",
          desc: "Keyboard order, focus states, alt text, ARIA only when native markup can't say it.",
          links: [{ label: "WAI — Getting started", url: "https://www.w3.org/WAI/tips/developing/" }],
        },
      ],
    },
    {
      id: "css",
      title: "CSS",
      topics: [
        {
          id: "box-model",
          title: "Box model & cascade",
          desc: "Specificity, inheritance, and where that extra 8px is coming from.",
          links: [{ label: "MDN — The cascade", url: "https://developer.mozilla.org/en-US/docs/Web/CSS/Cascade" }],
        },
        {
          id: "flex-grid",
          title: "Flexbox & Grid",
          desc: "The two layout systems that replaced every hack before them.",
          links: [
            { label: "A Complete Guide to Flexbox", url: "https://css-tricks.com/snippets/css/a-guide-to-flexbox/" },
            { label: "A Complete Guide to Grid", url: "https://css-tricks.com/snippets/css/complete-guide-grid/" },
          ],
        },
        {
          id: "responsive",
          title: "Responsive design",
          desc: "Fluid units, media queries, container queries — one layout, every screen.",
          links: [{ label: "MDN — Responsive design", url: "https://developer.mozilla.org/en-US/docs/Learn/CSS/CSS_layout/Responsive_Design" }],
        },
        {
          id: "css-tooling",
          title: "Tailwind or plain CSS",
          desc: "Utility classes vs. authored stylesheets. Pick one per project and stay consistent.",
          links: [{ label: "Tailwind CSS docs", url: "https://tailwindcss.com/docs" }],
        },
      ],
    },
    {
      id: "javascript",
      title: "JavaScript",
      topics: [
        {
          id: "js-language",
          title: "Language core",
          desc: "Types, scope, closures, `this`, modules — the parts that bite later.",
          links: [{ label: "javascript.info", url: "https://javascript.info/" }],
        },
        {
          id: "dom",
          title: "DOM & events",
          desc: "Query, mutate, listen. Frameworks are wrappers over exactly this.",
          links: [{ label: "MDN — DOM introduction", url: "https://developer.mozilla.org/en-US/docs/Web/API/Document_Object_Model/Introduction" }],
        },
        {
          id: "async",
          title: "Async & fetch",
          desc: "Promises, async/await, aborting requests, and handling the error path.",
          links: [{ label: "MDN — Using fetch", url: "https://developer.mozilla.org/en-US/docs/Web/API/Fetch_API/Using_Fetch" }],
        },
        {
          id: "typescript",
          title: "TypeScript",
          desc: "Types on top of JS. Start with `strict` on — it's cheaper than adding it later.",
          links: [{ label: "TypeScript handbook", url: "https://www.typescriptlang.org/docs/handbook/intro.html" }],
        },
      ],
    },
    {
      id: "tooling",
      title: "Tooling",
      topics: [
        {
          id: "git",
          title: "Git & GitHub",
          desc: "Branch, commit, rebase, review. Non-negotiable on any team.",
          links: [{ label: "Pro Git (free book)", url: "https://git-scm.com/book/en/v2" }],
        },
        {
          id: "package-managers",
          title: "Package managers",
          desc: "npm, pnpm, bun — lockfiles, semver ranges, and why you commit the lockfile.",
          links: [{ label: "Bun package manager", url: "https://bun.sh/docs/cli/install" }],
        },
        {
          id: "bundlers",
          title: "Bundlers & dev servers",
          desc: "Vite, Turbopack, webpack — module graphs, HMR, and what ends up in the browser.",
          links: [{ label: "Vite guide", url: "https://vite.dev/guide/" }],
        },
      ],
    },
    {
      id: "framework",
      title: "Framework",
      topics: [
        {
          id: "react",
          title: "React",
          desc: "Components, props, state, effects — and knowing when you don't need an effect.",
          links: [{ label: "react.dev — Learn", url: "https://react.dev/learn" }],
        },
        {
          id: "state",
          title: "State management",
          desc: "Local state first, then context, then a store. Most apps never need the store.",
          links: [{ label: "react.dev — Managing state", url: "https://react.dev/learn/managing-state" }],
        },
        {
          id: "routing-ssr",
          title: "Routing & rendering",
          desc: "Next.js App Router: server components, client components, streaming, caching.",
          links: [{ label: "Next.js — App Router", url: "https://nextjs.org/docs/app" }],
        },
        {
          id: "data-fetching",
          title: "Data fetching",
          desc: "Loading, empty, and error states are part of the feature, not an afterthought.",
          links: [{ label: "Convex — React quickstart", url: "https://docs.convex.dev/quickstart/react" }],
        },
      ],
    },
    {
      id: "ship",
      title: "Ship it",
      topics: [
        {
          id: "testing",
          title: "Testing",
          desc: "Unit for logic, component tests by role and accessible name, e2e for the money path.",
          links: [{ label: "Testing Library docs", url: "https://testing-library.com/docs/" }],
        },
        {
          id: "performance",
          title: "Performance",
          desc: "Core Web Vitals, bundle size, images, and measuring before optimising.",
          links: [{ label: "web.dev — Core Web Vitals", url: "https://web.dev/articles/vitals" }],
        },
        {
          id: "deploy",
          title: "Deploy",
          desc: "A push that builds and goes live, with preview environments per branch.",
          links: [{ label: "Vercel docs", url: "https://vercel.com/docs" }],
        },
      ],
    },
  ],
};
