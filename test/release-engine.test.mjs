// The workflow that attaches the engine to a release of this repository
// (.github/workflows/release-engine.yml). GitHub runs it; here, its triggers, its permission, its
// actions and what it never does are read (test 1), and the `run:` of its steps are played, as
// written, on a repository of the occasion with `gh` replaced by a script that keeps the files it is
// given and the notes of the release: the zip, its checksum, a second run (test 2), an engine that is not
// its manifest, a tag that does not exist (test 3), a changelog without a section for the tag (test 4),
// and the links added to the notes, once, the rest of the notes kept (test 6), each leading to a file of
// the engine and a section of it (test 7).
//
// The engine played is a small one, made here around the integrity.mjs of the engine: the folder of
// this repository is not compared with its manifest by the suite (CLAUDE.md, « Gotchas »).
//
// Run with `npm test` (needs `npm ci`, git, unzip and sha256sum).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import { copyFileSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { delimiter, dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import GithubSlugger from 'github-slugger';
import yaml from 'js-yaml';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const TEXT = readFileSync(join(ROOT, '.github', 'workflows', 'release-engine.yml'), 'utf8');
const WORKFLOW = yaml.load(TEXT);
const JOB = WORKFLOW.jobs.engine;

const TAG = 'v9.8.7';
const ZIP = `zurp-o-matic-${TAG}.zip`;
const SUM = `${ZIP}.sha256`;

/**
 * The `gh` of the occasion: each call a line of calls.txt, its arguments separated by spaces; the files of
 * an upload kept in assets/; the notes of the release, notes.md, printed by `release view` with the newline
 * `--jq` adds, replaced by `release edit`. Any other command fails.
 */
const GH = `#!/usr/bin/env bash
echo "$*" >> "$GH_BOX/calls.txt"
case "$1 $2" in
  'release upload') for a in "$@"; do if [ -f "$a" ]; then cp "$a" "$GH_BOX/assets/"; fi; done ;;
  'release view') cat "$GH_BOX/notes.md"; echo ;;
  'release edit') [ "$4" = --notes-file ] && cp "$5" "$GH_BOX/notes.md" ;;
  *) exit 1 ;;
esac
`;
/** The calls of `gh` in `box`, in order. */
const callsOf = (box) => readFileSync(join(box, 'calls.txt'), 'utf8').trim().split('\n');
const UPLOAD = `release upload ${TAG} ${ZIP} ${SUM} --clobber --repo owner/repository`;
const VIEW = `release view ${TAG} --json body --jq .body --repo owner/repository`;
const EDIT = `release edit ${TAG} --notes-file linked.md --repo owner/repository`;

/** The changelogs of the engine of the occasion: a section for TAG in each. */
const CHANGELOGS = { 'CHANGELOG.md': `# Changelog\n\n## ${TAG} — 2026-12-30\n\n## v9.8.6 — 2026-12-10\n`, 'CHANGELOG.fr.md': `# Changelog\n\n## ${TAG}\n\n## v9.8.6 — 2026-12-10\n` };

/**
 * A repository of the occasion in a temporary folder: an engine (integrity.mjs, a hidden file, a file
 * in a folder, its changelogs — `changelogs`, their text by name) at its manifest, or changed after it
 * (`drifted`), beside a file that is not the engine's, tagged TAG; then a commit that changes the
 * engine after the tag, and gives it the changelogs it should have had. `notes`: those of the release.
 */
