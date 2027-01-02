// This repository as a member of zUrp Embedded, in its own CI: the line of CI the organisation
// gives its members (the step of the check of a member, `checkLine` of
// zurp-o-matic/catalog/member-kit.mjs, drawn from the organisation's configuration), held byte for
// byte in .gitea/workflows/ci.yml — the build of zUrp Embedded's site looks for it so in this file;
// and the signal workflow the README kit of zUrp Embedded gives its members, held byte for byte in
// .github/workflows/zurp-site.yml — the build compares the member's copy with it. The configuration
// is zUrp Embedded's, kept frozen (test/data/zurp-embedded/, its README.md).
//
// What the check of a member says against the build's reading, the gaps with the kit and the line
// of CI an organisation gives: the engine's own suite proves them, on its fictive organisation
// (zurp-o-matic/test/member-check.test.mjs).
//
// Run with `npm test`.

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { spawnSync } from 'node:child_process';
import { copyFileSync, cpSync, mkdirSync, mkdtempSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { CONFIG_FILE, readConfig } from '../zurp-o-matic/config.mjs';
import { KIT_SIGNAL, SIGNAL_WORKFLOW, checkLine, checkSource } from '../zurp-o-matic/catalog/member-kit.mjs';
import { readAndSnapshot } from '../zurp-o-matic/catalog/loader.mjs';
import { SOURCE_VAR } from '../zurp-o-matic/catalog/source.mjs';
import { KIT_DIR } from '../zurp-o-matic/kit-urls.mjs';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
/** zUrp Embedded's configuration, kept frozen. */
const EMBEDDED = join(ROOT, 'test', 'data', 'zurp-embedded');

test('1. the line of CI zUrp Embedded gives its members, byte for byte the one zurp-o-matic holds in its CI', () => {
  const line = (owner) =>
    `node --input-type=module -e 'import{mkdtempSync as m,writeFileSync as w}from"node:fs";import{tmpdir as t}from"node:os";import{join as j}from"node:path";import{spawnSync as s}from"node:child_process";const u="https://raw.githubusercontent.com/${owner}/.github/HEAD/readme-kit/check/",f=["member-check.mjs","zurp-o-matic.yml"],d=m(j(t(),"member-check-"));try{for(const n of f){const r=await fetch(u+n,{signal:AbortSignal.timeout(60000)});if(!r.ok)throw Error("HTTP "+r.status+" for "+u+n);w(j(d,n),Buffer.from(await r.arrayBuffer()))}}catch(e){console.log("::warning title=zurp-o-matic::NO CHECK RAN - the check of the organisation could not be fetched from "+u+" ("+(e.cause?.code??e.cause?.message??e.message)+") - this step passes without it");process.exit(0)}const g=process.env.GITHUB_REPOSITORY;process.exit(s(process.execPath,[j(d,f[0]),"--config",j(d,f[1]),...(g?["--repo",g.split("/").pop()]:[])],{stdio:"inherit"}).status??1)'`;
  const config = readConfig(EMBEDDED);
  assert.equal(config.org, 'zUrp-Embedded');
  assert.equal(checkLine(checkSource(config.orgReadmeRepo)), line('zUrp-Embedded'), 'the line the kit of zUrp Embedded gives');
  // zurp-o-matic, a member of zUrp-Embedded, holds it in its own CI, as written.
  assert.ok(readFileSync(join(ROOT, '.gitea', 'workflows', 'ci.yml'), 'utf8').includes(line('zUrp-Embedded')), 'the line in the CI of zurp-o-matic');
});

test('2. the signal workflow the README kit writes for zUrp Embedded, byte for byte the one zurp-o-matic holds in .github/workflows/zurp-site.yml', async () => {
  // A site of zUrp Embedded in a temporary folder: its configuration, the frozen file as is, and the
  // files its `files` name, each the least the kit reads — one member, this repository, its assets
  // (the kit refuses an empty catalog; the signal workflow is the same for every member), the
  // engine's templates (zUrp Embedded has no signal-workflow.md of its own: its configuration says
  // so), an interpretation that reports nothing.
  const root = mkdtempSync(join(tmpdir(), 'embedded-kit-'));
  try {
    copyFileSync(join(EMBEDDED, CONFIG_FILE), join(root, CONFIG_FILE));
    const config = readConfig(root);
    assert.equal(config.org, 'zUrp-Embedded');
    const put = (file, text) => {
      mkdirSync(dirname(file), { recursive: true });
      writeFileSync(file, text);
    };
    cpSync(join(ROOT, config.members.assets), join(config.files.simulator, 'repos', 'zurp-o-matic', config.members.assets), { recursive: true });
    mkdirSync(config.files.readmeKitTemplates, { recursive: true });
    put(config.files.readmeKitSiteTexts, 'name: The site\ntagline: Its tagline.\nsignature: Its signature.\n');
    put(config.files.readmeKitSections, 'sections: []\n');
    put(config.files.readmeKitPitch, '---\ntitle: The pitch\n---\n\nThe pitch.\n');
    put(config.files.interpretation, 'export const interpret = () => ({ problems: [] });\n');
    await readAndSnapshot({ root, env: { [SOURCE_VAR]: 'simulator' } });
    const run = spawnSync(process.execPath, [join(ROOT, 'zurp-o-matic', 'readme-kit.mjs'), '--root', root], { encoding: 'utf8' });
    assert.equal(run.status, 0, run.stderr);
    const kit = readFileSync(join(root, KIT_DIR, KIT_SIGNAL));
    // zurp-o-matic, a member of zUrp-Embedded, holds it as written: every byte.
    const held = readFileSync(join(ROOT, SIGNAL_WORKFLOW));
    assert.equal(held.toString('utf8'), kit.toString('utf8'), `${SIGNAL_WORKFLOW}: not the signal workflow of the kit of zUrp Embedded`);
    assert.ok(held.equals(kit), `${SIGNAL_WORKFLOW}: not byte for byte the signal workflow of the kit of zUrp Embedded`);
  } finally {
    rmSync(root, { recursive: true, force: true });
  }
});
