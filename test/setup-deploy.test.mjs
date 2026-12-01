// The reference deployment of the engine (zurp-o-matic/setup/deploy.yml), which an organisation
// copies to its site's .github/workflows/: it names nothing of an organisation (test 1); it does,
// for the engine, what the deployments of the sites this repository carries do — its triggers, its
// checks, Pages, and the job that pushes the kit, the snapshot and the report and commits only a
// difference, played here on a repository of the occasion (test 2); and the deployment of each site
// plays every step of the engine of the reference, in the same order (test 3).
//
// TEST 3 COMPARES STEPS, NOT TRIGGERS: each site chooses its own `on:`. A step is compared whole but
// its name; a job, its keys but its steps and its guard. What a site may hold that the reference does
// not is listed in SITES, and nothing else passes: the owner guard (`if:
// github.repository_owner == '<org>'` on each job), the site's own checks at their place (after the
// build, before the kit — the place the reference names), and each difference named with its reason.
// A difference listed that a site no longer shows is reported too: the list stays true. The
// deployments of the sites are not changed here; a gap is named in SITES and relayed to the site.
//
// Run with `npm test` (needs `npm ci`).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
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

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const REFERENCE_FILE = join(ROOT, 'zurp-o-matic', 'setup', 'deploy.yml');
const REFERENCE_TEXT = readFileSync(REFERENCE_FILE, 'utf8');
const REFERENCE = yaml.load(REFERENCE_TEXT);
const siteFile = (site, path) => join(ROOT, 'sites', site, path);
const workflowOf = (site) => yaml.load(readFileSync(siteFile(site, '.github/workflows/deploy.yml'), 'utf8'));

/** The owner guard a site may give each of its jobs: the organisation as a literal. */
const GUARD = /^github\.repository_owner == '[A-Za-z0-9][A-Za-z0-9-]*'$/;
/** The names of the steps of the reference this test leans on. */
const BUILD_STEP = 'Build site (catalog read on GitHub)';
const KIT_STEP = 'README kit (from the catalog of this build)';
/** The line of the reference that names the place of the site's own checks. */
const OWN_CHECKS_MARK = "# ── THE SITE'S OWN CHECKS ──";
const OWN_CHECKS_END = "# ── END OF THE SITE'S OWN CHECKS ──";

/**
 * What each site's deployment holds that the reference does not — and nothing else passes.
 *   guard        its jobs carry the owner guard (GUARD);
 *   ownSteps     the site's own checks: the step as written, in the job, after the step of the reference named;
 *   differences  a text of a field of one of its steps, in place of the reference's, with its reason.
 */
const SITES = {
  'zurp-astronomics': {
    guard: true,
    ownSteps: [{ job: 'build', after: BUILD_STEP, step: { name: 'Check dist', run: 'node scripts/check-dist.mjs' } }],
    differences: [
      {
        job: 'build',
        field: 'run',
        from: 'npm run readme-kit',
        to: 'node zurp-o-matic/readme-kit.mjs',
        why: 'the same command, through the script `readme-kit` of the site\'s package.json (checked by test 3)',
      },
      {
        job: 'org-readme',
        field: 'run',
        from: 'docs: README de l\'org, kit README, snapshot et rapport du catalogue, depuis le déploiement ${SOURCE}',
        to: 'docs: organisation README, README kit, catalog snapshot and report, from the deployment ${SOURCE}',
        why: 'the message of the commit, in the language of the site; the reference is in English',
      },
    ],
  },
  'zurp-embedded': {
    guard: false,
    ownSteps: [{ job: 'build', after: BUILD_STEP, step: { name: 'Check dist', run: 'node scripts/check-dist.mjs' } }],
    differences: [
      {
        job: 'org-readme',
        field: 'run',
        from: 'docs: README de l\'org, kit README, snapshot et rapport du catalogue, depuis le déploiement ${SOURCE}',
        to: 'docs: organisation README, README kit, catalog snapshot and report, from the deployment ${SOURCE}',
        why: 'the message of the commit, in the language of the site; the reference is in English',
      },
    ],
  },
};

const without = (object, keys) => Object.fromEntries(Object.entries(object ?? {}).filter(([k]) => !keys.includes(k)));
const same = (a, b) => {
  try {
    assert.deepStrictEqual(a, b);
    return true;
  } catch {
    return false;
  }
};
/** A step as compared: whole, but its name. */
const signature = (step) => without(step, ['name']);

/**
 * What the deployment `site` (a workflow, parsed) holds that is not the reference's, or lacks of it,
 * one line per gap; empty when it plays every step of the reference in the same order, with only the
 * deviations `admitted` (an entry of SITES). The triggers are not compared.
 */
