// Section links from the blog back into the home page, which opens on its page view.
const SECTION = {
  work: "experience",
  projects: "projects",
  toolkit: "about",
  contact: "contact",
} as const;

export function homeHref(base: string, id: keyof typeof SECTION | "blog") {
  return id === "blog" ? `${base}/blog` : `${base}/?page#${SECTION[id]}`;
}
