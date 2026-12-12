import { contentfulClient } from "./contentful";
import { relatedProjectSummaries, parseDevtoLink } from "./project-fields";
import { meaningfulUpdates } from "./contentful-media";
import type { Project } from "@/types/project";
import type { Entry, EntryFieldTypes } from "contentful";

type ProjectEntry = {
  contentTypeId: "project";
  fields: {
    id: EntryFieldTypes.Integer;
    slug: EntryFieldTypes.Symbol;
    title: EntryFieldTypes.Symbol;
    short_description: EntryFieldTypes.Text;
    tech_stack?: EntryFieldTypes.Symbol;
    live_link?: EntryFieldTypes.Symbol;
    github_link?: EntryFieldTypes.Symbol;
    role_description?: EntryFieldTypes.Text;
    featured?: EntryFieldTypes.Boolean;
    ongoing?: EntryFieldTypes.Boolean;
    overview?: EntryFieldTypes.RichText;
    problem?: EntryFieldTypes.RichText;
    approach?: EntryFieldTypes.RichText;
    challenge?: EntryFieldTypes.RichText;
    what_i_learnt?: EntryFieldTypes.RichText;
    in_the_end?: EntryFieldTypes.RichText;
    whats_next?: EntryFieldTypes.RichText;
    related_projects?: EntryFieldTypes.Array<EntryFieldTypes.EntryLink<ProjectEntry>>;
    devto_link?: EntryFieldTypes.Symbol;
    updates?: EntryFieldTypes.RichText;
  };
};

function mapEntry(entry: Entry<ProjectEntry, undefined>): Project {
  const f = entry.fields;
  return {
    id: entry.sys.id,
    numericId: f.id,
    slug: f.slug,
    title: f.title,
    shortDescription: f.short_description,
    techStack: f.tech_stack || "",
    liveLink: f.live_link,
    githubLink: f.github_link,
    roleDescription: f.role_description,
    featured: !!f.featured,
    ongoing: !!f.ongoing,
    overview: f.overview,
    problem: f.problem,
    approach: f.approach,
    challenge: f.challenge,
    whatILearnt: f.what_i_learnt,
    inTheEnd: f.in_the_end,
    whatsNext: f.whats_next,
    relatedProjects: relatedProjectSummaries(f.related_projects, { id: entry.sys.id, slug: f.slug }),
    devtoLink: parseDevtoLink(f.devto_link),
    updates: meaningfulUpdates(f.updates),
  };
}

export async function getFeaturedProjects(): Promise<Project[]> {
  const res = await contentfulClient.getEntries<ProjectEntry>({
    content_type: "project",
    "fields.featured": true,
    include: 2,
    limit: 3,
    order: ["fields.id"],
  });

  return res.items.map(mapEntry);
}

export async function getAllProjects(): Promise<Project[]> {
  const res = await contentfulClient.getEntries<ProjectEntry>({
    content_type: "project",
    include: 2,
    order: ["fields.id"],
  });

  return res.items.map(mapEntry);
}

export async function getProjectBySlug(slug: string): Promise<Project | null> {
  const res = await contentfulClient.getEntries<ProjectEntry>({
    content_type: "project",
    "fields.slug": slug,
    include: 2,
    limit: 1,
  });
  return res.items[0] ? mapEntry(res.items[0]) : null;
}
