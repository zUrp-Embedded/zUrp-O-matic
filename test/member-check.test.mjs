// The check of a member (zurp-o-matic/member-check/) against the build, on the products of both
// simulators — those of the two sites this repository carries, sites/zurp-astronomics/ and
// sites/zurp-embedded/, each with its own organisation's configuration: the engine of this
// repository (zurp-o-matic/, which each site carries a copy of), the one file it makes of the
// check, run by node in each repository of the simulator, gives the verdict of the build's reading
// of it. A product the build
// publishes passes; a product it skips is red, each of its problems word for word.
//
// The exceptions the brief of the check admits, both of the upstream (the check reads no release, a
// commit has none yet; it runs no interpretation of the organisation, its site's, which never skips a
// product), and the two the check's design admits: its red of the natures (the build only notes a
// fault of their declaration and a requirement not met, in the same words, and never skips the
// product for them) and an image whose data is corrupt in an intact envelope, which only sharp sees.
//
// Run with `npm test` (needs `npm ci`): the build's side reads with sharp.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdtempSync, readdirSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { CONFIG_FILE, readConfig } from '../zurp-o-matic/config.mjs';
import { readRepoProducts } from '../zurp-o-matic/catalog/read.mjs';
import { simulatorBackend } from '../zurp-o-matic/catalog/source.mjs';
import { bundleCheck } from '../zurp-o-matic/member-check/bundle.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITES = [join(ROOT, 'sites', 'zurp-astronomics'), join(ROOT, 'sites', 'zurp-embedded')];

/** The check, one file, outside the site: what a member's CI runs. */
const CHECK = (await bundleCheck(join(mkdtempSync(join(tmpdir(), 'member-check-')), 'check.mjs'))).outfile;

/** A finding of the natures (evaluateNatures, the check's own red and warnings). */
const isNature = (m) => /\): (field `kinds`: (unknown nature|nature .* listed twice|no nature declared)|field `custom`: (`kinds` holds|the label)|nature \S+: requires)/.test(m);
/** What the decoder says of an image left out: sharp and the check word it differently. */
const decoder = (m) => m.replace(/does not decode as an image \(.*\)/, 'does not decode as an image (…)');

test('1. on every product of both simulators, the check\'s verdict is the build\'s reading: published, it passes; skipped, it is red for each problem of the build, word for word; what the build publishes without a part of the manual, a warning', async () => {
  for (const site of SITES) {
    const config = readConfig(site);
    const sim = config.files.simulator;
    // The build's reading, the organisation's interpretation aside: it never leaves a product out.
    const reading = { ...config, files: { ...config.files, interpretation: null } };
    const { products, problems } = await readRepoProducts(simulatorBackend(sim, { org: config.org }), { config: reading });
    const repos = readdirSync(join(sim, 'repos'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
    assert.ok(repos.length >= 8, `${site}: ${repos.length} repositories`);
    for (const repo of repos) {
      const r = spawnSync(process.execPath, [CHECK, '--config', join(site, CONFIG_FILE), '--root', join(sim, 'repos', repo)], { encoding: 'utf8' });
      const lines = r.stdout.split('\n').filter(Boolean);
      const of = (severity) => lines.filter((l) => l.startsWith(`${severity}: `)).map((l) => l.slice(severity.length + 2));
      const where = `${config.org}, ${repo}`;
      assert.equal(r.stderr, '', `${where}: ${r.stderr}`);
      const skipped = problems.filter((p) => p.repo === repo && p.kind === 'product-skipped').map((p) => decoder(p.message));
      const leftOut = problems.filter((p) => p.repo === repo && p.kind === 'manual-left-out').map((p) => decoder(p.message));
      const published = products.some((p) => p.slug === repo.toLowerCase());
      assert.equal(published, skipped.length === 0, `${where}: a member, published or skipped`);
      assert.deepEqual(of('error').filter((m) => !isNature(m)).map(decoder), skipped, `${where}: the check's red is the build's skip`);
      assert.deepEqual(of('warning').filter((m) => !isNature(m)).map(decoder), leftOut, `${where}: the build's manual-left-out, a warning`);
      assert.equal(r.status, of('error').length ? 1 : 0, `${where}: exit code\n${lines.join('\n')}`);
      assert.match(lines[0], new RegExp(`^repository ${repo}: ${config.org} publishes at status \``), `${where}: its first line`);
    }
  }
});
