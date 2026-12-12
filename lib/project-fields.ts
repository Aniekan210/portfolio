import type { ProjectSummary } from "@/types/project";

type Reference = {
  sys?: { type?: unknown; id?: unknown; contentType?: { sys?: { id?: unknown } } };
  fields?: {
    slug?: unknown;
    title?: unknown;
    short_description?: unknown;
    tech_stack?: unknown;
  };
};

export function relatedProjectSummaries(value: unknown, current: { id: string; slug: string }): ProjectSummary[] {
  if (!Array.isArray(value)) return [];

  const projects: ProjectSummary[] = [];
  const ids = new Set([current.id]);
  const slugs = new Set([current.slug]);
  for (const reference of value as (Reference | null)[]) {
    const sys = reference?.sys;
    const fields = reference?.fields;
    if (sys?.type !== "Entry" || sys.contentType?.sys?.id !== "project" || !fields) continue;

    const { id } = sys;
    const { slug, title, short_description, tech_stack } = fields;
    if (
      typeof id !== "string" || !id.trim() || ids.has(id) ||
      typeof slug !== "string" || !slug || /[\s/\\%?#]/u.test(slug) ||
      slug === "." || slug === ".." || slugs.has(slug) ||
      typeof title !== "string" || !title.trim() ||
      typeof short_description !== "string" ||
      (tech_stack != null && typeof tech_stack !== "string")
    ) continue;

    ids.add(id);
    slugs.add(slug);
    projects.push({ id, slug, title, shortDescription: short_description, techStack: tech_stack ?? "" });
    if (projects.length === 3) break;
  }
  return projects;
}

export function parseDevtoLink(value: unknown): string | undefined {
  if (typeof value !== "string") return;
  const input = value.trim();
  if (!/^https?:\/\/[^/]/i.test(input) || /[\s\\\u0000-\u001f\u007f]/u.test(input)) return;

  try {
    const url = new URL(input);
    if (url.protocol === "http:" || url.protocol === "https:") return url.href;
  } catch {
    return;
  }
}
