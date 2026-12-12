import assert from "node:assert/strict";
import test from "node:test";
import { parseDevtoLink, relatedProjectSummaries } from "../lib/project-fields.ts";
import { getContentfulMedia, meaningfulUpdates } from "../lib/contentful-media.ts";

const project = (id, type = "project") => ({
  sys: { id, type: "Entry", contentType: { sys: { id: type } } },
  fields: { slug: id, title: `Project ${id}`, short_description: "A short description", tech_stack: "React" },
});
const current = { id: "current", slug: "current" };

test("empty or missing optional fields leave existing projects usable", () => {
  for (const value of [undefined, null, "", [], {}]) {
    assert.deepEqual(relatedProjectSummaries(value, current), []);
    assert.equal(parseDevtoLink(value), undefined);
    assert.equal(meaningfulUpdates(value), undefined);
  }
});

test("related projects preserve configured order, retain only card fields, and stop at three", () => {
  const refs = [project("c"), project("b"), project("a"), project("d")];
  for (const length of [1, 2, 3, 4]) {
    const result = relatedProjectSummaries(refs.slice(0, length), current);
    assert.deepEqual(result.map(({ id }) => id), ["c", "b", "a"].slice(0, length));
    assert.deepEqual(result[0], {
      id: "c", slug: "c", title: "Project c", shortDescription: "A short description", techStack: "React",
    });
  }
});

test("related projects skip duplicate, self, unresolved, deleted and malformed references without recursing", () => {
  const a = project("a");
  const b = project("b");
  a.fields.related_projects = [b];
  b.fields.related_projects = [a];
  const duplicateSlug = project("duplicate-slug");
  duplicateSlug.fields.slug = "a";
  const malformed = project("bad");
  malformed.fields.slug = "../bad";
  const blankTitle = project("blank");
  blankTitle.fields.title = " ";
  const inputs = [
    null, project("current"), a, a, duplicateSlug, { sys: { type: "Link", id: "unpublished" } },
    { sys: { type: "DeletedEntry", id: "deleted" } }, project("other-type", "blog"),
    {}, malformed, blankTitle, b,
  ];
  assert.deepEqual(relatedProjectSummaries(inputs, current).map(({ id }) => id), ["a", "b"]);
});

test("the article field accepts valid HTTP and HTTPS URLs from any platform", () => {
  const valid = "https://dev.to/author/my-update-1234";
  assert.equal(parseDevtoLink(` ${valid} `), valid);
  assert.equal(parseDevtoLink(`${valid}/?source=portfolio#details`), `${valid}/?source=portfolio#details`);
  for (const url of [
    "http://example.com/", "https://www.dev.to/user/", "https://dev.to/",
    "https://blog.example:8443/posts?id=42#notes", "https://medium.com/@author",
    "https://dev.to.evil.example/user/my-post",
  ]) assert.equal(parseDevtoLink(url), url);
  for (const invalid of [
    "not a URL", "javascript:alert(1)", "https:///example.com/post",
    "https://", "http://example.com:invalid", "https:/example.com", "//example.com",
    "data:text/html,hello", "file:///notes", "https://exa mple.com",
  ]) assert.equal(parseDevtoLink(invalid), undefined, invalid);
});

const imageUrl = "//images.ctfassets.net/space/asset/hash/screenshot.png";
const videoUrl = "https://videos.ctfassets.net/space/asset/hash/recording.mp4";
const asset = (url, contentType, details, fields = {}) => ({
  fields: { file: { url, contentType, details }, ...fields },
});
const embedded = (target) => ({ nodeType: "embedded-asset-block", content: [], data: { target } });
const doc = (...content) => ({ nodeType: "document", data: {}, content });
const text = (value) => ({ nodeType: "text", data: {}, marks: [], value });
const paragraph = (...content) => ({ nodeType: "paragraph", data: {}, content });

test("Contentful images preserve dimensions and authored alt text, with optional metadata", () => {
  const image = asset(imageUrl, "image/png", { image: { width: 1600, height: 900 } }, {
    title: "Screenshot", description: "The project settings screen",
  });
  assert.deepEqual(getContentfulMedia(image), {
    kind: "image", url: `https:${imageUrl}`, title: "Screenshot", alt: "The project settings screen",
    dimensions: { width: 1600, height: 900 }, optimize: true,
  });
  assert.equal(getContentfulMedia(asset(imageUrl, "image/png")).alt, "");
  assert.equal(getContentfulMedia(asset(imageUrl, "image/png", { image: { width: 0, height: 10 } })).dimensions, undefined);
  assert.equal(getContentfulMedia(asset(imageUrl, "image/png", {}, { title: "Screenshot" })).alt, "Screenshot");
});

test("Contentful video and fallback assets distinguish browser-compatible MIME types", () => {
  assert.deepEqual(getContentfulMedia(asset(videoUrl, "video/mp4")), {
    kind: "video", url: videoUrl, mime: "video/mp4", title: "", dimensions: undefined,
  });
  const webmUrl = videoUrl.replace("mp4", "webm");
  assert.equal(getContentfulMedia(asset(webmUrl, "video/webm")).mime, "video/webm");
  for (const mime of ["video/quicktime", "application/pdf", "image/svg+xml", "", 123]) {
    assert.equal(getContentfulMedia(asset(videoUrl, mime)).kind, "file");
  }
});

test("unresolved and malformed assets are omitted", () => {
  for (const value of [undefined, {}, { sys: { type: "Link" } }, { fields: {} }, asset(undefined, "image/png")]) {
    assert.equal(getContentfulMedia(value), undefined);
  }
  for (const url of [
    "http://images.ctfassets.net/space/id/hash/image.png",
    "https:///images.ctfassets.net/space/id/hash/image.png",
    "https://images.ctfassets.net.evil.example/space/id/hash/image.png",
    "https://other.example/space/id/hash/image.png",
    "https://user@images.ctfassets.net/space/id/hash/image.png",
    "https://images.ctfassets.net/just-a-file.png",
    "javascript:alert(1)",
  ]) assert.equal(getContentfulMedia(asset(url, "image/png")), undefined, url);
});

test("Updates accept text-only, media-only, and mixed documents with ordering intact", () => {
  assert.equal(meaningfulUpdates(doc()), undefined);
  assert.equal(meaningfulUpdates(doc(paragraph(text(" \n\u00a0")), embedded({ sys: { type: "Link" } }))), undefined);
  const image = embedded(asset(imageUrl, "image/png"));
  const video = embedded(asset(videoUrl, "video/mp4"));
  const heading = { nodeType: "heading-2", data: {}, content: [text("Release 2")] };
  const link = { nodeType: "hyperlink", data: { uri: "https://example.com" }, content: [text("Release notes")] };
  for (const document of [doc(paragraph(text("Update"))), doc(video), doc(image), doc(heading, paragraph(link), image, video)]) {
    assert.strictEqual(meaningfulUpdates(document), document);
  }
});
