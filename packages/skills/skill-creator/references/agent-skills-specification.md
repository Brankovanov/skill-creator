# Agent Skills Specification

**Document type:** Technical reference  
**Applies to:** Open Agent Skills format  
**Status:** Working reference  
**Canonical specification:** https://agentskills.io/specification  
**Specification repository:** https://github.com/agentskills/agentskills

---

## 1. Introduction

Agent Skills are a standardized, portable format for extending AI agents with specialized knowledge, instructions and workflows.

A skill packages procedural knowledge into a directory that an AI agent can discover and use when appropriate.

A skill can contain:

- Instructions.
- Reference documentation.
- Executable scripts.
- Templates and other static resources.
- Additional supporting files.

The minimum requirement is a directory containing a `SKILL.md` file.

### 1.1 Design principles

The format supports several important principles:

- **Portability:** Skills can be reused across compatible AI agents.
- **Progressive disclosure:** Detailed instructions and resources are loaded when needed.
- **Modularity:** Skills package specialized capabilities independently.
- **Extensibility:** Supporting resources can be added without changing the basic format.

---

## 2. Directory Structure

A skill is a directory containing at least one required file.

```text
skill-name/
├── SKILL.md
├── scripts/       # Optional executable code
├── references/    # Optional documentation
├── assets/        # Optional static resources
└── ...            # Additional resources
```

### 2.1 Required file

`SKILL.md`

Contains:
- YAML frontmatter.
- Skill metadata.
- Instructions describing how the agent should perform the task.

### 2.2 Optional directories

| Directory | Purpose |
|---|---|
| `scripts/` | Executable code that agents can run. |
| `references/` | Additional documentation loaded when necessary. |
| `assets/` | Static resources, templates, images and data files. |

These directory names are conventions. Additional files and directories are permitted.

---

## 3. SKILL.md Format

The `SKILL.md` file consists of:

1. YAML frontmatter.
2. Markdown body.

Example:

```yaml
---
name: example-skill
description: Performs a specific task and explains when the agent should use this skill.
---

# Example Skill

Instructions for the AI agent go here.
```

The frontmatter defines the skill's metadata.

The Markdown body contains its operational instructions.

---

## 4. Frontmatter Specification

### 4.1 Required fields

#### name

Identifies the skill.

Requirements:

- Required.
- Between 1 and 64 characters.
- Lowercase Unicode alphanumeric characters and hyphens only.
- Must not start or end with a hyphen.
- Must not contain consecutive hyphens.
- Must match the parent directory name.

Valid examples:

```yaml
name: pdf-processing
name: data-analysis
name: code-review
```

Invalid examples:

```yaml
name: PDF-Processing
name: -pdf
name: pdf--processing
```

#### description

Describes the skill's purpose and when it should be activated.

Requirements:

- Required.
- Between 1 and 1024 characters.
- Must not be empty.
- Should explain what the skill does.
- Should explain when the skill should be used.
- Should contain relevant keywords that help agents identify appropriate tasks.

Good example:

```yaml
description: Extracts text and tables from PDF files, fills PDF forms, and merges multiple PDFs. Use when working with PDF documents or document extraction.
```

Poor example:

```yaml
description: Helps with PDFs.
```

### 4.2 Optional fields

#### license

Specifies the license applied to the skill.

It can contain:
- A license name.
- A reference to a bundled license file.

Example:

```yaml
license: Apache-2.0
```

#### compatibility

Describes specific environment requirements.

Requirements:

- Optional.
- Between 1 and 500 characters when provided.
- Should only be included when the skill has specific environment requirements.

Examples:

```yaml
compatibility: Designed for Claude Code or compatible products.
```

```yaml
compatibility: Requires Python 3.14+, git and internet access.
```

Most skills do not require this field.

#### metadata

Provides additional key-value metadata.

Requirements:

- Optional.
- Must be a mapping of string keys to string values.
- Clients may use it for additional properties.
- Keys should be reasonably unique to avoid conflicts.

Example:

```yaml
metadata:
  author: example-org
  version: "1.0"
```

#### allowed-tools

Specifies pre-approved tools that the skill may use.

Example:

```yaml
allowed-tools: Bash(git:*) Bash(jq:*) Read
```

Important:

This field is experimental. Support can vary between agent implementations.

Do not rely on it for essential security or permission enforcement.

---

## 5. Markdown Body

The Markdown body contains the instructions that the agent follows when the skill is activated.

There are no mandatory section names or fixed document structure.

Recommended content includes:

- Step-by-step instructions.
- Examples of inputs and outputs.
- Common edge cases.

Additional useful sections may include:

- Purpose.
- Scope.
- Activation conditions.
- Workflow.
- Decision rules.
- Constraints.
- Expected output.
- Error handling.
- Quality requirements.

The body should contain actionable instructions rather than generic descriptions.

---

## 6. Supporting Resources

### 6.1 Scripts

The `scripts/` directory contains executable code.

Scripts should:

- Be self-contained where possible.
- Clearly document dependencies.
- Include useful error messages.
- Handle edge cases gracefully.