function makeBox({ drifted = false, changelogs = CHANGELOGS, notes = 'The notes.' } = {}) {
  const box = mkdtempSync(join(tmpdir(), 'release-engine-'));
  const repo = join(box, 'repo');
  const engine = join(repo, 'zurp-o-matic');
  const git = (...args) => execFileSync('git', ['-c', 'user.name=t', '-c', 'user.email=t@t', ...args], { cwd: repo, stdio: 'pipe' });
  mkdirSync(join(engine, 'catalog'), { recursive: true });
  mkdirSync(join(box, 'bin'));
  mkdirSync(join(box, 'assets'));
  writeFileSync(join(box, 'bin', 'gh'), GH, { mode: 0o755 });
  writeFileSync(join(box, 'notes.md'), notes);
  copyFileSync(join(ROOT, 'zurp-o-matic', 'integrity.mjs'), join(engine, 'integrity.mjs'));
  writeFileSync(join(engine, '.gitattributes'), '* -text\n');
  writeFileSync(join(engine, 'catalog', 'a.mjs'), 'at the tag\n');
  for (const [name, text] of Object.entries(changelogs)) writeFileSync(join(engine, name), text);
  writeFileSync(join(repo, 'README.md'), 'not the engine\n');
  execFileSync(process.execPath, [join(engine, 'integrity.mjs'), '--write'], { stdio: 'pipe' });
  if (drifted) writeFileSync(join(engine, 'catalog', 'a.mjs'), 'edited after the manifest\n');
  git('init', '-q', '-b', 'main');
  git('add', '-A');
  git('commit', '-q', '-m', 'the tag');
  git('tag', TAG);
  writeFileSync(join(engine, 'catalog', 'a.mjs'), 'after the tag\n');
  for (const [name, text] of Object.entries(CHANGELOGS)) writeFileSync(join(engine, name), text);
  git('add', '-A');
  git('commit', '-q', '-m', 'after the tag');
  return box;
}

/**
 * Plays the `run:` of the steps of the job in `box`, in order, each in its own bash as GitHub does
 * (`bash -e`), up to the first that fails, on a runner of its own (RUNNER_TEMP). Returns the name of
 * the step that failed, or null, and what the steps wrote.
 */
function play(box, tag = TAG) {
  const temp = mkdtempSync(join(box, 'runner-'));
  let output = '';
  for (const step of JOB.steps.filter((s) => 'run' in s)) {
    const r = spawnSync('bash', ['-e', '-c', step.run], {
      cwd: join(box, 'repo'),
      env: {
        ...process.env,
        PATH: [join(box, 'bin'), dirname(process.execPath), process.env.PATH].join(delimiter),
        RUNNER_TEMP: temp,
        TAG: tag,
        GITHUB_REPOSITORY: 'owner/repository',
        GH_BOX: box,
      },
      encoding: 'utf8',
    });
    output += r.stdout + r.stderr;
    if (r.status !== 0) return { failed: step.name, output };
  }
  return { failed: null, output };
}

