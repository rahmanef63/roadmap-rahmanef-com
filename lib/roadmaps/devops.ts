import type { Roadmap } from "./index";

export const devops: Roadmap = {
  slug: "devops",
  title: "DevOps",
  tagline: "Run the thing you shipped, and know when it breaks.",
  description:
    "Linux and networking under it, containers and infrastructure-as-code around it, pipelines and observability on top.",
  milestones: [
    {
      id: "os",
      title: "Operating system",
      topics: [
        {
          id: "linux",
          title: "Linux",
          desc: "Filesystem, permissions, processes, systemd units, journald.",
          links: [{ label: "Linux Journey", url: "https://linuxjourney.com/" }],
        },
        {
          id: "shell",
          title: "Shell scripting",
          desc: "bash with `set -euo pipefail`. Enough to automate, not to build an app.",
          links: [{ label: "ShellCheck", url: "https://www.shellcheck.net/" }],
        },
        {
          id: "ssh",
          title: "SSH & keys",
          desc: "Key-based auth, agent forwarding hygiene, and no passwords on servers.",
          links: [{ label: "SSH essentials", url: "https://www.ssh.com/academy/ssh" }],
        },
      ],
    },
    {
      id: "networking",
      title: "Networking",
      topics: [
        {
          id: "tcp-dns",
          title: "TCP, DNS, TLS",
          desc: "Ports, resolution, certificates — the three things that break a new deploy.",
          links: [{ label: "How DNS works", url: "https://howdns.works/" }],
        },
        {
          id: "reverse-proxy",
          title: "Reverse proxies",
          desc: "nginx, Caddy, Traefik — routing, TLS termination, and health checks.",
          links: [{ label: "Traefik docs", url: "https://doc.traefik.io/traefik/" }],
        },
        {
          id: "firewall",
          title: "Firewalls",
          desc: "Default-deny inbound, open only what a service needs, audit what's listening.",
          links: [{ label: "UFW guide", url: "https://help.ubuntu.com/community/UFW" }],
        },
      ],
    },
    {
      id: "containers",
      title: "Containers",
      topics: [
        {
          id: "docker",
          title: "Docker",
          desc: "Images, layers, multi-stage builds, and images that aren't 2GB.",
          links: [{ label: "Docker — Get started", url: "https://docs.docker.com/get-started/" }],
        },
        {
          id: "compose",
          title: "Compose",
          desc: "Multi-service stacks, volumes, and always setting a restart policy.",
          links: [{ label: "Docker Compose docs", url: "https://docs.docker.com/compose/" }],
        },
        {
          id: "orchestration",
          title: "Orchestration",
          desc: "Kubernetes or a PaaS. Most teams need the PaaS far longer than they think.",
          links: [{ label: "Kubernetes basics", url: "https://kubernetes.io/docs/tutorials/kubernetes-basics/" }],
        },
      ],
    },
    {
      id: "iac",
      title: "Infrastructure as code",
      topics: [
        {
          id: "terraform",
          title: "Declarative infra",
          desc: "Terraform/OpenTofu: the servers exist because a file says so, not because you clicked.",
          links: [{ label: "OpenTofu docs", url: "https://opentofu.org/docs/" }],
        },
        {
          id: "config-mgmt",
          title: "Configuration management",
          desc: "Ansible or cloud-init — repeatable machines, no snowflakes.",
          links: [{ label: "Ansible docs", url: "https://docs.ansible.com/" }],
        },
        {
          id: "secrets",
          title: "Secrets management",
          desc: "Never in git. Environment or a vault, rotated, scoped per environment.",
          links: [{ label: "OWASP — Secrets management", url: "https://cheatsheetseries.owasp.org/cheatsheets/Secrets_Management_Cheat_Sheet.html" }],
        },
      ],
    },
    {
      id: "pipelines",
      title: "Pipelines",
      topics: [
        {
          id: "ci",
          title: "Continuous integration",
          desc: "Every push: typecheck, lint, test. Red means it doesn't ship.",
          links: [{ label: "GitHub Actions docs", url: "https://docs.github.com/actions" }],
        },
        {
          id: "cd",
          title: "Continuous delivery",
          desc: "Deploy on merge, with a rollback that takes one command.",
          links: [{ label: "Dokploy docs", url: "https://docs.dokploy.com/" }],
        },
        {
          id: "artifacts",
          title: "Artifacts & registries",
          desc: "Build once, promote the same image through environments.",
          links: [{ label: "GHCR docs", url: "https://docs.github.com/packages/working-with-a-github-packages-registry/working-with-the-container-registry" }],
        },
      ],
    },
    {
      id: "operate",
      title: "Operate",
      topics: [
        {
          id: "monitoring",
          title: "Monitoring & alerts",
          desc: "Alert on symptoms users feel, not on every CPU spike.",
          links: [{ label: "Prometheus docs", url: "https://prometheus.io/docs/introduction/overview/" }],
        },
        {
          id: "logging",
          title: "Centralised logs",
          desc: "Structured, searchable, retained long enough to answer 'when did this start?'.",
          links: [{ label: "Grafana Loki", url: "https://grafana.com/docs/loki/latest/" }],
        },
        {
          id: "backups",
          title: "Backups & restore drills",
          desc: "A backup you have never restored is a rumour. Test it on a schedule.",
          links: [{ label: "restic docs", url: "https://restic.readthedocs.io/" }],
        },
        {
          id: "incidents",
          title: "Incident response",
          desc: "Runbooks, on-call, and a blameless postmortem that changes something.",
          links: [{ label: "Google SRE book", url: "https://sre.google/sre-book/table-of-contents/" }],
        },
      ],
    },
  ],
};
