import fs from "fs";
import path from "path";
import { describe, expect, it } from "vitest";
import { CONTENT } from "@/components/room/content";

describe("room content", () => {
  it("links every note to a blog post that exists", () => {
    const posts = new Set(
      fs.readdirSync(path.join(process.cwd(), "content")).map((f) => f.replace(/\.mdx$/, ""))
    );
    for (const lang of ["en", "no"] as const) {
      for (const n of CONTENT[lang].notes) {
        expect(posts.has(n.slug), `${lang}: ${n.slug}`).toBe(true);
        expect(n.href).toBe(lang === "no" ? `/no/blog/${n.slug}` : `/blog/${n.slug}`);
      }
    }
  });

  it("has the same frames, cards and projects in both languages", () => {
    const ids = (xs: { id: string }[]) => xs.map((x) => x.id).join();
    expect(ids(CONTENT.no.credentials)).toBe(ids(CONTENT.en.credentials));
    expect(ids(CONTENT.no.experience)).toBe(ids(CONTENT.en.experience));
    expect(Object.keys(CONTENT.no.projects).sort()).toEqual(Object.keys(CONTENT.en.projects).sort());
  });

  it("gives every project an accent for the monitor's light", () => {
    for (const id of CONTENT.order) expect(CONTENT.P[id].accent).toMatch(/^#[0-9a-f]{6}$/);
  });

  it("orders experience newest first", () => {
    const starts = CONTENT.en.experience.map((x) => x.start);
    expect([...starts].sort().reverse()).toEqual(starts);
  });
});