// 1 -------------------------------------------------------------------------------------------------
test('1. the workflow runs on a release published and by hand for a tag, on the files of that tag, with the GITHUB_TOKEN of the job and the one permission to write in this repository; it creates neither tag nor release', () => {
  assert.deepEqual(WORKFLOW.on.release, { types: ['published'] });
  assert.equal(WORKFLOW.on.workflow_dispatch.inputs.tag.required, true);
  assert.deepEqual(Object.keys(WORKFLOW.on).sort(), ['release', 'workflow_dispatch']);
  assert.equal(JOB.env.TAG, '${{ github.event.release.tag_name || inputs.tag }}');

  assert.deepEqual(WORKFLOW.permissions, { contents: 'write' });
  assert.deepEqual(Object.keys(WORKFLOW.jobs), ['engine']);
  assert.ok(!('permissions' in JOB), 'no permission of the job beside those of the workflow');
  assert.deepEqual([...new Set([...TEXT.matchAll(/secrets\.(\w+)/g)].map((m) => m[1]))], ['GITHUB_TOKEN']);

  // The first versions of the actions on Node 24, those of zurp-o-matic/setup/deploy.yml.
  assert.deepEqual(JOB.steps.filter((s) => 'uses' in s).map((s) => s.uses), ['actions/checkout@v5', 'actions/setup-node@v5']);
  assert.equal(JOB.steps[0].with.ref, 'refs/tags/${{ env.TAG }}');

  const runs = JOB.steps.map((s) => s.run ?? '').join('\n');
  assert.deepEqual(runs.match(/\bgh .*/g).map((c) => c.split(' ').slice(0, 3).join(' ')), ['gh release upload', 'gh release view', 'gh release edit'], 'the commands sent to GitHub');
  assert.doesNotMatch(runs, /git (tag|push)/);
  assert.doesNotMatch(runs, /\$\{\{/, 'the tag reaches the commands by the environment only');
});

// 2 -------------------------------------------------------------------------------------------------
test('2. its steps, played: the zip holds the folder zurp-o-matic/ of the tag, hidden files included, and nothing else, sha256sum -c accepts its checksum, both are attached to the release of the tag; played again, they replace them', () => {
  const box = makeBox();
  try {
    const first = play(box);
    assert.equal(first.failed, null, first.output);
    assert.match(first.output, /engine integrity: OK/);

    const assets = join(box, 'assets');
    assert.deepEqual(readdirSync(assets).sort(), [ZIP, SUM]);
    const listed = execFileSync('unzip', ['-Z1', ZIP], { cwd: assets, encoding: 'utf8' }).trim().split('\n');
    assert.deepEqual(listed.filter((p) => !p.endsWith('/')).sort(), ['.gitattributes', 'CHANGELOG.fr.md', 'CHANGELOG.md', 'SHA256SUMS', 'catalog/a.mjs', 'integrity.mjs'].map((p) => `zurp-o-matic/${p}`));
    assert.ok(listed.every((p) => p.startsWith('zurp-o-matic/')), listed.join(', '));
    assert.equal(execFileSync('unzip', ['-p', ZIP, 'zurp-o-matic/catalog/a.mjs'], { cwd: assets, encoding: 'utf8' }), 'at the tag\n');
    // Beside the zip, wherever both were downloaded: the checksum names the file, not a path.
    assert.equal(execFileSync('sha256sum', ['-c', SUM], { cwd: assets, encoding: 'utf8' }), `${ZIP}: OK\n`);

    assert.deepEqual(callsOf(box), [UPLOAD, VIEW, EDIT]);
    const bytes = readFileSync(join(assets, ZIP));
    const second = play(box);
    assert.equal(second.failed, null, second.output);
    assert.deepEqual(callsOf(box).slice(3), [UPLOAD, VIEW], 'run again: --clobber replaces the files, the notes are left as they are');
    assert.ok(readFileSync(join(assets, ZIP)).equals(bytes), 'the same tag, the same zip');
  } finally {
    rmSync(box, { recursive: true, force: true });
  }
});

// 3 -------------------------------------------------------------------------------------------------
test('3. an engine that is not its manifest stops at the check, the file named, and a tag that does not exist at the zip: nothing is attached', () => {
  for (const [what, options, tag, step, said] of [
    ['an engine edited', { drifted: true }, TAG, 'Check the zip (checksum, then the engine unpacked)', /modified: zurp-o-matic\/catalog\/a\.mjs/],
    ['no such tag', {}, 'v0.0.1', 'Make the zip and its checksum', /refs\/tags\/v0\.0\.1/],
  ]) {
    const box = makeBox(options);
    try {
      const { failed, output } = play(box, tag);
      assert.equal(failed, step, `${what}: ${output}`);
      assert.match(output, said, what);
      assert.ok(!existsSync(join(box, 'calls.txt')), `${what}: gh is not called`);
      assert.deepEqual(readdirSync(join(box, 'assets')), [], what);
    } finally {
      rmSync(box, { recursive: true, force: true });
    }
  }
});

// 4 -------------------------------------------------------------------------------------------------
test('4. a changelog without a section for the tag, in one language or in both, stops before anything is attached; the section of another version, or the tag in a text, is not one', () => {
  const step = 'Check the changelog (a section for the tag, in both languages)';
  const without = `# Changelog\n\n${TAG} is not a heading.\n\n### ${TAG}\n\n## ${TAG}-beta.1 — 2026-12-10\n\n## ${TAG.replaceAll('.', 'x')}\n`;
  for (const [what, changelogs, file] of [
    ['no section in English', { ...CHANGELOGS, 'CHANGELOG.md': without }, 'CHANGELOG.md'],
    ['no section in French', { ...CHANGELOGS, 'CHANGELOG.fr.md': without }, 'CHANGELOG.fr.md'],
    ['no changelog', {}, 'CHANGELOG.md'],
  ]) {
    const box = makeBox({ changelogs });
    try {
      const { failed, output } = play(box);
      assert.equal(failed, step, `${what}: ${output}`);
      assert.ok(output.includes(`::error::zurp-o-matic/${file} has no section for ${TAG}`), `${what}: ${output}`);
      assert.ok(!existsSync(join(box, 'calls.txt')), `${what}: gh is not called`);
      assert.deepEqual(readdirSync(join(box, 'assets')), [], what);
    } finally {
      rmSync(box, { recursive: true, force: true });
    }
  }
});

// 5 -------------------------------------------------------------------------------------------------
test('5. the changelogs of the engine, as they are written, have a section the workflow finds for each of their versions', () => {
  const texts = Object.fromEntries(Object.keys(CHANGELOGS).map((name) => [name, readFileSync(join(ROOT, 'zurp-o-matic', name), 'utf8')]));
  const versions = [...texts['CHANGELOG.md'].matchAll(/^## (\S+)/gm)].map((m) => m[1]);
  assert.ok(versions.includes('v1.1.0'), versions.join(', '));
  const run = JOB.steps.find((s) => s.name?.startsWith('Check the changelog')).run;
  const temp = mkdtempSync(join(tmpdir(), 'release-changelog-'));
  try {
    mkdirSync(join(temp, 'unpacked', 'zurp-o-matic'), { recursive: true });
    for (const [name, text] of Object.entries(texts)) writeFileSync(join(temp, 'unpacked', 'zurp-o-matic', name), text);
    const status = (tag) => spawnSync('bash', ['-e', '-c', run], { env: { ...process.env, RUNNER_TEMP: temp, TAG: tag } }).status;
    for (const version of versions) assert.equal(status(version), 0, version);
    assert.equal(status('v0.0.1'), 1, 'a version the changelog does not have');
  } finally {
    rmSync(temp, { recursive: true, force: true });
  }
});

// 6 -------------------------------------------------------------------------------------------------
test('6. the links are added at the head of the notes of the release, the notes kept as they are after them; run again, also after the notes are edited on GitHub, nothing is added nor lost', () => {
  for (const [what, notes] of [
    ['some notes', '## Changes\n\n- `a` & "b", $HOME, 100 %\\n\n\n<!-- a comment -->\n  indented'],
    ['no notes', ''],
  ]) {
    const box = makeBox({ notes });
    const notesOf = () => readFileSync(join(box, 'notes.md'), 'utf8');
    try {
      const first = play(box);
      assert.equal(first.failed, null, first.output);
      const linked = notesOf();
      assert.ok(linked.endsWith(`|\n\n${notes}\n`), `${what}: ${linked}`);
      for (const document of ['INSTALL', 'setup/README', 'CHANGELOG']) {
        for (const suffix of ['.md', '.fr.md']) assert.equal(linked.split(`https://github.com/owner/repository/blob/${TAG}/zurp-o-matic/${document}${suffix}`).length, 2, `${what}: ${document}${suffix}, once`);
      }

      assert.equal(play(box).failed, null, what);
      assert.equal(notesOf(), linked, `${what}: run again`);
      // GitHub's form writes each line ending as CRLF.
      const edited = `One more line.\n${linked}And another.`.replaceAll('\n', '\r\n');
      writeFileSync(join(box, 'notes.md'), edited);
      assert.equal(play(box).failed, null, what);
      assert.equal(notesOf(), edited, `${what}: run again on notes edited`);
    } finally {
      rmSync(box, { recursive: true, force: true });
    }
  }
});

// 7 -------------------------------------------------------------------------------------------------
test('7. each link of the notes leads to a file of the engine, and to a section of it: § 10 of the setup guide, the section of the tag in the changelog, dated or not', () => {
  const box = makeBox();
  try {
    assert.equal(play(box).failed, null);
    const links = [...readFileSync(join(box, 'notes.md'), 'utf8').matchAll(/\]\(https:\/\/github\.com\/owner\/repository\/blob\/v9\.8\.7\/zurp-o-matic\/([^)#]+)(?:#([^)]+))?\)/g)].map(([, file, anchor]) => ({ file, anchor }));
    assert.equal(links.length, 6);
    for (const { file, anchor } of links) {
      assert.ok(existsSync(join(ROOT, 'zurp-o-matic', file)), file);
      if (file.startsWith('INSTALL')) continue;
      // The changelogs are those of the occasion, at the tag; the guide is the engine's.
      const text = CHANGELOGS[file] ?? readFileSync(join(ROOT, 'zurp-o-matic', file), 'utf8').replace(/^\s*```[\s\S]*?^\s*```$/gm, '');
      const slugger = new GithubSlugger();
      const title = [...text.matchAll(/^#+ (.+)$/gm)].map((m) => m[1]).find((t) => slugger.slug(t) === anchor);
      assert.ok(title?.startsWith(CHANGELOGS[file] ? TAG : '10. '), `${file}#${anchor}: « ${title} »`);
    }
  } finally {
    rmSync(box, { recursive: true, force: true });
  }
});
