// The reference deployment of the engine (zurp-o-matic/setup/deploy.yml), which an organisation
// copies to its site's .github/workflows/: it names nothing of an organisation — no organisation,
// site, repository or product, no Astronomics, no Embedded as a name, no organisation of the two
// sites that run on the engine (test 1); and it does, for the engine, what a site's deployment needs
// — its triggers, its checks, Pages, and the job that pushes the kit, the snapshot and the report and
// commits only a difference, played here on a repository of the occasion (test 2); and its actions
// are each at its first version on Node 24, the upload to Pages keeping the hidden files of dist/
// (test 3). Each site's own deployment lives in the site's repository, and is proven there.
//
// Run with `npm test` (needs `npm ci`).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import yaml from 'js-yaml';

import { CONFIG_FILE } from '../zurp-o-matic/config.mjs';
import { KIT_DIR } from '../zurp-o-matic/kit-urls.mjs';
import { SNAPSHOT_FILE } from '../zurp-o-matic/catalog/loader.mjs';
import { REPORT_FILE } from '../zurp-o-matic/catalog/report.mjs';
import { PUBLISHED_REPORT, PUBLISHED_SNAPSHOT } from '../zurp-o-matic/catalog/compare.mjs';
import { SOURCE_VAR, TOKEN_VAR } from '../zurp-o-matic/catalog/source.mjs';
import { CHECK_CONFIG, CHECK_DIR, CHECK_SCRIPT, SIGNAL_EVENT } from '../zurp-o-matic/catalog/member-kit.mjs';
import { SIMULATOR_PRODUCTS, SITE_ORGS } from './data/names.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REFERENCE_FILE = join(ROOT, 'zurp-o-matic', 'setup', 'deploy.yml');
const REFERENCE_TEXT = readFileSync(REFERENCE_FILE, 'utf8');
const REFERENCE = yaml.load(REFERENCE_TEXT);
/** The names of the steps of the reference this test leans on. */
const BUILD_STEP = 'Build site (catalog read on GitHub)';
const KIT_STEP = 'README kit (from the catalog of this build)';
/** The line of the reference that names the place of the site's own checks. */
const OWN_CHECKS_MARK = "# ── THE SITE'S OWN CHECKS ──";
const OWN_CHECKS_END = "# ── END OF THE SITE'S OWN CHECKS ──";

/** The step of `job` of `workflow` named `name`. */
const stepOf = (workflow, job, name) => workflow.jobs[job].steps.find((s) => s.name === name);
/** The index of the step of `job` whose `run` holds `text`. */
const runIndex = (workflow, job, text) => workflow.jobs[job].steps.findIndex((s) => typeof s.run === 'string' && s.run.includes(text));

/**
 * The configurations whose values the reference must not name: zUrp Embedded's, kept frozen
 * (test/data/zurp-embedded/), and the engine's data set's.
 */
function configurations() {
  return [join(ROOT, 'test', 'data', 'zurp-embedded', CONFIG_FILE), join(ROOT, 'zurp-o-matic', 'test', 'data', CONFIG_FILE)].map((f) => yaml.load(readFileSync(f, 'utf8')));
}

/**
 * What the reference `text` (and its parse `workflow`) names of an organisation, one line each: an
 * organisation, a site, a repository of a configuration, a product, a GitHub Pages host; Astronomics,
 * Embedded as a name, an organisation of the two sites; a job's `if:`; an expression `${{ }}`
 * reading anything but what GitHub gives (github, secrets, steps, needs).
 */
