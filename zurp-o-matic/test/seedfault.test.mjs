// seedfault (seedfault.mjs): the member repository the engine writes for an organisation from the
// latest release of seedfault, to prove its installation. Written before any build, with no token,
// under the names the organisation gives its files, byte for byte but the README; its header, its
// footer and its signal workflow are the README kit's, the organisation's templates included, as the
// kit itself judges them after a build; the check of a member finds no error in it; the clone of the
// organisation's seedfault is updated, and any other folder that holds something is refused, untouched,
// as is every folder when the release cannot be taken.
//
// The releases are those of a seedfault of test (seedfault-release.mjs): GitHub is never reached.
//
// Run with `node --test zurp-o-matic/test/*.test.mjs` from the site's root (support.mjs).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync, spawnSync } from 'node:child_process';
import net from 'node:net';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, utimesSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join, relative, sep } from 'node:path';
import yaml from 'js-yaml';

import { CONFIG_FILE, readConfig } from '../config.mjs';
import { SNAPSHOT_DIR, readAndSnapshot } from '../catalog/loader.mjs';
import { SOURCE_VAR, TOKEN_VAR, simulatorBackend } from '../catalog/source.mjs';
import { KIT_FOOTER, KIT_SIGNAL, README, SIGNAL_WORKFLOW, checkLine, checkSource, kitHeader, memberKitProblems, readMemberFiles } from '../catalog/member-kit.mjs';
import { KIT_DIR } from '../kit-urls.mjs';
import { main as seedfaultMain } from '../seedfault.mjs';
import { README_TEXT, SEEDFAULT, releaseOf, serve, served } from './seedfault-release.mjs';
import { ACME, ENGINE, SIMULATOR, call, kitOf, outcome, put, walk } from './support.mjs';

// This process makes no connection, and has neither a source of the catalog nor a token in its
// environment: no test of this file needs any.
net.Socket.prototype.connect = () => {
  throw new Error('a connection was tried');
};
for (const name of [SOURCE_VAR, TOKEN_VAR, 'GITHUB_TOKEN', 'GH_TOKEN']) delete process.env[name];

const RELEASE = releaseOf('v1.0.0');

/** The command, for the site `root`, writing `out` (none given: no `--out`), called; `release`, the latest of seedfault. */
function write(root, out, release = RELEASE) {
  serve(release);
  return call(seedfaultMain, ['--root', root, ...(out === undefined ? [] : ['--out', out])]);
}
/** The same, run as a process; `release`, null when GitHub cannot be reached. */
const writeRun = (root, out, release = RELEASE) => outcome(spawnSync(process.execPath, [...served(release), join(ENGINE, 'seedfault.mjs'), '--root', root, ...(out === undefined ? [] : ['--out', out])], { encoding: 'utf8' }));

/** A site never built: Acme-Tools' configuration alone, edited by `edit` — no member, no snapshot. */
function newSite(edit = () => {}) {
  const root = mkdtempSync(join(tmpdir(), 'engine-seedfault-'));
  const raw = structuredClone(ACME);
  delete raw.files.interpretation;
  edit(raw);
  writeFileSync(join(root, CONFIG_FILE), yaml.dump(raw));
  return root;
}

/** The organisation's own templates of the two blocks and of the workflow, and a text of its kit.yml, in `root`. */
function ownTemplates(root) {
  put(join(root, 'kit', 'kit.yml'), 'motto: Built to last\n');
  put(join(root, 'kit', 'product-header.md'), '---\nx: 1\n---\n<!-- own header -->\n{{motto}}: {{{repoPath}}} {{posterPath}} {{iconPath}}\n<!-- /own header -->\n');
  put(join(root, 'kit', 'product-footer.md'), '---\nx: 1\n---\n<!-- own footer -->\n{{org}}, {{motto}}\n<!-- /own footer -->\n');
  put(join(root, 'kit', 'signal-workflow.md'), '---\nx: 1\n---\n{{=<% %>=}}\n# <%&motto%>\non: push\n# to <%&siteRepo%>\n');
}

