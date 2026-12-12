# Yasin Hessnawi · personal site

The home page is a room at night: the monitor on the desk runs the projects (a real page placed in 3D),
the diplomas hang on the wall behind it, and experience is pinned to the cork board by the window.
Phones, browsers without WebGL2 and "Read as page" get the same content as one readable page.

- `src/components/room/content.ts` — all copy, in English and Norwegian (projects, experience, diplomas)
- `src/components/room/scene/` — the room (three.js, CSS3DRenderer for the monitor), painted at load time
- `src/components/room/room-app.tsx`, `monitor-page.tsx`, `page-view.tsx` — the UI
- `scripts/cv/` — the CV in the same design: edit `cv-data.mjs`, run `node scripts/cv/build.mjs`
  (needs Chrome) to rebuild `public/resume/*.pdf`

Built with Next.js and three.js. `?room` and `?page` force either view.

# License

Licensed under the [MIT license](https://github.com/yasinhessnawi1/profile/blob/main/LICENSE.md).
