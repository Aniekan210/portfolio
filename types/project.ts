import type { Document } from "@contentful/rich-text-types";

export interface ProjectSummary {
  id: string;
  slug: string;
  title: string;
  shortDescription: string;
  techStack: string; // used as-is, no splitting
}

export interface Project extends ProjectSummary {
  numericId: number;
  liveLink?: string;
  githubLink?: string;
  roleDescription?: string;
  featured: boolean;
  ongoing: boolean;
  overview?: Document;
  problem?: Document;
  approach?: Document;
  challenge?: Document;
  whatILearnt?: Document;
  inTheEnd?: Document;
  whatsNext?: Document;
  relatedProjects?: ProjectSummary[];
  devtoLink?: string;
  updates?: Document;
}
