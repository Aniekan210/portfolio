import { getProjectBySlug, getAllProjects } from "@/lib/projects";
import { RichText } from "@/components/RichText";
import { ProjectCard } from "@/components/ProjectCard";
import { Footer } from "@/components/Footer";
import Link from "next/link";
import { ArrowLeft, ArrowUpRight, ChevronDown } from "lucide-react";
import { LiveLinkButton } from "@/components/LiveLinkButton";
import { notFound } from "next/navigation";
import type { Metadata } from "next";
import { SITE_URL, PERSON_ID, WEBSITE_ID, serializeJsonLd } from "@/lib/seo";

type Props = {
  params: Promise<{ slug: string }>;
};

export async function generateStaticParams() {
  const projects = await getAllProjects();

  return projects.map((p) => ({
    slug: p.slug,
  }));
}

export async function generateMetadata({ params }: Props): Promise<Metadata> {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) notFound();

  const title = `${project.title} Case Study`;
  const description =
    project.shortDescription ||
    `Explore ${project.title}, a software engineering project by Aniekanabasi Ekarika.`;

  const pageUrl = `${SITE_URL}/projects/${encodeURIComponent(slug)}`;

  return {
    title,
    description,
    alternates: {
      canonical: pageUrl,
    },
    openGraph: {
      title: `${title} | Aniekanabasi Ekarika`,
      description,
      url: pageUrl,
      siteName: "Aniekanabasi Ekarika",
      type: "article",
    },
    twitter: {
      card: "summary",
      title: `${title} | Aniekanabasi Ekarika`,
      description,
    },
  };
}

export default async function CaseStudyPage({ params }: Props) {
  const { slug } = await params;
  const project = await getProjectBySlug(slug);

  if (!project) notFound();

  const sections = [
    { title: "Overview", content: project.overview },
    { title: "Problem", content: project.problem },
    { title: "Approach", content: project.approach },
    { title: "Challenge", content: project.challenge },
    { title: "What I Learnt", content: project.whatILearnt },
    { title: "In The End", content: project.inTheEnd },
    { title: "What's Next", content: project.whatsNext },
  ].filter((s) => s.content);

  const pageUrl = `${SITE_URL}/projects/${encodeURIComponent(slug)}`;

  const description =
    project.shortDescription ||
    `A software engineering project by Aniekanabasi Ekarika.`;

  const projectEntityId = `${pageUrl}#project`;
  const webpageId = `${pageUrl}#webpage`;

  const jsonLd = {
    "@context": "https://schema.org",
    "@graph": [
      {
        "@type": "WebPage",
        "@id": webpageId,
        name: `${project.title} | Case Study`,
        description,
        url: pageUrl,
        isPartOf: {
          "@id": WEBSITE_ID,
        },
        author: {
          "@id": PERSON_ID,
        },
        mainEntity: {
          "@id": projectEntityId,
        },
      },
      {
        "@type": project.liveLink ? "SoftwareApplication" : "CreativeWork",
        "@id": projectEntityId,
        name: project.title,
        description,
        url: project.liveLink || pageUrl,
        creator: {
          "@type": "Person",
          "@id": PERSON_ID,
          name: "Aniekanabasi Ekarika",
          url: `${SITE_URL}/`,
        },
        mainEntityOfPage: {
          "@id": webpageId,
        },
      },
    ],
  };

  return (
    <div className="min-h-screen flex flex-col">
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{
          __html: serializeJsonLd(jsonLd),
        }}
      />

      <main className="flex-1 px-6 pt-28 pb-28 max-w-6xl mx-auto w-full">
        <Link
          href="/projects"
          className="group inline-flex items-center gap-2 text-sm font-bold uppercase tracking-wide mb-20 transition-colors duration-200 hover:text-ink/60"
        >
          <ArrowLeft
            size={16}
            className="transition-transform duration-200 group-hover:-translate-x-1"
          />
          All projects
        </Link>

        <div className="grid md:grid-cols-[280px_minmax(0,1fr)] gap-20">
          <aside className="md:sticky md:top-28 h-fit space-y-8 border border-ink/15 p-7">
            <h1 className="font-black text-2xl md:text-3xl leading-tight tracking-tight [overflow-wrap:anywhere]">
              {project.title}
            </h1>

            <p className="text-sm text-ink/70">{project.shortDescription}</p>

            {project.roleDescription && (
              <div>
                <p className="text-xs uppercase tracking-wide text-ink/40 mb-1">
                  Role
                </p>
                <p className="text-sm">{project.roleDescription}</p>
              </div>
            )}

            <div>
              <p className="text-xs uppercase tracking-wide text-ink/40 mb-1">
                Tech Stack
              </p>
              <p className="text-sm">{project.techStack}</p>
            </div>

            <div>
              <p className="text-xs uppercase tracking-wide text-ink/40 mb-1">
                Status
              </p>
              <p className="text-sm">
                {project.ongoing ? "Ongoing" : "Completed"}
              </p>
            </div>

            <div className="flex flex-col gap-3 pt-2 border-t border-ink/10">
              {project.liveLink && (
                <LiveLinkButton liveLink={project.liveLink} />
              )}

              {project.githubLink && (
                <Link
                  href={project.githubLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  className="group flex items-center justify-between text-sm font-bold uppercase transition-colors duration-200 hover:text-ink/60"
                >
                  GitHub
                  <ArrowUpRight
                    size={16}
                    className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </Link>
              )}
              {project.devtoLink && (
                <a
                  href={project.devtoLink}
                  target="_blank"
                  rel="noopener noreferrer"
                  aria-label={`Read on DEV.to about ${project.title}`}
                  className="group flex items-center justify-between text-sm font-bold uppercase transition-colors duration-200 hover:text-ink/60"
                >
                  Read on DEV.to
                  <ArrowUpRight
                    size={16}
                    className="transition-transform duration-200 group-hover:-translate-y-0.5 group-hover:translate-x-0.5"
                  />
                </a>
              )}
            </div>
          </aside>

          <div className="space-y-20 max-w-2xl">
            {sections.map((s, i) => (
              <div key={s.title}>
                <span className="text-xs font-bold tracking-[0.25em] text-ink/30 block mb-3">
                  {String(i + 1).padStart(2, "0")}
                </span>

                <h2 className="font-black text-2xl md:text-3xl tracking-tight mb-5">
                  {s.title}
                </h2>

                <RichText content={s.content!} />
              </div>
            ))}
            {project.updates && (
              <details className="group border-y border-ink/15">
                <summary className="flex cursor-pointer list-none items-center justify-between gap-4 py-5 [&::-webkit-details-marker]:hidden focus-visible:outline-2 focus-visible:outline-offset-4">
                  <h2 className="font-black text-2xl md:text-3xl tracking-tight">Updates</h2>
                  <ChevronDown
                    aria-hidden="true"
                    size={20}
                    className="shrink-0 motion-safe:transition-transform group-open:rotate-180"
                  />
                </summary>
                <div className="pb-6">
                  <RichText content={project.updates} nestedHeadings />
                </div>
              </details>
            )}
          </div>
        </div>
        {!!project.relatedProjects?.length && (
          <section aria-labelledby="related-projects" className="mt-20 border-t border-ink/10 pt-12">
            <h2 id="related-projects" className="font-black text-2xl md:text-3xl tracking-tight mb-8">
              Related Projects
            </h2>
            <div className="grid md:grid-cols-3 gap-8">
              {project.relatedProjects.map((related, index) => (
                <ProjectCard key={related.id} project={related} index={index} animate={false} />
              ))}
            </div>
          </section>
        )}
      </main>

      <Footer />
    </div>
  );
}
