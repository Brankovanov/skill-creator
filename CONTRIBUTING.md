# Contributing

1. Define a focused skill and its intended triggers, inputs, outputs, and
   permissions. Propose substantial changes for discussion before investing
   in them.
2. Copy `packages/templates/skill-template/` into `packages/skills/<skill-name>/`. Rename
   its `name` field to match the new directory, then replace the
   placeholders and update its README. Names must follow the
   [specification](https://agentskills.io/specification): 1-64 lowercase
   Unicode alphanumeric characters or hyphens, with no leading,
   trailing, or consecutive hyphens.
3. Add supporting resources only when needed. Use relative links and
   document when the agent should consult them. Do not include secrets.
4. Validate the package and write realistic behavioural scenarios,
   including failures and permission boundaries. Record what you
   actually tested and what remains untested. Run the repository
   validator and its tests as described in the
   [development guide](docs/development-guide.md#repository-validation).
5. Update the skill's version, README, and the root skill table when
   appropriate. See [versioning](docs/versioning.md).
6. Assign a category in `apps/skills-library/catalogue.config.json` if
   useful, then regenerate the catalogue and verify the skill and its
   ZIP. Platform labels are targets, not verified compatibility claims.

When a GitHub repository is available, submit a pull request describing
the change, validation performed, behavioural test results, and remaining
limitations. Review scripts and dependencies for side effects; treat
repository and external content as untrusted input.

See the [development guide](docs/development-guide.md) for the full
workflow and [compatibility](docs/compatibility.md) for host-specific
limitations. Contributions are licensed under the [MIT license](LICENSE).