function organisationValues(text, workflow) {
  const found = [];
  if (/astronomics/i.test(text)) found.push('Astronomics');
  if (/\bEmbedded\b/.test(text)) found.push('Embedded');
  for (const org of SITE_ORGS) if (text.toLowerCase().includes(org.toLowerCase())) found.push(`the organisation ${org}`);
  for (const c of configurations()) {
    if (text.toLowerCase().includes(String(c.org).toLowerCase())) found.push(`the organisation ${c.org}`);
    const host = String(c.site).replace(/^https?:\/\//, '').replace(/\/+$/, '');
    if (text.toLowerCase().includes(host.toLowerCase())) found.push(`the site ${host}`);
    if (text.includes(`${c.org}/${c.orgReadmeRepo}`)) found.push(`the repository ${c.org}/${c.orgReadmeRepo}`);
  }
  for (const p of SIMULATOR_PRODUCTS) if (new RegExp(`\\b${p}\\b`, 'i').test(text)) found.push(`the product ${p}`);
  if (/github\.io/i.test(text)) found.push('a GitHub Pages host');
  for (const [name, job] of Object.entries(workflow.jobs)) if ('if' in job) found.push(`job ${name}: if: ${job.if}`);
  for (const [, expr] of text.matchAll(/\$\{\{\s*([^}]*?)\s*\}\}/g)) {
    if (!/^(github|secrets|steps|needs)\.[A-Za-z0-9_.-]+$/.test(expr)) found.push(`the expression \${{ ${expr} }}`);
  }
  return found;
}

/**
 * The actions of the reference, job by job and step by step: each at its first version on Node 24
 * (read in the action.yml of each). A version older or newer is a change of the reference, made here.
 */
const ACTIONS = {
  build: ['actions/checkout@v5', 'actions/setup-node@v5', 'actions/upload-pages-artifact@v5', 'actions/upload-artifact@v6', 'actions/upload-artifact@v6'],
  deploy: ['actions/deploy-pages@v5'],
  'org-readme': ['actions/download-artifact@v7', 'actions/download-artifact@v7', 'actions/checkout@v5'],
};
/** The step of the reference that uploads the site to Pages. */
const PAGES_STEP = 'Upload artifact';

/**
 * What differs, in the reference `text` (and its parse `workflow`), from its actions: a `uses:` not
 * the one expected, in a job or in the text; the upload to Pages without `include-hidden-files: true`,
 * which in upload-pages-artifact@v5 would leave out every hidden file of dist/.
 */
function actionDifferences(text, workflow) {
  const found = [];
  for (const [name, job] of Object.entries(workflow.jobs)) {
    const uses = job.steps.filter((s) => 'uses' in s).map((s) => s.uses);
    if (JSON.stringify(uses) !== JSON.stringify(ACTIONS[name] ?? [])) found.push(`job ${name}: ${uses.join(', ')}`);
  }
  const written = [...text.matchAll(/^\s*(?:-\s+)?uses:\s*(\S+)\s*$/gm)].map((m) => m[1]);
  if (JSON.stringify(written) !== JSON.stringify(Object.values(ACTIONS).flat())) found.push(`the uses: written: ${written.join(', ')}`);
  const pages = stepOf(workflow, 'build', PAGES_STEP);
  if (pages?.uses !== 'actions/upload-pages-artifact@v5') found.push(`the step ${PAGES_STEP}: ${pages?.uses}`);
  if (pages?.with?.['include-hidden-files'] !== true) found.push(`the step ${PAGES_STEP}: include-hidden-files: ${pages?.with?.['include-hidden-files']}`);
  return found;
}