/** Every file under `dir`, by its path relative to it with `/`, sorted. */
const listing = (dir) => walk(dir).map((f) => relative(dir, f).split(sep).join('/')).sort();

/** Every file under `dir`, `.git` included, its bytes by its path. */
const contents = (dir) => Object.fromEntries(listing(dir).map((f) => [f, readFileSync(join(dir, f)).toString('base64')]));
/** The same, without `.git`. */
const worktree = (dir) => Object.fromEntries(Object.entries(contents(dir)).filter(([f]) => !f.startsWith('.git/')));

/** git, run in `dir`; without the maintenance a commit leaves running behind it, which writes in `.git` while a test reads it. */
const git = (dir, ...args) => execFileSync('git', ['-c', 'user.name=x', '-c', 'user.email=x@example.org', '-c', 'commit.gpgsign=false', '-c', 'maintenance.auto=false', ...args], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
/** `dir` made a repository whose origin is `origin`, every file in it committed. */
function commitAll(dir, origin) {
  git(dir, 'init', '-q');
  git(dir, 'remote', 'add', 'origin', origin);
  git(dir, 'add', '-A');
  git(dir, 'commit', '-q', '-m', 'seedfault');
}
const ORIGIN = 'https://github.com/Acme-Tools/seedfault.git';

// 1 -------------------------------------------------------------------------------------------------
test('1. in a site never built, without a token, the command writes the repository: the sheet, the poster and the manual under the names of `members`, every file but the README and the workflow byte for byte, the links of the README the organisation\'s; what serves to run the original is left out', async () => {
  for (const [members, sheet, poster, manual] of [
    [{ assets: 'hardware', sheet: 'product.yml', manual: 'manual' }, 'hardware/product.yml', 'hardware/seedfault.png', 'hardware/manual/'],
    [{ assets: 'Assets', sheet: 'card.yml', manual: 'docs' }, 'Assets/card.yml', 'Assets/seedfault.png', 'Assets/docs/'],
  ]) {
    const root = newSite((c) => (c.members = members));
    const out = join(root, 'out', 'seedfault');
    const run = writeRun(root, out);
    assert.equal(run.status, 0, run.stderr);
    assert.match(run.stdout, /^seedfault: the repository of Acme-Tools, from the release v1\.0\.0, written to /);
    assert.ok(!existsSync(join(root, SNAPSHOT_DIR)), 'nothing was built');

    /** Each file written but the README and the workflow → the file of the release it is. */
    const origin = new Map([
      [sheet, '9_Assets/sheet.yml'],
      [poster, '9_Assets/seedfault.png'],
      ...Object.keys(SEEDFAULT).filter((f) => f.startsWith('9_Assets/manual/')).map((f) => [manual + f.slice('9_Assets/manual/'.length), f]),
      ['BENCHMARKS.md', 'BENCHMARKS.md'],
      ['LICENSE', 'LICENSE'],
    ]);
    // Neither an entry of the root in a dot, nor CLAUDE.md, nor scripts/: the workflow is the one file of .github/.
    assert.deepEqual(listing(out), [...origin.keys(), README, SIGNAL_WORKFLOW].sort());
    for (const [file, from] of origin) assert.ok(readFileSync(join(out, file)).equals(Buffer.from(SEEDFAULT[from])), `${file}: the bytes of ${from}`);
    assert.match(readFileSync(join(out, SIGNAL_WORKFLOW), 'utf8'), /Acme-Tools\/acme-tools\.github\.io/, 'the signal is the organisation\'s');

    const readme = readFileSync(join(out, README), 'utf8');
    const [header, links, footer, ...none] = readme.split(README_TEXT[0]).flatMap((part) => part.split(README_TEXT[1]));
    assert.deepEqual(none, [], 'the rest of the README is its text, as it is');
    assert.ok(header.startsWith('<!-- readme-kit:header:begin') && header.endsWith('<!-- readme-kit:header:end -->') && header.includes(`<img src="${poster}"`), header);
    assert.ok(footer.startsWith('<!-- readme-kit:footer:begin') && footer.endsWith('<!-- readme-kit:footer:end -->\n'), footer);
    assert.equal(links, '<p><a href="https://acme-tools.github.io/seedfault/">Website</a> · <a href="https://github.com/Acme-Tools/seedfault/releases">Releases</a> · <a href="https://github.com/Acme-Tools">GitHub organisation</a></p>');
    rmSync(root, { recursive: true, force: true });
  }
});

// 2 -------------------------------------------------------------------------------------------------
test('2. written in the simulator and built, the kit finds no gap in its header, its footer or its signal workflow — the engine\'s templates or the organisation\'s own —; without a known site repository no workflow is written, and the command says it as the kit does', async () => {
  for (const [what, edit, own] of [
    ['the engine\'s templates', () => {}, false],
    ['the organisation\'s templates', (c) => (c.files.readmeKitTemplates = 'kit'), true],
    ['no site repository', (c) => (c.site = 'https://acme.example.org'), false],
  ]) {
    const root = newSite(edit);
    if (own) ownTemplates(root);
    const config = readConfig(root);
    const repo = join(config.files.simulator, 'repos', 'seedfault');
    const run = await write(root, repo);
    assert.equal(run.status, 0, `${what}: ${run.stderr}`);

    const { snapshot } = await readAndSnapshot({ root, env: SIMULATOR });
    assert.deepEqual(snapshot.products.map((p) => p.slug), ['seedfault'], what);
    const kit = await kitOf(root);
    assert.equal(kit.status, 0, `${what}: ${kit.stderr}`);
    const kitFile = (file) => ({ file, text: readFileSync(join(root, KIT_DIR, file), 'utf8') });

    const known = config.siteRepo !== null;
    assert.equal(existsSync(join(repo, SIGNAL_WORKFLOW)), known, `${what}: the workflow`);
    assert.equal(existsSync(join(root, KIT_DIR, KIT_SIGNAL)), known, `${what}: the kit's`);
    const said = (text) => text.split('\n').find((l) => l.includes('no signal workflow written'))?.replace(/^[^:]+: /, '');
    assert.equal(said(run.stdout), said(kit.stdout), what);
    assert.equal(said(run.stdout) === undefined, known, what);

    const { members } = await readMemberFiles(simulatorBackend(config.files.simulator, { org: config.org }), snapshot.products, checkLine(checkSource(config.orgReadmeRepo)));
    const reference = { header: (slug) => kitFile(kitHeader(slug)), footer: kitFile(KIT_FOOTER), workflow: known ? kitFile(KIT_SIGNAL) : null };
    assert.deepEqual(memberKitProblems(members, reference), [], what);
    if (own) for (const text of ['<!-- own header -->\nBuilt to last: Acme-Tools/seedfault hardware/seedfault.png hardware/seedfault.png\n', '<!-- own footer -->\nAcme-Tools, Built to last\n']) assert.ok(members[0].files[README].includes(text), text);
    rmSync(root, { recursive: true, force: true });
  }
});

// 3 -------------------------------------------------------------------------------------------------
test('3. the check of a member, on the repository written, with the organisation\'s configuration: no error, warnings only', async () => {
  const root = newSite();
  const out = join(root, 'seedfault');
  assert.equal((await write(root, out)).status, 0);
  const run = outcome(spawnSync(process.execPath, [join(ENGINE, 'member-check', 'check.mjs'), '--config', join(root, CONFIG_FILE), '--root', out, '--kit', join(root, KIT_DIR)], { encoding: 'utf8' }));
  assert.equal(run.status, 0, run.stdout + run.stderr);
  assert.match(run.stdout, /^0 errors, [1-9]\d* warnings: the check passes$/m);
  rmSync(root, { recursive: true, force: true });
});

// 4 -------------------------------------------------------------------------------------------------
test('4. the latest release is the one written, with no change of the engine: a second release published between two calls is the second repository; a file it adds to its assets, its manual or its root is written, however long its path', async () => {
  const root = newSite();
  const long = `${'a-long-name-'.repeat(12)}.txt`;
  const added = {
    '9_Assets/icon.bin': Buffer.from([0, 255, 13, 10, 0]),
    '9_Assets/colours.yml': 'name: not the sheet\n',
    [`9_Assets/${long}`]: 'long\n',
    '9_Assets/manual/images/second.png': SEEDFAULT['9_Assets/seedfault.png'],
    'NOTICE.txt': 'new\n',
    'docs/plans/plan.md': 'a plan\n',
    'docs/empty.txt': '',
  };
  const { LICENSE, ...rest } = SEEDFAULT;
  const [first, second] = [join(root, 'first'), join(root, 'second')];
  assert.equal((await write(root, first)).status, 0);
  const run = await write(root, second, releaseOf('v1.1.0', { ...rest, ...added, 'BENCHMARKS.md': 'measured again\n' }));
  assert.equal(run.status, 0, run.stderr);
  assert.match(run.stdout, /from the release v1\.1\.0,/);

  const expected = { ...worktree(first), 'BENCHMARKS.md': Buffer.from('measured again\n').toString('base64') };
  delete expected.LICENSE;
  for (const [path, content] of Object.entries(added)) expected[path.replace('9_Assets/', 'hardware/')] = Buffer.from(content).toString('base64');
  assert.deepEqual(worktree(second), expected);
  rmSync(root, { recursive: true, force: true });
});

// 5 -------------------------------------------------------------------------------------------------
test('5. the clone of the organisation\'s seedfault, nothing pending, becomes what a new installation is: a file the release no longer has is gone, one the organisation added too, `.git` is not touched, nothing is committed; whatever the form of its address', async () => {
  const root = newSite();
  const { 'BENCHMARKS.md': gone, ...rest } = SEEDFAULT;
  const next = releaseOf('v1.1.0', { ...rest, 'NOTICE.txt': 'new\n' });
  const fresh = join(root, 'fresh');
  assert.equal((await write(root, fresh, next)).status, 0);

  for (const origin of [ORIGIN, 'https://github.com/acme-tools/Seedfault', 'git@github.com:Acme-Tools/seedfault.git', 'ssh://git@ssh.github.com:443/Acme-Tools/seedfault.git']) {
    const clone = join(root, 'clone');
    assert.equal((await write(root, clone)).status, 0);
    put(join(clone, 'added', 'by-the-organisation.txt'), 'x\n');
    commitAll(clone, origin);
    // Written again, the same: git would note it in its index at its next `status`.
    utimesSync(join(clone, 'LICENSE'), 1e9, 1e9);
    const before = contents(join(clone, '.git'));
    const run = await write(root, clone, next);
    assert.equal(run.status, 0, `${origin}: ${run.stderr}`);
    assert.deepEqual(contents(join(clone, '.git')), before, '.git');
    assert.deepEqual(worktree(clone), worktree(fresh));
    assert.ok(!existsSync(join(clone, 'added')), 'no folder is left empty');
    assert.match(git(clone, 'status', '--porcelain'), /^ D BENCHMARKS\.md\n D added\/by-the-organisation\.txt\n\?\? NOTICE\.txt\n$/);
    rmSync(clone, { recursive: true, force: true });
  }

  // The clone of the repository just created, empty.
  const empty = join(root, 'empty');
  mkdirSync(empty);
  git(empty, 'init', '-q');
  git(empty, 'remote', 'add', 'origin', ORIGIN);
  assert.equal((await write(root, empty, next)).status, 0);
  assert.deepEqual(worktree(empty), worktree(fresh));
  rmSync(root, { recursive: true, force: true });
});

// 6 -------------------------------------------------------------------------------------------------
test('6. any other destination that holds something is refused with a message, exit 1, untouched: a folder that is no repository, one in the clone of another, the clone of another repository, a clone with something not committed, a file; an empty folder is written', async () => {
  const root = newSite();
  /** A folder that holds seedfault as it is written, then `edit(dir)`. */
  const folder = async (name, edit) => {
    const dir = join(root, name);
    assert.equal((await write(root, dir)).status, 0);
    edit(dir);
    return dir;
  };
  const clone = (origin, edit = () => {}) => (dir) => (commitAll(dir, origin), edit(dir));
  const cases = [
    ['no repository', () => {}, /is not an empty folder, nor a clone — nothing is written/],
    ['a .git that is none', (dir) => put(join(dir, '.git', 'HEAD'), 'ref: refs/heads/main\n'), /is not an empty folder, nor a clone/],
    ['a clone without an origin', (dir) => (commitAll(dir, ORIGIN), git(dir, 'remote', 'remove', 'origin')), /is not an empty folder, nor a clone/],
    ['another repository', clone('https://github.com/Acme-Tools/gizmo.git'), /is the clone of another repository, https:\/\/github\.com\/Acme-Tools\/gizmo\.git — nothing is written/],
    ['another organisation', clone('https://github.com/Other-Org/seedfault.git'), /is the clone of another repository/],
    ['another host', clone('https://notgithub.com/Acme-Tools/seedfault.git'), /is the clone of another repository/],
    ['a longer name', clone('https://github.com/Acme-Tools/seedfault-2.git'), /is the clone of another repository/],
    ['an address with a token', clone('https://x:s3cret@github.com/Acme-Tools/gizmo.git'), /is the clone of another repository, https:\/\/github\.com\/Acme-Tools\/gizmo\.git/],
    ['a file changed', clone(ORIGIN, (dir) => writeFileSync(join(dir, 'LICENSE'), 'x')), /has changes that are not committed — nothing is written; [^\n]*:\n M LICENSE\n$/],
    ['a file staged', clone(ORIGIN, (dir) => (writeFileSync(join(dir, 'LICENSE'), 'x'), git(dir, 'add', '-A'))), /not committed[^\n]*\nM {2}LICENSE\n$/],
    ['a file deleted', clone(ORIGIN, (dir) => rmSync(join(dir, 'LICENSE'))), /not committed[^\n]*\n D LICENSE\n$/],
    ['a file git does not follow', clone(ORIGIN, (dir) => writeFileSync(join(dir, 'notes.txt'), 'x')), /not committed[^\n]*\n\?\? notes\.txt\n$/],
    ['a file git ignores', (dir) => (put(join(dir, '.gitignore'), 'secret.txt\n'), commitAll(dir, ORIGIN), writeFileSync(join(dir, 'secret.txt'), 'x')), /not committed[^\n]*\n!! secret\.txt\n$/],
  ];
  for (const [what, edit, message] of cases) {
    const dir = await folder(what.replaceAll(' ', '-'), edit);
    const before = contents(dir);
    const run = await write(root, dir, releaseOf('v1.1.0', { ...SEEDFAULT, 'NOTICE.txt': 'new\n' }));
    assert.equal(run.status, 1, what);
    assert.match(run.stderr, message, what);
    assert.doesNotMatch(run.stderr, /s3cret/, what);
    assert.deepEqual(contents(dir), before, `${what}: untouched`);
  }

  // A folder in the clone: git answers for the repository above it.
  const within = join(root, 'nested', 'folder');
  put(join(within, 'kept.txt'), 'x\n');
  commitAll(join(root, 'nested'), ORIGIN);
  put(join(within, '.git', 'HEAD'), 'none\n');
  let run = writeRun(root, within);
  assert.equal(run.status, 1);
  assert.match(run.stderr, /folder is not an empty folder, nor a clone — nothing is written; give a folder that is absent or empty, or the clone of Acme-Tools\/seedfault\n$/);
  assert.deepEqual(await write(root, within), run, 'the command and its call: the same');
  assert.deepEqual(listing(within), ['.git/HEAD', 'kept.txt']);

  const file = join(root, 'a-file');
  writeFileSync(file, 'x');
  run = await write(root, file);
  assert.equal(run.status, 1);
  assert.equal(readFileSync(file, 'utf8'), 'x');

  const empty = join(root, 'empty');
  mkdirSync(empty);
  assert.equal((await write(root, empty)).status, 0);
  assert.ok(existsSync(join(empty, README)));
  rmSync(root, { recursive: true, force: true });
});

// 7 -------------------------------------------------------------------------------------------------
test('7. a release that cannot be taken is one line of error, exit 1, and nothing changes, in an absent folder, an empty one or a clone: GitHub unreachable, no release, its archive absent or cut short, a release without its sheet or a block of its README', async () => {
  const root = newSite();
  const [absent, empty, clone] = ['absent', 'empty', 'clone'].map((name) => join(root, name));
  mkdirSync(empty);
  assert.equal((await write(root, clone)).status, 0);
  commitAll(clone, ORIGIN);
  const before = contents(clone);

  const { '9_Assets/sheet.yml': sheet, ...sheetless } = SEEDFAULT;
  for (const [what, release, message] of [
    ['unreachable', null, /releases\/latest could not be downloaded \(ENOTFOUND\)/],
    ['no release', { tag: null }, /releases\/latest leads to no release/],
    ['no archive', { tag: 'v9.0.0' }, /v9\.0\.0\.tar\.gz could not be downloaded \(HTTP 404\)/],
    ['an archive cut short', { ...RELEASE, archive: RELEASE.archive.subarray(0, 500) }, /v1\.0\.0\.tar\.gz is not a whole archive/],
    ['no sheet', releaseOf('v9.0.0', sheetless), /the release has no sheet in 9_Assets\//],
    ['no footer', releaseOf('v9.0.0', { ...SEEDFAULT, [README]: SEEDFAULT[README].replace('footer:end', 'end') }), /has no footer block to replace/],
  ]) {
    for (const out of [absent, empty, clone]) {
      const run = await write(root, out, release);
      assert.equal(run.status, 1, what);
      assert.match(run.stderr, /^seedfault: [^\n]* — nothing is written\n$/, what);
      assert.match(run.stderr, message, what);
      assert.equal(run.stdout, '', what);
    }
    assert.ok(!existsSync(absent), what);
    assert.deepEqual(readdirSync(empty), [], what);
    assert.deepEqual(contents(clone), before, what);
  }
  const run = writeRun(root, absent, null);
  assert.deepEqual(run, await write(root, absent, null), 'the command and its call: the same');
  assert.equal(run.status, 1);
  rmSync(root, { recursive: true, force: true });
});

// 8 -------------------------------------------------------------------------------------------------
test('8. a command without a destination is an exit 2 and its usage; a template naming a value it does not have writes nothing', async () => {
  const root = newSite();
  let run = writeRun(root);
  assert.equal(run.status, 2);
  assert.match(run.stderr, /no folder to write given \(--out\)\nusage: /);

  const own = newSite((c) => (c.files.readmeKitTemplates = 'kit'));
  cpSync(join(ENGINE, 'readme-kit'), join(own, 'kit'), { recursive: true });
  writeFileSync(join(own, 'kit', 'product-footer.md'), '---\nx: 1\n---\n{{plateUrl}}\n');
  run = await write(own, join(own, 'out'));
  assert.equal(run.status, 1);
  assert.match(run.stderr, /kit\/product-footer\.md: plateUrl/);
  assert.deepEqual(readdirSync(own).sort(), ['kit', CONFIG_FILE].sort(), 'nothing is written');
  for (const dir of [root, own]) rmSync(dir, { recursive: true, force: true });
});
