import assert from 'node:assert/strict';
import { mkdtempSync, mkdirSync, readFileSync, rmSync, symlinkSync, writeFileSync } from 'node:fs';
import os from 'node:os';
import path from 'node:path';
import { test } from 'node:test';
import { unzipSync } from 'fflate';
import { buildCatalogue, writeCatalogue } from './generate-catalogue.mjs';

function fixture(t) {
  const root = mkdtempSync(path.join(os.tmpdir(), 'ai-skills-test-'));
  t.after(() => rmSync(root, { recursive: true, force: true }));
  const skillsDir = path.join(root, 'skills');
  const skill = path.join(skillsDir, 'example-skill');
  mkdirSync(path.join(skill, 'references'), { recursive: true });
  const skillText = '---\nname: example-skill\ndescription: A useful skill.\nmetadata:\n  version: "1.2.3"\n---\n# Example\n';
  writeFileSync(path.join(skill, 'SKILL.md'), skillText);
  writeFileSync(path.join(skill, 'references', 'guide.md'), '<script>untrusted</script>\n');
  writeFileSync(path.join(skill, 'binary.dat'), Buffer.from([0, 255, 7]));
  return {
    root, skillsDir, skill, skillText,
    config: { targetPlatforms: ['GitHub Copilot', 'Claude Code'], categories: { 'example-skill': 'Development' } }
  };
}

test('discovers metadata and creates an archive preserving all original bytes', t => {
  const { skillsDir, skill, skillText, config } = fixture(t);
  mkdirSync(path.join(skill, 'empty'));
  const result = buildCatalogue({ skillsDir, config });
  const summary = result.index.skills[0];
  assert.equal(summary.name, 'example-skill');
  assert.equal(summary.version, '1.2.3');
  assert.equal(summary.category, 'Development');
  assert.equal(summary.updated, null);
  assert.equal(summary.sourceUrl, null);
  assert.ok(summary.platforms.every(platform => platform.status === 'untested'));
  assert.equal(result.details[0].files.find(file => file.path === 'binary.dat').text, null);
  assert.equal(result.details[0].files.find(file => file.path === 'references/guide.md').text, '<script>untrusted</script>\n');
  const extracted = unzipSync(result.archives[0].bytes);
  assert.ok(Object.hasOwn(extracted, 'example-skill/empty/'));
  assert.equal(Buffer.from(extracted['example-skill/SKILL.md']).toString(), skillText);
  assert.deepEqual(Buffer.from(extracted['example-skill/binary.dat']), readFileSync(path.join(skill, 'binary.dat')));
  assert.deepEqual(Buffer.from(extracted['example-skill/references/guide.md']), readFileSync(path.join(skill, 'references', 'guide.md')));
});

test('rejects linked directories instead of packaging external content', t => {
  const { root, skillsDir, skill, config } = fixture(t);
  const outside = path.join(root, 'outside');
  mkdirSync(outside);
  try {
    symlinkSync(outside, path.join(skill, 'linked'), 'junction');
  } catch (error) {
    if (error.code === 'EPERM' || error.code === 'EACCES') return t.skip('Link creation is not permitted');
    throw error;
  }
  assert.throws(() => buildCatalogue({ skillsDir, config }), /Symbolic links are not supported/);
});

test('supports explicit GitHub source configuration and rejects incomplete or unsafe URLs', t => {
  const { skillsDir, config } = fixture(t);
  const result = buildCatalogue({
    skillsDir, config, repositoryUrl: 'https://github.com/example/ai-skills', repositoryRef: 'main'
  });
  assert.equal(result.index.skills[0].sourceUrl, 'https://github.com/example/ai-skills/tree/main/packages/skills/example-skill');
  assert.throws(() => buildCatalogue({ skillsDir, config, repositoryUrl: 'https://github.com/example/repo' }), /Set both/);
  assert.throws(() => buildCatalogue({ skillsDir, config, repositoryUrl: 'https://evil.example/repo', repositoryRef: 'main' }), /GitHub repository/);
  assert.throws(() => buildCatalogue({ skillsDir, config, repositoryUrl: 'https://github.com/example/repo', repositoryRef: ' ' }), /non-empty Git reference/);
});

test('validates metadata and gives new skills an uncategorized fallback', t => {
  const { skillsDir, skill, config } = fixture(t);
  const newSkill = path.join(skillsDir, 'constructor');
  mkdirSync(newSkill);
  writeFileSync(path.join(newSkill, 'SKILL.md'), '---\nname: constructor\ndescription: A new skill.\nmetadata:\n  version: "1.0.0-beta.1+build.2"\n---\n');
  const result = buildCatalogue({ skillsDir, config });
  assert.equal(result.index.skills.find(item => item.name === 'constructor').category, 'Uncategorized');
  writeFileSync(path.join(skill, 'SKILL.md'), '---\nname: example-skill\ndescription: Missing version\n---\n');
  assert.throws(() => buildCatalogue({ skillsDir, config }), /metadata.version/);
});

test('regenerates only a recognized cache and removes stale generated output', t => {
  const { root, skillsDir, config } = fixture(t);
  const result = buildCatalogue({ skillsDir, config });
  const cache = path.join(root, 'cache');
  mkdirSync(cache);
  writeFileSync(path.join(cache, 'user-file'), 'do not delete');
  assert.throws(() => writeCatalogue(cache, result), /unrecognized catalogue cache/);
  assert.equal(readFileSync(path.join(cache, 'user-file'), 'utf8'), 'do not delete');
  const generated = path.join(root, 'generated');
  writeCatalogue(generated, result);
  writeFileSync(path.join(generated, 'assets', 'stale.json'), 'old');
  writeCatalogue(generated, result);
  assert.throws(() => readFileSync(path.join(generated, 'assets', 'stale.json')), { code: 'ENOENT' });
});