// 1 -------------------------------------------------------------------------------------------------
test('1. the reference names nothing of an organisation: no organisation, site, repository, product, Astronomics, Embedded as a name, organisation of a site, nor guard of an owner — what is the organisation\'s is read in its configuration, or given by GitHub; a reference given one is caught', () => {
  assert.deepEqual(organisationValues(REFERENCE_TEXT, REFERENCE), []);
  // The repository of the organisation README is the configuration's, through the engine's command.
  const config = stepOf(REFERENCE, 'build', 'Organisation configuration (zurp-o-matic.yml)');
  assert.match(config.run, /node zurp-o-matic\/config\.mjs org-readme-repo/);
  assert.equal(REFERENCE.jobs.build.outputs['org-readme-repo'], `\${{ steps.${config.id}.outputs.org-readme-repo }}`);
  assert.equal(stepOf(REFERENCE, 'org-readme', 'Organisation repository').with.repository, '${{ needs.build.outputs.org-readme-repo }}');

  // A reference of the occasion, given what an organisation writes in its own: each caught.
  for (const [what, text] of [
    ['an owner guard', REFERENCE_TEXT.replace('  build:\n    runs-on', "  build:\n    if: github.repository_owner == 'Acme-Tools'\n    runs-on")],
    ['a repository written', REFERENCE_TEXT.replace('${{ needs.build.outputs.org-readme-repo }}', 'Acme-Tools/.github')],
    ['a site', `${REFERENCE_TEXT}# see https://acme-tools.github.io\n`],
    ['a product', `${REFERENCE_TEXT}# kraken\n`],
    ['a variable of the repository', REFERENCE_TEXT.replace('${{ secrets.README_SYNC_TOKEN }}', '${{ vars.ORG_REPO }}')],
  ]) assert.notDeepEqual(organisationValues(text, yaml.load(text)), [], `${what}: not caught`);

  // Astronomics, Embedded as a name, and the organisation of either site: each caught, and named.
  for (const [added, expected] of [
    ['# built for Astronomics', 'Astronomics'],
    ['# the Embedded way', 'Embedded'],
    ...SITE_ORGS.map((org) => [`# see https://github.com/${org}`, `the organisation ${org}`]),
  ]) {
    const text = `${REFERENCE_TEXT}${added}\n`;
    assert.ok(organisationValues(text, yaml.load(text)).includes(expected), `« ${added} »: ${organisationValues(text, yaml.load(text)).join('; ')}`);
  }
});

