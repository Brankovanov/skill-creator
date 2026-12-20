# Conventional Commit Message

**Version:** 1.0.1

Recommends a Conventional Commit message after read-only inspection of a
Git working tree. Staged changes take priority; if none are staged, it
considers unstaged tracked changes and relevant untracked files. It never
stages or unstages, commits, changes branches, fetches, pulls, pushes, or
otherwise modifies the repository.

Copy this entire directory to a supported agent skill location; consult
the host's current installation documentation. The collection's
`docs/compatibility.md` contains deployment guidance. Git and read access
to the target repository are required.

The [reference](references/conventional-commits.md) summarizes
Conventional Commits 1.0.0. [Test cases](tests/test-cases.md) describe
scenarios to execute on a target agent; they are not evidence of runtime
testing. Skill instructions are not an enforcement mechanism. Where
available, configure the host to deny filesystem writes, network access,
and process execution except approved read-only inspection commands.
If the host cannot enforce those restrictions, do not treat this skill
alone as a security boundary.
