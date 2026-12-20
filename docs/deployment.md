# Catalogue deployment

The catalogue is a static Angular site. Its build includes the generated
catalogue and individual skill ZIPs; the server does not need Git, Python,
Node.js, or an API at runtime. Publishing it makes the included skill files
public to the site's audience. Review them before deployment.

## Build for a static host

With Node.js 24.15 or newer in the supported 24.x line and npm, run from
`apps/skills-library/`:

```text
npm ci
npm run test:catalogue
npm test -- --watch=false
npm run build -- --base-href=/ai-skills/
```

Replace `/ai-skills/` with the site's actual URL path, including the
leading and trailing slashes; use `/` when hosting at the domain root.
Publish the **contents** of `dist/skills-library/browser/` at that path.
The build regenerates the catalogue and ZIPs from `packages/skills/`, so rebuild
and redeploy when skill files or catalogue configuration change.

Routes use URL hashes, so direct links and refreshes do not require a
server-side SPA rewrite. The host must serve `index.html` for the
deployment directory and serve the generated `catalogue/` files without
rewriting or altering them. Verify navigation, file viewing, and ZIP
downloads on the actual host, especially under a subpath.

Source links remain disabled unless both optional GitHub environment
variables described in the [application README](../apps/skills-library/README.md)
are supplied at build time. They are not verified against the remote.

## Optional GitHub Pages workflow

The [Pages workflow](../.github/workflows/deploy-pages.yml) runs only
when manually dispatched; pushes and pull requests do not publish. It
tests the application, obtains the Pages base path from GitHub, builds,
and deploys the static output. Its GitHub source links remain disabled.
It has not been run on GitHub in this repository.

After separately authorizing publication and creating a remote repository:

1. Check GitHub's current [Pages availability](https://docs.github.com/en/pages/getting-started-with-github-pages/what-is-github-pages#limits-on-use-of-github-pages)
   and [custom workflow guidance](https://docs.github.com/en/pages/getting-started-with-github-pages/using-custom-workflows-with-github-pages).
   Enable Pages and select **GitHub Actions** as the publishing source.
2. Push the intended files and ensure the workflow exists on the default
   branch. Check any `github-pages` environment protection rules.
3. Manually run **Deploy catalogue to GitHub Pages** from the Actions
   tab, choosing the intended ref. Inspect the run and its deployment URL.
4. Verify the deployed site, including direct hash links and downloaded
   ZIP contents. Manually run the workflow again for later updates.

No Pages site, remote repository, or deployment is created automatically
by the local setup. Other static hosts can use the build instructions above.