// 2 -------------------------------------------------------------------------------------------------
test('2. the reference does what a site\'s deployment needs: its triggers, the engine\'s checks in their order around the build on GitHub, the named place of the site\'s own checks, Pages, and the job that pushes the kit (the check of a member included), the snapshot and the report, and commits only a difference', () => {
  // The triggers: a push to main, the members' signal, by hand, once a day.
  assert.deepEqual(REFERENCE.on.push.branches, ['main']);
  assert.deepEqual(REFERENCE.on.repository_dispatch.types, [SIGNAL_EVENT]);
  assert.ok('workflow_dispatch' in REFERENCE.on, 'run by hand');
  assert.ok(REFERENCE.on.schedule?.length === 1 && /^\S+ \S+ \* \* \*$/.test(REFERENCE.on.schedule[0].cron), `a rebuild once a day: ${JSON.stringify(REFERENCE.on.schedule)}`);

  // The build job: the engine's integrity first, the build on GitHub, the kit, its URLs, the gate, then the uploads.
  const order = ['node zurp-o-matic/integrity.mjs', 'npm ci', 'node zurp-o-matic/config.mjs org-readme-repo', 'npm run build', 'node zurp-o-matic/readme-kit.mjs', 'node zurp-o-matic/kit-urls.mjs', 'node zurp-o-matic/publish-gate.mjs'];
  const at = order.map((run) => runIndex(REFERENCE, 'build', run));
  assert.ok(at.every((i) => i >= 0), `each check of the engine: ${order.filter((_, i) => at[i] < 0).join(', ')}`);
  assert.deepEqual([...at].sort((a, b) => a - b), at, 'in their order');
  const build = REFERENCE.jobs.build.steps[at[3]];
  assert.deepEqual(build.env, { [SOURCE_VAR]: 'github', [TOKEN_VAR]: '${{ secrets.GITHUB_TOKEN }}' }, 'the catalog read on GitHub');
  const uploads = REFERENCE.jobs.build.steps.slice(at[6] + 1);
  assert.deepEqual(uploads.map((s) => s.uses), ['actions/upload-pages-artifact@v5', 'actions/upload-artifact@v6', 'actions/upload-artifact@v6'], 'the uploads, after the gate');
  assert.equal(uploads[1].with.path.replace(/\/$/, ''), KIT_DIR, 'the README kit');
  assert.deepEqual(uploads[2].with.path.trim().split('\n'), [SNAPSHOT_FILE, REPORT_FILE], 'the snapshot and the report');

  // The place of the site's own checks: named, between the build and the kit.
  const lines = REFERENCE_TEXT.split('\n');
  const line = (text) => lines.findIndex((l) => l.includes(text));
  const [buildLine, markLine, endLine, kitLine] = [`- name: ${BUILD_STEP}`, OWN_CHECKS_MARK, OWN_CHECKS_END, `- name: ${KIT_STEP}`].map(line);
  assert.ok(buildLine >= 0 && buildLine < markLine && markLine < endLine && endLine < kitLine, `the place of the site's own checks, between the build and the kit (lines ${buildLine}, ${markLine}, ${endLine}, ${kitLine})`);

  // Pages.
  assert.deepEqual(REFERENCE.permissions, { contents: 'read', pages: 'write', 'id-token': 'write' });
  assert.equal(REFERENCE.jobs.deploy.needs, 'build');
  assert.equal(REFERENCE.jobs.deploy.environment.name, 'github-pages');
  assert.deepEqual(REFERENCE.jobs.deploy.steps.map((s) => s.uses), ['actions/deploy-pages@v5']);

  // The job that publishes, after the deployment, with the token of the organisation README.
  const org = REFERENCE.jobs['org-readme'];
  assert.deepEqual(org.needs, ['build', 'deploy']);
  assert.equal(stepOf(REFERENCE, 'org-readme', 'Organisation repository').with.token, '${{ secrets.README_SYNC_TOKEN }}');

  // Its steps after the checkout, played on a repository of the occasion: a kit (the check of a
  // member in it), a snapshot and a report downloaded; the repository of the organisation README
  // cloned from a bare one, as the checkout leaves it.
  const box = mkdtempSync(join(tmpdir(), 'setup-org-readme-'));
  const git = (cwd, ...args) => execFileSync('git', args, { cwd, encoding: 'utf8', stdio: 'pipe' });
  const put = (path, text) => {
    mkdirSync(dirname(join(box, path)), { recursive: true });
    writeFileSync(join(box, path), text);
  };
  const play = () => {
    const out = [];
    const checkout = org.steps.findIndex((s) => s.name === 'Organisation repository');
    for (const step of org.steps.slice(checkout + 1)) {
      out.push(execFileSync('bash', ['-e', '-c', step.run], {
        cwd: step['working-directory'] ? join(box, step['working-directory']) : box,
        env: { ...process.env, SOURCE: 'Acme-Tools/site@0000000 (push)', GIT_CONFIG_NOSYSTEM: '1', HOME: box },
        encoding: 'utf8',
        stdio: 'pipe',
      }));
    }
    return out.join('');
  };
  const commits = () => Number(git(join(box, 'org'), 'rev-list', '--count', 'HEAD').trim());
  try {
    git(box, 'init', '-q', '--bare', '-b', 'main', 'remote.git');
    git(box, 'clone', '-q', 'remote.git', 'seed');
    put('seed/README.md', 'the repository of the organisation README\n');
    git(join(box, 'seed'), 'add', '-A');
    git(join(box, 'seed'), '-c', 'user.name=t', '-c', 'user.email=t@t', 'commit', '-q', '-m', 'first');
    git(join(box, 'seed'), 'push', '-q', 'origin', 'HEAD:main');
    git(box, 'clone', '-q', 'remote.git', 'org');

    put('kit/profile/README.md', '# The organisation\n');
    put('kit/readme-kit/README.md', '# The guide\n');
    put('kit/readme-kit/old.md', 'gone at the next deployment\n');
    put(`kit/${CHECK_DIR}/${CHECK_SCRIPT}`, 'console.log("check");\n');
    put(`kit/${CHECK_DIR}/${CHECK_CONFIG}`, 'org: Acme-Tools\n');
    put('catalog/remote.json', '{"contract":1}\n');
    put('catalog/report.md', 'comparison: none\n');

    play();
    assert.equal(commits(), 2, 'the first deployment: one commit');
    const pushed = (path) => readFileSync(join(box, 'org', path), 'utf8');
    git(join(box, 'org'), 'fetch', '-q');
    assert.equal(git(join(box, 'org'), 'rev-parse', 'HEAD'), git(join(box, 'org'), 'rev-parse', 'origin/main'), 'pushed');
    assert.equal(pushed('profile/README.md'), '# The organisation\n');
    assert.equal(pushed(`${CHECK_DIR}/${CHECK_SCRIPT}`), 'console.log("check");\n', 'the check of a member, published with the kit');
    assert.equal(pushed(`${CHECK_DIR}/${CHECK_CONFIG}`), 'org: Acme-Tools\n', 'the configuration it reads');
    assert.equal(pushed(PUBLISHED_SNAPSHOT), '{"contract":1}\n', 'the snapshot, where the next build reads it');
    assert.equal(pushed(PUBLISHED_REPORT), 'comparison: none\n', 'the report, beside it');

    assert.match(play(), /already up to date/, 'the same deployment again: nothing to commit');
    assert.equal(commits(), 2, 'no commit without a difference');

    rmSync(join(box, 'kit/readme-kit/old.md'));
    put('catalog/report.md', 'comparison: 1 product\n');
    play();
    assert.equal(commits(), 3, 'a difference: one commit');
    assert.equal(pushed(PUBLISHED_REPORT), 'comparison: 1 product\n');
    assert.ok(!existsSync(join(box, 'org/readme-kit/old.md')), 'a file the kit no longer writes is removed');
    assert.match(git(join(box, 'org'), 'log', '-1', '--format=%s').trim(), /from the deployment Acme-Tools\/site@0000000 \(push\)$/);
  } finally {
    rmSync(box, { recursive: true, force: true });
  }
});

