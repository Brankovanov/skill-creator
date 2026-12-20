# Skill versioning

Version each skill independently using [Semantic Versioning](https://semver.org/).
Use a quoted `metadata.version` string in its `SKILL.md` frontmatter and
keep the version in the skill's README identical.

- **MAJOR:** incompatible changes to behaviour or the output contract.
- **MINOR:** backward-compatible capabilities or workflow improvements.
- **PATCH:** corrections and minor improvements that preserve the contract.

Before distributing an update, choose the bump based on its effect on
existing users, update both files together, and document significant
changes in release notes when publishing. A repository-wide change does
not automatically require a version bump for every skill.

## Catalogue application

The catalogue has its own version in `apps/skills-library/package.json`,
independent of skill versions. Its current `0.0.0` denotes initial
development, not a published release. Use Semantic Versioning when
releasing it: MAJOR for incompatible user-facing or data-contract changes,
MINOR for backward-compatible features, and PATCH for compatible fixes.
Update the package lockfile with the application version and document
notable changes in release notes when publishing. Updating catalogue code
does not itself change skill versions, and updating a skill does not
automatically change the application version.