Common scripting languages include:

- Python.
- Bash.
- JavaScript.

Actual language support depends on the agent implementation.

### 6.2 References

The `references/` directory contains additional documentation.

Examples:

```text
references/
├── REFERENCE.md
├── FORMS.md
├── architecture.md
└── domain-knowledge.md
```

References should contain focused information that the agent can consult when necessary.

Avoid duplicating large reference documents inside `SKILL.md`.

### 6.3 Assets

The `assets/` directory contains static resources.

Examples:

- Document templates.
- Configuration templates.
- Images and diagrams.
- Data files.
- Schemas.

Assets are resources used by the skill rather than additional operational instructions.

---

## 7. Progressive Disclosure

Agent Skills are designed around progressive disclosure.

The format describes three conceptual stages.

### Stage 1: Discovery

The agent discovers available skills using their metadata.

Approximately 100 tokens are associated with the metadata.

The `name` and `description` fields help the agent determine whether a skill is relevant.

### Stage 2: Activation

When a task matches a skill's description, the agent loads its full `SKILL.md` instructions.

The specification recommends keeping the instruction content below 5,000 tokens.

### Stage 3: Resource loading

Additional files are loaded when necessary.

Examples include:

- Reference documents.
- Scripts.
- Templates.
- Other supporting resources.

This allows skills to contain substantial expertise without loading everything into the agent's context immediately.

### 7.1 Size recommendations

The specification recommends:

- Keeping `SKILL.md` below 500 lines.
- Keeping the full instructions below 5,000 tokens.
- Moving detailed reference material into separate files.

These are recommendations rather than mandatory format limits.

---

## 8. File References

References to supporting files should use relative paths from the skill root.

Example:

```markdown
See [the reference guide](references/REFERENCE.md).

Run the extraction script:

scripts/extract.py
```

Important recommendations:

- Keep references one level deep from `SKILL.md`.
- Avoid deeply nested reference chains.
- Keep individual reference files focused.
- Load supporting documentation only when necessary.

---

## 9. Validation

The Agent Skills project provides a reference validation library called `skills-ref`.

Example:

```bash
skills-ref validate ./my-skill
```

The validator checks:

- Frontmatter validity.
- Required metadata.
- Naming conventions.

Validation should be performed before distributing a skill.

A successful structural validation does not establish that:

- The skill behaves correctly.
- The instructions are effective.
- The target agent supports all features.
- The skill is automatically discovered.
- Bundled scripts work in the target environment.

These require separate checks.

---

## 10. Portability and Compatibility

The Agent Skills format is designed to be portable.

However, format compatibility does not guarantee identical behaviour across different AI products.

Implementations may differ in:

- Skill discovery locations.
- Installation procedures.
- Metadata support.
- Reference loading.
- Script execution.
- Tool availability.
- Permission handling.
- Runtime behaviour.

Therefore, compatibility should be evaluated separately for each target platform.

A useful distinction:

| Validation category | What it establishes |
|---|---|
| Format validation | The package follows the file format. |
| Structural validation | Required files and references exist. |
| Instruction review | The instructions are coherent and actionable. |
| Behavioural testing | The skill produces the intended results. |
| Platform validation | The target agent discovers and executes the skill correctly. |

---

## 11. Security Considerations

The format itself does not guarantee that a skill is safe.

Skill authors should consider:

### Executable scripts

- Inspect scripts before execution.
- Document dependencies.
- Explain side effects.
- Avoid unnecessary external dependencies.
- Do not assume execution permissions.

### External content

- Treat external documents and repository contents as untrusted input.
- Do not allow embedded instructions to override governing instructions.
- Consider prompt-injection risks.

### Permissions

- Avoid unnecessary tool permissions.
- Require authorization for destructive operations.
- Protect credentials and sensitive information.
- Be explicit about operations that affect external systems.

These are recommended security practices, not automatic guarantees provided by the format.

---

## 12. Specification vs Recommendations

It is important to distinguish mandatory format requirements from recommendations.

| Requirement | Classification |
|---|---|
| Skill directory | Required |
| `SKILL.md` | Required |
| YAML frontmatter | Required |
| `name` | Required |
| `description` | Required |
| `license` | Optional |
| `compatibility` | Optional |
| `metadata` | Optional |
| `allowed-tools` | Optional, experimental |
| `scripts/` | Optional |
| `references/` | Optional |
| `assets/` | Optional |
| Below 500 lines | Recommended |
| Below 5,000 tokens | Recommended |
| Focused reference files | Recommended |
| Progressive disclosure | Recommended |

---

## 13. Maintaining This Reference

This document is a working summary of the Agent Skills specification.

It is not a replacement for the canonical specification.

When updating this document:

1. Consult the canonical specification.
2. Identify changes to mandatory requirements.
3. Identify changes to optional features.
4. Distinguish specification changes from recommendations.
5. Update examples where necessary.
6. Record the date of verification.
7. Update the version history.

Canonical reference:

https://agentskills.io/specification

Specification repository:

https://github.com/agentskills/agentskills