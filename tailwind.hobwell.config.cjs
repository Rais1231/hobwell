/** Builds the stylesheet for the static Hobwell pages in public/hobwell (Tailwind v3, matching the classes they were designed with). */
module.exports = {
  // lib/pages builds the server-rendered pages (records, towns), so their classes must be included too.
  content: ['./public/hobwell/*.html', './public/hobwell/*.js', './lib/pages/*.ts', './app/**/route.ts'],
  theme: { extend: {} },
  plugins: [],
}