// 3 -------------------------------------------------------------------------------------------------
test('3. the reference\'s actions are each at its first version on Node 24 — the nine uses:, job by job, and none other —, and its upload to Pages keeps the hidden files of dist/; an action back at its version on Node 20, or the upload without its hidden files, is caught', () => {
  assert.deepEqual(actionDifferences(REFERENCE_TEXT, REFERENCE), []);
  assert.equal(Object.values(ACTIONS).flat().length, 9, 'nine uses:');
  assert.equal(stepOf(REFERENCE, 'build', PAGES_STEP).with.path, './dist', 'the site, uploaded to Pages');

  // Each action back at its version on Node 20, one at a time: caught.
  const before = {
    'actions/checkout@v5': 'actions/checkout@v4',
    'actions/setup-node@v5': 'actions/setup-node@v4',
    'actions/upload-pages-artifact@v5': 'actions/upload-pages-artifact@v3',
    'actions/upload-artifact@v6': 'actions/upload-artifact@v4',
    'actions/deploy-pages@v5': 'actions/deploy-pages@v4',
    'actions/download-artifact@v7': 'actions/download-artifact@v4',
  };
  const lines = REFERENCE_TEXT.split('\n');
  let reverted = 0;
  lines.forEach((line, i) => {
    const action = line.match(/uses:\s*(\S+)/)?.[1];
    if (!action) return;
    assert.ok(action in before, `${action}: no version before it`);
    const text = lines.map((l, j) => (j === i ? l.replace(action, before[action]) : l)).join('\n');
    assert.notDeepEqual(actionDifferences(text, yaml.load(text)), [], `line ${i + 1}, ${before[action]}: not caught`);
    reverted += 1;
  });
  assert.equal(reverted, 9, 'each of the nine uses:, reverted');

  // The upload to Pages without its hidden files: the entry removed, or false.
  const entry = /\n {10}include-hidden-files: true\n(?=\n {6}- name: Upload README kit)/;
  assert.match(REFERENCE_TEXT, entry, 'the entry, on the step of Pages');
  for (const [what, text] of [
    ['the entry removed', REFERENCE_TEXT.replace(entry, '\n')],
    ['the entry false', REFERENCE_TEXT.replace(entry, '\n          include-hidden-files: false\n')],
  ]) assert.notDeepEqual(actionDifferences(text, yaml.load(text)), [], `${what}: not caught`);
});
