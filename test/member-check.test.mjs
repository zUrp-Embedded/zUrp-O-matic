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
// product), and the two the check's design admits: its findings of the natures (the build notes a
// fault of their declaration and a requirement not met, in the same words, and the check says each
// as a warning; neither leaves the product out nor fails) and an image whose data is corrupt in an
// intact envelope, which only sharp sees. What the build publishes without, or out of the
// vocabulary — a part of the manual, a field of the sheet ignored, left out or expected and missing,
// a section or a status out of the vocabulary, published as written —, the check says as a warning,
// word for word.
//
// The gaps of a member with the README kit: the check says the build's notices (member-kit), word
// for word, as warnings. The kit it compares with is one written here for the occasion (--kit),
// never the kit the organisation publishes on GitHub: the suite says the same with or without a
// network. And the line of CI each organisation gives its members is fixed here, byte for byte: the
// members hold it as written, the build looks for it so.
//
// The natures each organisation declares (`natures` of its zurp-o-matic.yml — the engine's require
// nothing): test 3, on the products of its simulator.
//
// Run with `npm test` (needs `npm ci`): the build's side reads with sharp.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { mkdirSync, mkdtempSync, readFileSync, readdirSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { CONFIG_FILE, readConfig } from '../zurp-o-matic/config.mjs';
import { readRepoProducts } from '../zurp-o-matic/catalog/read.mjs';
import { simulatorBackend } from '../zurp-o-matic/catalog/source.mjs';
import { SHEET_KINDS } from '../zurp-o-matic/catalog/problems.mjs';
import { bundleCheck } from '../zurp-o-matic/member-check/bundle.mjs';
import { KIT_VAR } from '../zurp-o-matic/member-check/check.mjs';
import { evaluateNatures, meetsRequirement, vocabularyNotices } from '../zurp-o-matic/catalog/natures.mjs';
import { CHECK_STEP, KIT_FOOTER, KIT_SIGNAL, checkLine, checkSource, kitHeader, memberKitProblems, readMemberFiles } from '../zurp-o-matic/catalog/member-kit.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const SITES = [join(ROOT, 'sites', 'zurp-astronomics'), join(ROOT, 'sites', 'zurp-embedded')];

/** The check, one file, outside the site: what a member's CI runs. */
const CHECK = (await bundleCheck(join(mkdtempSync(join(tmpdir(), 'member-check-')), 'check.mjs'))).outfile;

/** A finding of the natures (evaluateNatures, the check's own warnings). */
const isNature = (m) => /\): (field `kinds`: (unknown nature|nature .* listed twice|no nature declared)|field `custom`: (`kinds` holds|the label)|nature \S+: requires)/.test(m);
/** A gap with the README kit: a notice of the build, each naming the README kit, or the comparison not run. */
const isKitGap = (m) => / of the README kit\b|: kit comparison not run for /.test(m);
/** What the decoder says of an image left out: sharp and the check word it differently. */
const decoder = (m) => m.replace(/does not decode as an image \(.*\)/, 'does not decode as an image (…)');