function alignment(reference, site, admitted) {
  const gaps = [];
  const used = new Set();
  for (const key of ['permissions', 'concurrency']) {
    if (!same(site[key], reference[key])) gaps.push(`workflow: \`${key}\` is not the reference's`);
  }
  for (const name of Object.keys(site.jobs ?? {})) if (!(name in reference.jobs)) gaps.push(`job ${name}: not a job of the reference`);
  for (const [name, refJob] of Object.entries(reference.jobs)) {
    const job = site.jobs?.[name];
    if (!job) {
      gaps.push(`job ${name}: missing`);
      continue;
    }
    if (!same(without(job, ['steps', 'if']), without(refJob, ['steps', 'if']))) gaps.push(`job ${name}: its keys are not the reference's (${Object.keys(without(job, ['steps', 'if'])).join(', ')})`);
    if ('if' in job && !(admitted.guard && GUARD.test(String(job.if)))) gaps.push(`job ${name}: \`if: ${job.if}\` is not an admitted owner guard`);
    const steps = refJob.steps;
    let next = 0;
    for (const raw of job.steps ?? []) {
      let step = raw;
      admitted.differences.forEach((d, i) => {
        if (d.job === name && typeof step[d.field] === 'string' && step[d.field].includes(d.from)) {
          step = { ...step, [d.field]: step[d.field].split(d.from).join(d.to) };
          used.add(`difference ${i}`);
        }
      });
      if (next < steps.length && same(signature(step), signature(steps[next]))) {
        next++;
        continue;
      }
      const own = admitted.ownSteps.findIndex((o) => o.job === name && same(raw, o.step));
      if (own >= 0) {
        const after = next > 0 ? steps[next - 1].name : null;
        if (after !== admitted.ownSteps[own].after) gaps.push(`job ${name}: the site's own step « ${raw.name} » is after « ${after} », not at its place (after « ${admitted.ownSteps[own].after} »)`);
        used.add(`own ${own}`);
        continue;
      }
      gaps.push(`job ${name}: step « ${raw.name} » is not the next step of the reference (« ${steps[next]?.name ?? 'none'} ») nor an own step of the site admitted`);
    }
    for (const missing of steps.slice(next)) gaps.push(`job ${name}: step of the engine « ${missing.name} » missing, or out of order`);
  }
  admitted.differences.forEach((d, i) => {
    if (!used.has(`difference ${i}`)) gaps.push(`the difference admitted « ${d.from} » (${d.job}) is not in the site any more: remove it from the list`);
  });
  admitted.ownSteps.forEach((o, i) => {
    if (!used.has(`own ${i}`)) gaps.push(`the own step admitted « ${o.step.name} » (${o.job}) is not in the site any more: remove it from the list`);
  });
  return gaps;
}

/** The step of `job` of `workflow` named `name`. */
const stepOf = (workflow, job, name) => workflow.jobs[job].steps.find((s) => s.name === name);
/** The index of the step of `job` whose `run` holds `text`. */
const runIndex = (workflow, job, text) => workflow.jobs[job].steps.findIndex((s) => typeof s.run === 'string' && s.run.includes(text));

