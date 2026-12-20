# Compatibility and installation

The portable packages target the
[Agent Skills format](https://agentskills.io/specification). A valid
format does not establish any of the following:

- **Discovery:** whether a specific agent finds the skill.
- **Installation:** whether the host accepts the chosen location or package.
- **Tool availability:** whether Git, filesystem access, or other needed
  tools and permissions exist in the agent's environment.
- **Runtime behaviour:** whether the skill is invoked and produces the
  intended result.

Copy an entire skill directory, not just `SKILL.md`, into an applicable
location. The locations below are deployment guidance, not a guarantee:
verify them against the host's current documentation and your specific
surface before use.

| Platform | Personal location | Repository location / distribution |
| --- | --- | --- |
| Claude Code | `~/.claude/skills/` | `.claude/skills/` |
| GitHub Copilot | `~/.copilot/skills/` | `.github/skills/` or `.agents/skills/` |
| ChatGPT | Skills interface or upload, where available | Packaged skill ZIP for distribution, where accepted; support varies |

For ZIP distribution, include the complete named skill directory and its
resources; confirm the target interface's current packaging and import
requirements first. A ZIP alone does not guarantee ChatGPT installation
or repository-scoped discovery. OpenAI also documents standalone skills
in the ChatGPT desktop app and plugin-based distribution; availability
and workflows vary.

Documentation consulted 2026-12-19:

- [GitHub Copilot agent skills](https://docs.github.com/en/copilot/concepts/customizations/agent-skills)
- [Claude Code skills](https://code.claude.com/docs/en/skills)
- [OpenAI: Build skills](https://developers.openai.com/codex/skills/)

The GitHub and Claude locations are documented by their respective
providers; ChatGPT upload and ZIP support for a particular account or
surface is **unverified**. No skills in this collection have been
installed or runtime-tested on these platforms. Verify discovery, access
to referenced files and tools, and relevant behavioural scenarios
separately for every target environment.
