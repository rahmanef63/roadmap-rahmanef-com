import type { Roadmap } from "./index";

export const backend: Roadmap = {
  slug: "backend",
  title: "Backend Developer",
  tagline: "Data, APIs, and the boring reliability work that keeps them up.",
  description:
    "One language, one database, one API you can defend in review — then the security, caching, and operational layers a real service needs.",
  milestones: [
    {
      id: "foundations",
      title: "Foundations",
      topics: [
        {
          id: "language",
          title: "Pick one language",
          desc: "TypeScript, Go, Python, Rust — depth in one beats a tour of five.",
          links: [{ label: "Node.js docs", url: "https://nodejs.org/docs/latest/api/" }],
        },
        {
          id: "terminal",
          title: "Terminal & Linux",
          desc: "Processes, permissions, pipes, logs. Every server conversation happens here.",
          links: [{ label: "Linux Journey", url: "https://linuxjourney.com/" }],
        },
        {
          id: "git-backend",
          title: "Git",
          desc: "Branching, review, and a history someone can read at 3am.",
          links: [{ label: "Pro Git (free book)", url: "https://git-scm.com/book/en/v2" }],
        },
      ],
    },
    {
      id: "web-basics",
      title: "Web fundamentals",
      topics: [
        {
          id: "http-server",
          title: "HTTP servers",
          desc: "Routing, status codes, headers, content negotiation, keep-alive.",
          links: [{ label: "MDN — HTTP", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP" }],
        },
        {
          id: "rest",
          title: "REST & JSON",
          desc: "Resources, verbs, idempotency, and pagination that survives growth.",
          links: [{ label: "REST API tutorial", url: "https://restfulapi.net/" }],
        },
        {
          id: "validation",
          title: "Input validation",
          desc: "Validate at the trust boundary, every time. Zod or your language's equivalent.",
          links: [{ label: "Zod docs", url: "https://zod.dev/" }],
        },
      ],
    },
    {
      id: "data",
      title: "Data",
      topics: [
        {
          id: "sql",
          title: "SQL",
          desc: "Joins, normalisation, and reading a query plan instead of guessing.",
          links: [{ label: "PostgreSQL tutorial", url: "https://www.postgresql.org/docs/current/tutorial.html" }],
        },
        {
          id: "indexes",
          title: "Indexes",
          desc: "Query by index, never scan the table. The single biggest perf lever you own.",
          links: [{ label: "Use The Index, Luke!", url: "https://use-the-index-luke.com/" }],
        },
        {
          id: "transactions",
          title: "Transactions",
          desc: "Atomicity, isolation levels, and where 'read-modify-write' silently loses data.",
          links: [{ label: "PostgreSQL — Transaction isolation", url: "https://www.postgresql.org/docs/current/transaction-iso.html" }],
        },
        {
          id: "reactive-db",
          title: "Reactive backends",
          desc: "Convex-style: queries that push updates, so the client never polls.",
          links: [{ label: "Convex docs", url: "https://docs.convex.dev/" }],
        },
      ],
    },
    {
      id: "auth-security",
      title: "Auth & security",
      topics: [
        {
          id: "authn",
          title: "Authentication",
          desc: "Sessions vs. JWTs, password hashing, and never rolling your own crypto.",
          links: [{ label: "OWASP — Authentication cheat sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Authentication_Cheat_Sheet.html" }],
        },
        {
          id: "authz",
          title: "Authorization",
          desc: "Every mutation re-checks the caller owns the row. No exceptions, no client trust.",
          links: [{ label: "OWASP — Authorization cheat sheet", url: "https://cheatsheetseries.owasp.org/cheatsheets/Authorization_Cheat_Sheet.html" }],
        },
        {
          id: "owasp",
          title: "OWASP Top 10",
          desc: "The failure modes that actually ship: injection, broken access control, SSRF.",
          links: [{ label: "OWASP Top 10", url: "https://owasp.org/www-project-top-ten/" }],
        },
        {
          id: "rate-limiting",
          title: "Rate limiting & secrets",
          desc: "Budget every public write; keep keys server-side and out of the bundle.",
          links: [{ label: "Cloudflare — Rate limiting", url: "https://developers.cloudflare.com/waf/rate-limiting-rules/" }],
        },
      ],
    },
    {
      id: "scale",
      title: "Scale & operate",
      topics: [
        {
          id: "caching",
          title: "Caching",
          desc: "HTTP caching, CDN, and an in-memory layer — plus a story for invalidation.",
          links: [{ label: "MDN — HTTP caching", url: "https://developer.mozilla.org/en-US/docs/Web/HTTP/Caching" }],
        },
        {
          id: "queues",
          title: "Queues & jobs",
          desc: "Move slow work off the request path; make handlers retry-safe.",
          links: [{ label: "Convex — Scheduling", url: "https://docs.convex.dev/scheduling" }],
        },
        {
          id: "observability",
          title: "Logs, metrics, traces",
          desc: "If you can't see it, you can't fix it at 3am. Structured logs first.",
          links: [{ label: "OpenTelemetry docs", url: "https://opentelemetry.io/docs/" }],
        },
      ],
    },
    {
      id: "delivery",
      title: "Delivery",
      topics: [
        {
          id: "testing-backend",
          title: "Testing",
          desc: "Prove auth and ownership hold — unauthenticated rejected, users isolated.",
          links: [{ label: "Vitest docs", url: "https://vitest.dev/guide/" }],
        },
        {
          id: "containers",
          title: "Containers",
          desc: "One image, same behaviour on a laptop and in production.",
          links: [{ label: "Docker — Get started", url: "https://docs.docker.com/get-started/" }],
        },
        {
          id: "ci-cd",
          title: "CI/CD",
          desc: "Typecheck, lint, test on every push; deploy from green only.",
          links: [{ label: "GitHub Actions docs", url: "https://docs.github.com/actions" }],
        },
      ],
    },
  ],
};