test('1. on every product of both simulators, the check\'s verdict is the build\'s reading: published, it passes; skipped, it is red for each problem of the build, word for word; what the build publishes without a part of the manual or of its sheet, a warning', async () => {
  for (const site of SITES) {
    const config = readConfig(site);
    const sim = config.files.simulator;
    // The build's reading, the organisation's interpretation aside: it never leaves a product out.
    const reading = { ...config, files: { ...config.files, interpretation: null } };
    const { products, problems } = await readRepoProducts(simulatorBackend(sim, { org: config.org }), { config: reading });
    const repos = readdirSync(join(sim, 'repos'), { withFileTypes: true }).filter((e) => e.isDirectory()).map((e) => e.name);
    assert.ok(repos.length >= 8, `${site}: ${repos.length} repositories`);
    // A kit of the organisation, written for the occasion: a header block for each product, the footer, the workflow when the kit writes one.
    const kit = mkdtempSync(join(tmpdir(), 'member-kit-'));
    const write = (file, text) => (mkdirSync(dirname(join(kit, file)), { recursive: true }), writeFileSync(join(kit, file), text));
    const header = (slug) => `<!-- header of ${slug} -->\n[${slug}](${config.site}/)\n<!-- end of the header -->\n`;
    const footer = `<!-- footer -->\n[${config.org}](https://github.com/${config.org})\n<!-- end of the footer -->\n`;
    const workflow = config.siteRepo === null ? null : `name: signal\non: push\njobs: {}\n`;
    for (const p of products) write(kitHeader(p.slug), header(p.slug));
    write(KIT_FOOTER, footer);
    if (workflow !== null) write(KIT_SIGNAL, workflow);
    // The build's comparison, on the files it keeps of each member published.
    const { members } = await readMemberFiles(simulatorBackend(sim, { org: config.org }), products);
    const notices = memberKitProblems(members, {
      header: (slug) => ({ file: kitHeader(slug), text: header(slug) }),
      footer: { file: KIT_FOOTER, text: footer },
      workflow: workflow === null ? null : { file: KIT_SIGNAL, text: workflow },
      check: { file: CHECK_STEP, line: checkLine(checkSource(config.orgReadmeRepo)) },
    });
    for (const repo of repos) {
      const r = spawnSync(process.execPath, [CHECK, '--config', join(site, CONFIG_FILE), '--kit', kit, '--root', join(sim, 'repos', repo)], { encoding: 'utf8', env: { ...process.env, [KIT_VAR]: '' } });
      const lines = r.stdout.split('\n').filter(Boolean);
      const of = (severity) => lines.filter((l) => l.startsWith(`${severity}: `)).map((l) => l.slice(severity.length + 2));
      const where = `${config.org}, ${repo}`;
      assert.equal(r.stderr, '', `${where}: ${r.stderr}`);
      const skipped = problems.filter((p) => p.repo === repo && p.kind === 'product-skipped').map((p) => decoder(p.message));
      const leftOut = problems.filter((p) => p.repo === repo && (p.kind === 'manual-left-out' || SHEET_KINDS.includes(p.kind))).map((p) => decoder(p.message));
      const published = products.some((p) => p.slug === repo.toLowerCase());
      assert.equal(published, skipped.length === 0, `${where}: a member, published or skipped`);
      assert.deepEqual(of('error').filter((m) => !isNature(m)).map(decoder), skipped, `${where}: the check's red is the build's skip`);
      assert.deepEqual(of('warning').filter((m) => !isNature(m) && !isKitGap(m)).map(decoder), leftOut, `${where}: the build's manual-left-out and notices of the sheet, a warning`);
      assert.deepEqual(of('error').filter(isNature), [], `${where}: never red for its natures`);
      assert.deepEqual(of('warning').filter(isKitGap), notices.filter((p) => p.repo === repo).map((p) => p.message), `${where}: the build's gaps with the kit, word for word, warnings`);
      assert.equal(r.status, of('error').length ? 1 : 0, `${where}: exit code\n${lines.join('\n')}`);
      assert.match(lines[0], new RegExp(`^repository ${repo}: ${config.org} publishes at status \``), `${where}: its first line`);
    }
  }
});

