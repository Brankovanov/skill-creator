# Conventional Commits 1.0.0 reference

The authoritative specification is
[Conventional Commits 1.0.0](https://www.conventionalcommits.org/en/v1.0.0/).
Consult it for the complete rules. This is a working summary.

```text
<type>[optional scope][!]: <description>

[optional body]

[optional footer(s)]
```

- Use `feat` for a new feature and `fix` for a bug fix. Other types are
  allowed; they do not have an implicit semantic-versioning effect.
- A scope is an optional noun describing an area of the codebase.
- The description follows the colon and space; a body begins after a
  blank line. Use a body when it adds useful context.
- Mark an actual breaking change with `!` immediately before the colon
  or a `BREAKING CHANGE: <description>` footer. Both may be used. The
  skill requests both for confirmed breaking changes to make the impact
  explicit; this is a skill convention, not a specification requirement.
- Footers follow a blank line and use a token and `: ` or ` #` separator;
  spaces in tokens become hyphens, except `BREAKING CHANGE`.
  `BREAKING-CHANGE` is synonymous with `BREAKING CHANGE`.

Examples:

```text
docs: clarify installation steps
```

```text
feat(api)!: remove the legacy endpoint

BREAKING CHANGE: clients must use the v2 endpoint.
```
