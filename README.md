# AI Skills Library

A collection of reusable Agent Skills for creating, maintaining, and
distributing agent workflows, with a static web catalogue for discovery
and downloads. The repository is the source of truth; the catalogue has
not yet been published. A skill is a directory containing a
`SKILL.md` instruction file and, when needed, supporting resources. This
collection uses the [open Agent Skills specification](https://agentskills.io/specification).

## Available skills

| Skill | Purpose |
| --- | --- |
| [Skill Creator](packages/skills/skill-creator/README.md) | Creates and maintains other Agent Skills. |
| [Conventional Commit Message](packages/skills/conventional-commit-message/README.md) | Analyses Git changes and generates commit messages. |

## Organization and installation

Each directory under `packages/skills/` is an independently installable
package. `packages/templates/` contains a starting point for new skills;
`apps/` contains applications; `tools/` contains repository tooling;
and `docs/` describes development and compatibility. Browse the skill
directories above or run the [catalogue](apps/skills-library/README.md) locally to search,
inspect, and download individual skill packages.
See the [deployment guide](docs/deployment.md) for static hosting; the
optional GitHub Pages workflow publishes only when manually triggered.

Copy the **entire individual skill directory**, including its references,
to a skills location supported by your agent. For example, copy
`packages/skills/conventional-commit-message/` to your project's
`.github/skills/conventional-commit-message/` for a supported Copilot
surface. Do not copy the whole `packages/skills/` directory as one skill. Check
[compatibility guidance](docs/compatibility.md) and current host
documentation before installation; locations and capabilities vary.

GitHub Copilot and Claude Code are primary targets. ChatGPT and other
implementations are intended targets where supported. Format conformance
does not guarantee discovery, tool access, or correct execution, and
these skills have not been runtime-tested on those platforms.

## Contributing and validation

See [CONTRIBUTING.md](CONTRIBUTING.md) and the
[development guide](docs/development-guide.md). The repository
validator checks skill frontmatter, directory names, and ordinary
relative Markdown links, and invokes the official `skills-ref`
validator when available. Run scenario-based
behavioural tests separately on each target platform. Structural
validation alone does not establish correct behaviour or compatibility.
Individual skill versions follow [semantic versioning](docs/versioning.md).

## License

[MIT](LICENSE).