test('2. the line of CI each organisation gives its members, byte for byte the one they hold: the check compares them with the kit without it changing', () => {
  const line = (owner) =>
    `node --input-type=module -e 'import{mkdtempSync as m,writeFileSync as w}from"node:fs";import{tmpdir as t}from"node:os";import{join as j}from"node:path";import{spawnSync as s}from"node:child_process";const u="https://raw.githubusercontent.com/${owner}/.github/HEAD/readme-kit/check/",f=["member-check.mjs","zurp-o-matic.yml"],d=m(j(t(),"member-check-"));try{for(const n of f){const r=await fetch(u+n,{signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error("HTTP "+r.status+" for "+u+n);w(j(d,n),Buffer.from(await r.arrayBuffer()))}}catch(e){console.log("::warning title=zurp-o-matic::NO CHECK RAN - the check of the organisation could not be fetched from "+u+" ("+(e.cause?.code??e.cause?.message??e.message)+") - this step passes without it");process.exit(0)}const g=process.env.GITHUB_REPOSITORY;process.exit(s(process.execPath,[j(d,f[0]),"--config",j(d,f[1]),...(g?["--repo",g.split("/").pop()]:[])],{stdio:"inherit"}).status??1)'`;
  const lines = SITES.map((site) => checkLine(checkSource(readConfig(site).orgReadmeRepo)));
  assert.deepEqual(lines, [line('zUrp-Astronomics'), line('zUrp-Embedded')]);
  // zurp-o-matic, a member of zUrp-Embedded, holds it in its own CI, as written.
  assert.ok(readFileSync(join(ROOT, '.gitea', 'workflows', 'ci.yml'), 'utf8').includes(line('zUrp-Embedded')), 'the line in the CI of zurp-o-matic');
});

test('3. the natures each organisation declares (the engine\'s require nothing): hardware `assembly`, firmware `setup`, software `usage` or the field `docs`, web the field `url` — each file named one of its tabs, no notice of the build; every product of its simulator, as written and as each nature, has the findings the engine\'s former requirements gave it, but a software that holds `usage` only, which now meets its nature', async () => {
  // What the engine required until 2026-12-03 (catalog/natures.mjs), and what both organisations declare now.
  const BEFORE = {
    hardware: { requires: [{ manual: 'assembly' }] },
    firmware: { requires: [{ manual: 'setup' }] },
    software: { requires: [{ anyOf: [{ manual: 'docs' }, { field: 'docs' }] }] },
    web: { requires: [{ field: 'url' }] },
    custom: { requires: [] },
  };
  const DECLARED = { ...BEFORE, software: { requires: [{ anyOf: [{ manual: 'usage' }, { field: 'docs' }] }] } };
  const short = (findings) => findings.map((f) => [f.reason, f.severity, f.nature, f.field]);
  for (const site of SITES) {
    const config = readConfig(site);
    const released = config.readmeKit?.releasedStatus ?? null;
    assert.deepEqual(config.natures, DECLARED, `${config.org}: its natures`);
    assert.deepEqual(vocabularyNotices(config.natures, config.vocabulary.manualTabs), [], `${config.org}: every file its natures name is one of its tabs`);
    const reading = { ...config, files: { ...config.files, interpretation: null } };
    const { products } = await readRepoProducts(simulatorBackend(config.files.simulator, { org: config.org }), { config: reading });
    assert.ok(products.length >= 5, `${config.org}: ${products.length} products`);
    let usageOnly = 0;
    for (const p of products) {
      const where = `${config.org}, ${p.slug}`;
      assert.deepEqual(evaluateNatures(p, config.natures, released), evaluateNatures(p, BEFORE, released), `${where}: as written`);
      for (const nature of Object.keys(DECLARED)) {
        const as = { ...p, kinds: [nature], custom: nature === 'custom' ? 'a label' : undefined };
        const now = evaluateNatures(as, config.natures, released);
        const before = evaluateNatures(as, BEFORE, released);
        if (nature === 'software' && meetsRequirement({ manual: 'usage' }, as) && !meetsRequirement(BEFORE.software.requires[0], as)) {
          usageOnly++;
          assert.deepEqual([short(now), short(before)], [[], [['requirement', p.status === released ? 'error' : 'warning', 'software', null]]], `${where}: software, its usage enough now`);
        } else if (nature === 'software') {
          assert.deepEqual(short(now), short(before), `${where}: software`);
        } else {
          assert.deepEqual(now, before, `${where}: ${nature}, word for word`);
        }
      }
    }
    assert.ok(usageOnly > 0, `${config.org}: a product of its simulator holds \`usage\` only`);
  }
});
