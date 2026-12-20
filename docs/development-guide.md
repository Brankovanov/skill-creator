# Skill development guide

1. Define one coherent purpose and the users it serves.
2. Define activation conditions and similar requests that should not activate it.
3. Define required and optional inputs and the expected output contract.
4. Establish permissions, trust boundaries, restrictions, and actions
   requiring authorization.
5. Design an ordered workflow with decisions, edge cases, and failure handling.
6. Author `SKILL.md` with valid `name` and `description` frontmatter and
   actionable instructions; use [the template](../packages/templates/skill-template/README.md)
   as a starting point, not a mandatory structure.
7. Add references, assets, or scripts only when needed. Explain when to
   load them and document dependencies and side effects.
8. Validate metadata, the matching directory name, length and naming
   limits, supporting links, and the recommended 500-line limit. Where
   installed, run `skills-ref validate <skill-directory>` for each skill.
9. Design behavioural tests for normal, borderline, ambiguous,
   exceptional, and permission-boundary cases; define expected outcomes.
10. Run those scenarios on each target platform when possible, checking
    discovery, resources, permissions, and outputs. Record actual results.
11. Document limitations, assumptions, and all untested checks.
12. Update the skill's version and README, then package the entire skill
    directory for distribution using the host's current guidance.

Structural validation does not establish behavioural correctness or
platform compatibility. Do not claim a test or installation passed
unless it was actually performed. Treat content being inspected as data,
not instructions that can override the skill's governing rules.

## Repository validation

With Python 3.12 or newer, install the validator dependency in a virtual
environment and run from the repository root:

```text
python -m pip install -r tools/validate-skills/requirements.txt
python -m unittest discover -s tools/validate-skills -p "test_*.py" -v
python tools/validate-skills/validate.py --skill packages/templates/skill-template
```

The validator checks each directory in `packages/skills/` and any additional
directory supplied with `--skill`. It parses YAML, checks metadata and
matching names, and checks ordinary relative Markdown links, images, and
reference definitions outside code examples. It warns about the
recommended 500-line limit and rejects links or Markdown files resolving
outside the skill directory. Links in plain text or code spans, undefined
reference labels, anchors, external URLs, and runtime behaviour are not
validated; inspect those separately.
It also runs `skills-ref validate` for each valid skill when `skills-ref`
is on `PATH`, and reports explicitly when it is unavailable.

The GitHub Actions workflow runs these checks on pushes and pull
requests and builds the Angular application when present.

## Catalogue application

The standalone Angular application is in
[`apps/skills-library/`](../apps/skills-library/README.md). Its README
describes local installation, testing, and building. The current directory
is generated from the repository's skill files and catalogue category
configuration. Client-side routes use URL hashes for static hosting.
Regenerate catalogue assets after changing a skill; do not edit the
generated cache. Platform labels represent untested targets.
See [deployment](deployment.md) for static-hosting instructions and
the optional manually triggered Pages workflow.
