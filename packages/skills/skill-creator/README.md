# Skill Creator

**Version:** 1.1.0

A portable Agent Skill for designing, authoring, reviewing, validating, testing, packaging, and maintaining other skills.

## Contents

- `SKILL.md` — operational instructions for the Skill Creator.
- `references/agent-skills-specification.md` — working reference for the open Agent Skills format.

## Use

Place this directory in a skills location supported by your agent, or package/install it using the target platform's current instructions.

The skill follows the open Agent Skills format. Host-specific installation, discovery, and feature support can vary. Consult the target platform's official documentation before deployment.

## Validation

Where available, run:

```bash
skills-ref validate ./skill-creator
```

Structural validation does not establish behavioural correctness or compatibility with a particular host. Test those separately.

## Scope

The skill is instruction-first. It does not require scripts, network access, or external dependencies for its core workflow. It consults the bundled specification reference when format requirements matter.
