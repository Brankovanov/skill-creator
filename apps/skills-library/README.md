# AI Skills Library application

The Angular application provides a responsive, Pravets-inspired
catalogue. It discovers skills from the repository at build time,
displays their files as text, and offers individual ZIP downloads.
Platform labels are intended targets, not verified compatibility.

Use Node.js 24.15 or newer in the supported 24.x line and npm:

```text
npm ci
npm start
npm run test:catalogue
npm test -- --watch=false
npm run build
```

Run these commands from this directory. The development server normally
opens at `http://localhost:4200/`; the build is written to
`dist/skills-library/`. Routes use URL hashes so client-side navigation
can work on static hosts without a server-side rewrite. A project-hosted
deployment must also set the appropriate Angular base href.
See the [deployment guide](../../docs/deployment.md) for static hosting
and the optional manually triggered GitHub Pages workflow.

`npm start`, `npm test`, `npm run watch`, and `npm run build` first
generate a catalogue and ZIP archives from the repository's `packages/skills/`
directories. Run `npm run catalogue:generate` after changing a skill;
restart the development server if the updated assets are not picked up.
Generated files live in `node_modules/.cache/skills-catalogue/` and are
not the source of truth.

`catalogue.config.json` supplies categories and intended platform labels;
skill names, descriptions, versions, contents, and optional
`metadata.updated` dates come from each skill package. A new skill
without a category is listed as `Uncategorized`. Files that are not
UTF-8 text are available through the ZIP, not the text viewer. Symbolic
links and backslashes in skill package paths are rejected.

GitHub source links are disabled until both `AI_SKILLS_GITHUB_URL`
(an HTTPS GitHub repository URL) and `AI_SKILLS_GITHUB_REF` (a branch,
tag, or commit) are set in the environment before generating assets.
Use a commit SHA for a stable link. Configured URLs are not checked for
remote existence during the build.
