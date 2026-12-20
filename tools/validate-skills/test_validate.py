import contextlib
import io
import tempfile
import unittest
from pathlib import Path
from unittest.mock import patch

from validate import main, validate_metadata, validate_skill


class ValidateSkillTests(unittest.TestCase):
    def setUp(self):
        self.temp = tempfile.TemporaryDirectory()
        self.addCleanup(self.temp.cleanup)
        self.skill = Path(self.temp.name) / "example-skill"
        self.skill.mkdir()

    def write_skill(self, frontmatter=None, body=""):
        if frontmatter is None:
            frontmatter = "name: example-skill\ndescription: A useful skill."
        (self.skill / "SKILL.md").write_text(
            f"---\n{frontmatter}\n---\n{body}\n", encoding="utf-8"
        )

    def test_valid_skill_and_relative_links(self):
        (self.skill / "references").mkdir()
        (self.skill / "references" / "guide.md").write_text("# Guide\n", encoding="utf-8")
        self.write_skill(body="[Guide](references/guide.md)\n```\n[Example](missing.md)\n```")
        self.assertEqual(validate_skill(self.skill), ([], []))

    def test_missing_and_invalid_frontmatter(self):
        self.assertIn("missing required", validate_skill(self.skill)[0][0])
        self.write_skill("name: example-skill\ndescription: [invalid")
        self.assertIn("invalid YAML", validate_skill(self.skill)[0][0])
        self.write_skill("name: example-skill\nname: example-skill\ndescription: test")
        self.assertIn("duplicate key", validate_skill(self.skill)[0][0])

    def test_unicode_name_and_invalid_names(self):
        self.assertEqual(validate_metadata(
            {"name": "умение-2", "description": "Useful"}, Path("умение-2")
        ), [])
        for name in ("Bad", "-bad", "bad--name", "bad_name", "a" * 65):
            with self.subTest(name=name):
                self.assertTrue(validate_metadata({"name": name, "description": "Useful"}, Path(name)))
        self.assertTrue(validate_metadata({"name": "other", "description": "Useful"}, self.skill))

    def test_description_limits_and_metadata_types(self):
        for description in ("", " " * 3, "a" * 1025, None):
            with self.subTest(description=description):
                self.assertTrue(validate_metadata({"name": "example-skill", "description": description}, self.skill))
        self.assertEqual(validate_metadata({"name": "example-skill", "description": "a" * 1024}, self.skill), [])
        self.assertTrue(validate_metadata({"name": "example-skill", "description": "ok", "metadata": {"version": 1}}, self.skill))

    def test_broken_and_escaping_links(self):
        self.write_skill(body="[Missing](references/missing.md)\n[Outside](../outside.md)\n[guide]: references/absent.md")
        errors, _ = validate_skill(self.skill)
        self.assertTrue(any("missing linked path" in error for error in errors))
        self.assertTrue(any("escapes skill directory" in error for error in errors))
        self.assertTrue(any("references/absent.md" in error for error in errors))

    def test_invalid_url_reports_an_error(self):
        self.write_skill(body="[Invalid](http://[broken)")
        errors, _ = validate_skill(self.skill)
        self.assertTrue(any("invalid link" in error for error in errors))

    def test_line_limit_is_a_warning(self):
        self.write_skill(body="\n".join(["text"] * 500))
        errors, warnings = validate_skill(self.skill)
        self.assertEqual(errors, [])
        self.assertTrue(any("500" in warning for warning in warnings))

    def test_cli_fails_when_reference_validator_fails(self):
        self.write_skill()
        stderr = io.StringIO()
        with patch("sys.argv", ["validate.py", "--collection", self.temp.name]), \
             patch("validate.shutil.which", return_value="skills-ref"), \
             patch("validate.subprocess.run") as run, contextlib.redirect_stderr(stderr):
            run.return_value.returncode = 1
            run.return_value.stdout = "reference error"
            run.return_value.stderr = ""
            self.assertEqual(main(), 1)
            run.assert_called_once()
        self.assertIn("reference error", stderr.getvalue())

    def test_cli_reports_invalid_skills_without_reference_validator(self):
        self.write_skill("name: example-skill")
        stderr = io.StringIO()
        stdout = io.StringIO()
        with patch("sys.argv", ["validate.py", "--collection", self.temp.name]), \
             patch("validate.shutil.which", return_value=None), \
             contextlib.redirect_stderr(stderr), contextlib.redirect_stdout(stdout):
            self.assertEqual(main(), 1)
        self.assertIn("description", stderr.getvalue())
        self.assertIn("NOT RUN", stdout.getvalue())

    def test_external_markdown_symlink_is_not_read(self):
        self.write_skill()
        outside = Path(self.temp.name) / "outside.md"
        outside.write_text("[secret](sensitive-name.md)", encoding="utf-8")
        try:
            (self.skill / "outside.md").symlink_to(outside)
        except OSError as exc:
            self.skipTest(f"symlink creation unavailable: {exc}")
        errors, _ = validate_skill(self.skill)
        self.assertTrue(any("resolves outside" in error for error in errors))
        self.assertFalse(any("sensitive-name.md" in error for error in errors))


if __name__ == "__main__":
    unittest.main()