/** The configurations whose values the reference must not name: both sites', and the engine's data set's. */
function configurations() {
  return [siteFile('zurp-astronomics', CONFIG_FILE), siteFile('zurp-embedded', CONFIG_FILE), join(ROOT, 'zurp-o-matic', 'test', 'data', CONFIG_FILE)].map((f) => yaml.load(readFileSync(f, 'utf8')));
}
/** The products of both simulators. */
const products = () => [...new Set(['zurp-astronomics', 'zurp-embedded'].flatMap((s) => readdirSync(siteFile(s, 'catalog-simulator/repos'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name.toLowerCase())))];

/**
 * What the reference `text` (and its parse `workflow`) names of an organisation, one line each: an
 * organisation, a site, a repository of a configuration, a product, a GitHub Pages host; a job's
 * `if:`; an expression `${{ }}` reading anything but what GitHub gives (github, secrets, steps, needs).
 */
function organisationValues(text, workflow) {
  const found = [];
  for (const c of configurations()) {
    if (text.toLowerCase().includes(String(c.org).toLowerCase())) found.push(`the organisation ${c.org}`);
    const host = String(c.site).replace(/^https?:\/\//, '').replace(/\/+$/, '');
    if (text.toLowerCase().includes(host.toLowerCase())) found.push(`the site ${host}`);
    if (text.includes(`${c.org}/${c.orgReadmeRepo}`)) found.push(`the repository ${c.org}/${c.orgReadmeRepo}`);
  }
  for (const p of products()) if (new RegExp(`\\b${p}\\b`, 'i').test(text)) found.push(`the product ${p}`);
  if (/github\.io/i.test(text)) found.push('a GitHub Pages host');
  for (const [name, job] of Object.entries(workflow.jobs)) if ('if' in job) found.push(`job ${name}: if: ${job.if}`);
  for (const [, expr] of text.matchAll(/\$\{\{\s*([^}]*?)\s*\}\}/g)) {
    if (!/^(github|secrets|steps|needs)\.[A-Za-z0-9_.-]+$/.test(expr)) found.push(`the expression \${{ ${expr} }}`);
  }
  return found;
}

// 1 -------------------------------------------------------------------------------------------------
test('1. the reference names nothing of an organisation: no organisation, site, repository, product, nor guard of an owner — what is the organisation\'s is read in its configuration, or given by GitHub; a reference given one is caught', () => {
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
});

// 2 -------------------------------------------------------------------------------------------------
test('2. the reference does what the sites\' deployments do: its triggers, the engine\'s checks in their order around the build on GitHub, the named place of the site\'s own checks, Pages, and the job that pushes the kit (the check of a member included), the snapshot and the report, and commits only a difference', () => {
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
  assert.deepEqual(uploads.map((s) => s.uses), ['actions/upload-pages-artifact@v3', 'actions/upload-artifact@v4', 'actions/upload-artifact@v4'], 'the uploads, after the gate');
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
  assert.deepEqual(REFERENCE.jobs.deploy.steps.map((s) => s.uses), ['actions/deploy-pages@v4']);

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
test('3. the deployment of each site plays every step of the engine of the reference, in the same order — its triggers its own; only the deviations listed (owner guard, own checks at their place, differences named) pass, each still seen; a step of the engine removed, moved or changed in either is caught', () => {
  assert.deepEqual(readdirSync(join(ROOT, 'sites')).sort(), Object.keys(SITES).sort(), 'every site carried is compared');
  for (const [site, admitted] of Object.entries(SITES)) {
    assert.deepEqual(alignment(REFERENCE, workflowOf(site), admitted), [], `${site}: its deployment is out of step with zurp-o-matic/setup/deploy.yml`);
  }
  // The script the kit runs through at zurp-astronomics is the reference's command.
  const scripts = JSON.parse(readFileSync(siteFile('zurp-astronomics', 'package.json'), 'utf8')).scripts;
  assert.equal(scripts['readme-kit'], 'node zurp-o-matic/readme-kit.mjs');

  // Each step of the engine removed from either site, one at a time: caught, and named.
  for (const [site, admitted] of Object.entries(SITES)) {
    for (const [name, job] of Object.entries(REFERENCE.jobs)) {
      for (const step of job.steps) {
        const copy = structuredClone(workflowOf(site));
        const i = copy.jobs[name].steps.findIndex((s) => s.name === step.name);
        assert.ok(i >= 0, `${site}: step « ${step.name} » found`);
        copy.jobs[name].steps.splice(i, 1);
        const gaps = alignment(REFERENCE, copy, admitted);
        assert.ok(gaps.some((g) => g.includes(`« ${step.name} » missing`)), `${site}: « ${step.name} » removed, not caught:\n${gaps.join('\n')}`);
      }
    }
  }
  // Moved, changed, added, guarded otherwise, a job changed: each caught.
  const site = 'zurp-embedded';
  const admitted = SITES[site];
  const mutants = {
    'two steps of the engine swapped': (w) => {
      const s = w.jobs.build.steps;
      const a = s.findIndex((x) => x.name === 'README kit URLs (each a file of dist/)');
      [s[a], s[a + 1]] = [s[a + 1], s[a]];
    },
    'a step of the engine changed': (w) => {
      w.jobs.build.steps.find((x) => x.name === 'Engine integrity (zurp-o-matic/ as installed)').run = 'true';
    },
    'a step not admitted': (w) => {
      w.jobs.build.steps.splice(3, 0, { name: 'Something else', run: 'echo hi' });
    },
    'the own check out of its place': (w) => {
      const s = w.jobs.build.steps;
      const [own] = s.splice(s.findIndex((x) => x.name === 'Check dist'), 1);
      s.splice(s.findIndex((x) => x.name === 'Publication gate (a catalog read on GitHub only)') + 1, 0, own);
    },
    'a guard where none is admitted': (w) => {
      w.jobs.deploy.if = "github.repository_owner == 'Acme-Tools'";
    },
    'a job without its concurrency': (w) => {
      delete w.jobs['org-readme'].concurrency;
    },
    'a job of the engine missing': (w) => {
      delete w.jobs['org-readme'];
    },
  };
  for (const [what, mutate] of Object.entries(mutants)) {
    const copy = structuredClone(workflowOf(site));
    mutate(copy);
    assert.notDeepEqual(alignment(REFERENCE, copy, admitted), [], `${what}: not caught`);
  }
  // A guard other than the owner's, where the guard is admitted.
  const guarded = structuredClone(workflowOf('zurp-astronomics'));
  guarded.jobs.build.if = 'always()';
  assert.ok(alignment(REFERENCE, guarded, SITES['zurp-astronomics']).some((g) => g.includes('not an admitted owner guard')));
  // A difference listed that the site does not show: reported.
  const stale = { ...admitted, differences: [...admitted.differences, { job: 'build', field: 'run', from: 'npm run something', to: 'npm ci', why: 'none' }] };
  assert.ok(alignment(REFERENCE, workflowOf(site), stale).some((g) => g.includes('not in the site any more')));
  // The triggers are not compared.
  const triggers = structuredClone(workflowOf(site));
  triggers.on = { workflow_dispatch: null };
  assert.deepEqual(alignment(REFERENCE, triggers, admitted), []);
});
