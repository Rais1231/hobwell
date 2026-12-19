/** Builds the stylesheet for the static Hobwell pages in public/hobwell (Tailwind v3, matching the classes they were designed with). */
module.exports = {
  content: ['./public/hobwell/*.html', './public/hobwell/*.js'],
  theme: { extend: {} },
  plugins: [],
}
