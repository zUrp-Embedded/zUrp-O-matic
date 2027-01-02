// seedfault, the member repository the engine writes for an organisation from its latest release
// (zurp-o-matic/seedfault.mjs), held to what only this repository knows: the organisation the original
// belongs to, which nothing written for another one may name. The release is one of test, of the form of
// the real one. What the command does is the engine's own suite's (zurp-o-matic/test/seedfault.test.mjs).
//
// Run with `npm test` (needs `npm ci`).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { mkdtempSync, readFileSync, readdirSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, join, relative, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';

import { SEEDFAULT_REPO, main } from '../zurp-o-matic/seedfault.mjs';
import { SEEDFAULT, releaseOf, serve } from '../zurp-o-matic/test/seedfault-release.mjs';

const ENGINE = resolve(dirname(fileURLToPath(import.meta.url)), '..', 'zurp-o-matic');
const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const NAMED = /zurp[- ]embedded/i;

test('1. no file written for another organisation names zUrp Embedded, in its bytes or its path, whatever the case: the release names it in the two blocks of its README and in its line of links, and in the files left out', async () => {
  assert.equal(SEEDFAULT_REPO, 'https://github.com/zUrp-Embedded/seedfault');
  // The sheet under the name the original gives it.
  const { '9_Assets/sheet.yml': sheet, ...rest } = SEEDFAULT;
  const files = { ...rest, '9_Assets/zurp.yml': sheet, 'CLAUDE.md': 'The rules of zUrp Embedded\n' };
  const readme = files['README.md'];
  const [header, links, footer] = [/its-readme-header:begin[\s\S]*its-readme-header:end/, /^.*GitHub organisation.*$/m, /its-readme-footer:begin[\s\S]*its-readme-footer:end/].map((part) => readme.match(part)[0]);
  for (const part of [header, footer]) assert.ok(part.includes('zUrp Embedded') && part.includes('https://zurp-embedded.github.io/'), part);
  for (const address of ['https://zurp-embedded.github.io/seedfault/', 'https://github.com/zUrp-Embedded/seedfault/releases', 'https://github.com/zUrp-Embedded"']) assert.ok(links.includes(address), links);

  const box = mkdtempSync(join(tmpdir(), 'seedfault-'));
  try {
    const out = join(box, 'seedfault');
    serve(releaseOf('v1.0.0', files));
    const said = [];
    assert.equal(await main(['--root', join(ENGINE, 'test', 'data'), '--out', out], { log: () => {}, error: (line) => said.push(line) }), 0, said.join('\n'));
    const written = walk(out);
    assert.equal(written.length, 15, 'the sheet, the poster, 8 texts and an image of the manual, 3 files of the root, the signal workflow');
    for (const f of written) {
      assert.doesNotMatch(relative(box, f), NAMED);
      assert.doesNotMatch(readFileSync(f, 'latin1'), NAMED, relative(out, f));
    }
  } finally {
    rmSync(box, { recursive: true, force: true });
  }
});
