// The tests of the engine's frontier: zurp-o-matic/ imports nothing of the site, reads its
// organisation's values from zurp-o-matic.yml only — another organisation's configuration is
// really read — and the site's configuration says what the site's content/ says.
//
// Run with `npm test` (needs `npm ci`).

import { test } from 'node:test';
import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { createHash } from 'node:crypto';
import { cpSync, existsSync, mkdirSync, mkdtempSync, readFileSync, readdirSync, rmSync, writeFileSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { dirname, isAbsolute, join, relative, resolve, sep } from 'node:path';
import { fileURLToPath } from 'node:url';
import sharp from 'sharp';
import yaml from 'js-yaml';

import { CONFIG_FILE, parseConfig, readConfig } from '../zurp-o-matic/config.mjs';
import { githubBackend, simulatorBackend } from '../zurp-o-matic/catalog/source.mjs';
import { readRepoProducts } from '../zurp-o-matic/catalog/read.mjs';
import { SNAPSHOT_CONTRACT, SNAPSHOT_FILE, readAndSnapshot, readSnapshot } from '../zurp-o-matic/catalog/loader.mjs';
import { loadInterpretation } from '../zurp-o-matic/catalog/interpretation.mjs';
import { loadBuiltCatalog } from '../zurp-o-matic/catalog/built.mjs';
import { assembleCatalog } from '../zurp-o-matic/catalog/assemble.mjs';
import { catalogReport } from '../zurp-o-matic/catalog/report.mjs';
import { MANUAL_INSTALL_TAB, catalogContent, manualTabIds, siteContent } from '../src/lib/content.mjs';
import { MANUAL_LANGS_SHOWN } from '../src/lib/manual.mjs';

/** The manual's kind of problem (zurp-o-matic/catalog/problems.mjs). */
const MANUAL_KINDS = ['manual-left-out'];
/**
 * The problems of `kinds` (zurp-o-matic/catalog/problems.mjs), by repository in their order, the
 * messages of each: what the snapshot listed per kind before its one list of problems.
 */
function kindByRepo(problems, ...kinds) {
  const out = [];
  for (const p of problems) {
    if (!kinds.includes(p.kind)) continue;
    let entry = out.find((e) => e.repo === p.repo);
    if (!entry) out.push((entry = { repo: p.repo, problems: [] }));
    entry.problems.push(p.message);
  }
  return out;
}

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const ENGINE = join(ROOT, 'zurp-o-matic');
const PNG = await sharp({ create: { width: 4, height: 4, channels: 3, background: '#123456' } }).png().toBuffer();

const walk = (dir) => readdirSync(dir, { withFileTypes: true }).flatMap((e) => (e.isDirectory() ? walk(join(dir, e.name)) : [join(dir, e.name)]));
const codeOf = (dir) => walk(dir).filter((f) => /\.(mjs|js|cjs|ts)$/.test(f));
/** The text of a module without its comments (block comments, and `//` comments at a line's start or after a blank). */
const withoutComments = (text) => text.replace(/\/\*[\s\S]*?\*\//g, '').replace(/(^|\s)\/\/.*$/gm, '$1');

// 1 -------------------------------------------------------------------------------------------------
/**
 * The one import whose target is not a written string that the engine may make: the module of the
 * site its configuration names (`files.interpretation`, zurp-o-matic/catalog/interpretation.mjs) —
 * that path, and no other expression.
 */
const CONFIGURED_IMPORT = /^pathToFileURL\(\s*config\.files\.interpretation\s*\)\.href$/;

/** The argument of each `import(…)` / `require(…)` of `text` whose argument is not a written string, its parentheses balanced. */
function computedImports(text) {
  const out = [];
  for (const m of text.matchAll(/\b(?:import|require)\(\s*(?=[^'"\s)])/g)) {
    let depth = 1;
    let i = m.index + m[0].length;
    const start = i;
    for (; i < text.length && depth; i++) {
      if (text[i] === '(') depth++;
      else if (text[i] === ')') depth--;
    }
    out.push(text.slice(start, i - 1).trim());
  }
  return out;
}

/**
 * What the modules of the engine folder `engineDir` import that they may not: a relative or absolute
 * path out of `engineDir`, a package that is not a dependency of `packageJson`, an import whose
 * target is not a written string — but the module the configuration names (CONFIGURED_IMPORT).
 * `node:` modules are allowed.
 */
function importProblems(engineDir, packageJson) {
  const pkg = JSON.parse(readFileSync(packageJson, 'utf8'));
  const deps = new Set(Object.keys({ ...pkg.dependencies, ...pkg.devDependencies }));
  const problems = [];
  for (const file of codeOf(engineDir)) {
    const text = withoutComments(readFileSync(file, 'utf8'));
    const where = relative(engineDir, file).split(sep).join('/');
    const specifiers = [
      ...[...text.matchAll(/(?:^|[\s;}])(?:import|export)\s+(?:[^'"`;]*?\s+from\s+)?['"]([^'"]+)['"]/g)].map((m) => m[1]),
      ...[...text.matchAll(/\b(?:import|require)\(\s*['"]([^'"]+)['"]\s*\)/g)].map((m) => m[1]),
    ];
    for (const target of computedImports(text)) if (!CONFIGURED_IMPORT.test(target)) problems.push(`${where}: an import of ${target}, not a written path`);
    for (const spec of specifiers) {
      if (spec.startsWith('node:')) continue;
      if (spec.startsWith('.') || spec.startsWith('/') || isAbsolute(spec) || /^[a-z]+:/i.test(spec)) {
        const target = /^[a-z]+:/i.test(spec) && !spec.startsWith('file:') ? null : resolve(dirname(file), spec.replace(/^file:\/\//, ''));
        if (target === null || !(target === engineDir || target.startsWith(engineDir + sep))) problems.push(`${where}: imports ${spec}, out of the engine's folder`);
        continue;
      }
      const name = spec.startsWith('@') ? spec.split('/').slice(0, 2).join('/') : spec.split('/')[0];
      if (!deps.has(name)) problems.push(`${where}: imports ${spec}, not a dependency of package.json`);
    }
  }
  return problems;
}

test('1. the engine does not leave its folder: its modules import only each other, npm dependencies and node: — an import of the site is caught', () => {
  const modules = codeOf(ENGINE);
  assert.ok(modules.length >= 10, `${modules.length} modules of the engine read`);
  assert.deepEqual(importProblems(ENGINE, join(ROOT, 'package.json')), [], 'the engine imports out of its folder');
  const named = modules.filter((f) => computedImports(withoutComments(readFileSync(f, 'utf8'))).some((t) => CONFIGURED_IMPORT.test(t)));
  assert.deepEqual(named.map((f) => relative(ENGINE, f).split(sep).join('/')), ['catalog/interpretation.mjs'], 'the one import of the site: the module the configuration names, in one place');

  // The same check on an engine written for the occasion: it catches each way out.
  const root = mkdtempSync(join(tmpdir(), 'zurp-frontier-'));
  const engine = join(root, 'zurp-o-matic');
  mkdirSync(join(engine, 'catalog'), { recursive: true });
  writeFileSync(join(root, 'package.json'), JSON.stringify({ dependencies: { 'js-yaml': '^4' } }));
  writeFileSync(join(engine, 'ok.mjs'), "import yaml from 'js-yaml';\nimport { x } from './catalog/inside.mjs';\nimport { join } from 'node:path';\n// import { y } from '../src/lib/content.mjs'; (a comment)\nexport { x };\n");
  writeFileSync(join(engine, 'catalog', 'inside.mjs'), "export { load } from 'js-yaml';\nexport const x = 1;\n");
  writeFileSync(join(engine, 'catalog', 'site.mjs'), "import { siteContent } from '../../src/lib/content.mjs';\nexport const s = siteContent;\n");
  writeFileSync(join(engine, 'catalog', 'config.mjs'), "export const c = await import('../../astro.config.mjs');\n");
  writeFileSync(join(engine, 'other.mjs'), "import pad from 'left-pad';\nconst m = 'x.mjs';\nexport const z = () => import(m);\nexport * from '/etc/passwd';\n");
  // The module the configuration names is the one exception: that path, and no other file of the configuration.
  writeFileSync(join(engine, 'catalog', 'named.mjs'), "import { pathToFileURL } from 'node:url';\nexport const load = (config) => import(pathToFileURL(config.files.interpretation).href);\n");
  writeFileSync(join(engine, 'catalog', 'unnamed.mjs'), "import { pathToFileURL } from 'node:url';\nexport const load = (config) => import(pathToFileURL(config.files.dist).href);\n");
  assert.deepEqual(importProblems(engine, join(root, 'package.json')).sort(), [
    'catalog/config.mjs: imports ../../astro.config.mjs, out of the engine\'s folder',
    'catalog/site.mjs: imports ../../src/lib/content.mjs, out of the engine\'s folder',
    'catalog/unnamed.mjs: an import of pathToFileURL(config.files.dist).href, not a written path',
    'other.mjs: an import of m, not a written path',
    'other.mjs: imports /etc/passwd, out of the engine\'s folder',
    'other.mjs: imports left-pad, not a dependency of package.json',
  ]);
  rmSync(root, { recursive: true, force: true });
});

// 2 -------------------------------------------------------------------------------------------------
/** Another organisation: its name, its folders, its sheet, its vocabulary — none of the site's. */
const OTHER = {
  org: 'Other-Org',
  site: 'https://other-org.github.io/',
  // Its reserved slugs, none of the site's.
  reservedSlugs: ['shop'],
  orgReadmeRepo: '.github',
  members: { assets: 'Assets', sheet: 'card.yml', manual: 'docs' },
  vocabulary: { sections: ['tools'], statuses: ['draft', 'done'], manualTabs: ['intro', 'howto'] },
  readmeKit: { releasedStatus: 'done', futureSection: 'tools' },
  // Its own fields, none of the site's: a number, an optional list of texts, a text of a pattern.
  sheetFields: {
    pages: { type: 'number' },
    tags: { type: 'list', items: { type: 'text' }, optional: true },
    caseNumber: { type: 'text', pattern: '^ZE-[0-9]{4}$', means: 'a case number ZE-nnnn' },
  },
  files: {
    simulator: 'sim',
    readmeKitTemplates: 'texts/kit',
    readmeKitSiteTexts: 'texts/site.yml',
    readmeKitSections: 'texts/catalog.yml',
    readmeKitPitch: 'texts/pitch.md',
    dist: 'public_html',
  },
};
/** A sheet of the other organisation: the engine's fields and its own — none of the site's. */
const sheetOf = (fields = {}) =>
  yaml.dump(
    Object.fromEntries(
      Object.entries({ name: 'Widget', section: 'tools', status: 'draft', poster: 'pic.png', pages: 12, caseNumber: 'ZE-0042', ...fields }).filter(([, v]) => v !== undefined),
    ),
  );
const md = (body) => `---\nDate: 2026-11-28\n---\n\n${body}`;

/** A site root of the other organisation: its zurp-o-matic.yml and its simulator, the sheets placed as it says. */
function otherRoot() {
  const root = mkdtempSync(join(tmpdir(), 'zurp-other-'));
  writeFileSync(join(root, CONFIG_FILE), yaml.dump(OTHER));
  const write = (path, content) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  };
  // Widget: its sheet, poster and manual where the other organisation keeps them.
  write('sim/repos/Widget/Assets/card.yml', sheetOf());
  write('sim/repos/Widget/Assets/pic.png', PNG);
  write('sim/repos/Widget/Assets/docs/intro.en.md', md('## Intro\n\nSee [how to](howto.en.md).\n\n![The widget](../pic.png)'));
  write('sim/repos/Widget/Assets/docs/overview.en.md', md('## A tab of the site, not of this organisation'));
  // Its how-to in Spanish only, opening on an H1: a language and a heading like any other to the engine.
  write('sim/repos/Widget/Assets/docs/howto.es.md', md('# Cómo\n\n## Paso 1'));
  // Gadget: a sheet with a status of the site's vocabulary, not of this organisation's.
  write('sim/repos/Gadget/Assets/card.yml', sheetOf({ name: 'Gadget', status: 'wip' }));
  write('sim/repos/Gadget/Assets/pic.png', PNG);
  // Decoy: a valid sheet where the site keeps its sheets (9_Assets/zurp.yml), none where this organisation does.
  write('sim/repos/Decoy/9_Assets/zurp.yml', sheetOf({ name: 'Decoy' }));
  write('sim/repos/Decoy/9_Assets/pic.png', PNG);
  return root;
}

test('2. another organisation’s configuration is read: its name, its assets folder, its sheet, its manual folder, its vocabulary and its reserved slugs — the organisation reported is its own', async () => {
  const root = otherRoot();
  // Shop: a slug this organisation reserves; Brand: one the engine does not (zUrp Astronomics does).
  for (const name of ['Shop', 'Brand']) {
    mkdirSync(join(root, 'sim', 'repos', name, 'Assets'), { recursive: true });
    writeFileSync(join(root, 'sim', 'repos', name, 'Assets', 'card.yml'), sheetOf({ name }));
    writeFileSync(join(root, 'sim', 'repos', name, 'Assets', 'pic.png'), PNG);
  }
  const config = readConfig(root);
  assert.equal(config.org, 'Other-Org');
  assert.equal(config.site, 'https://other-org.github.io', 'the trailing slash dropped');
  assert.equal(config.orgReadmeRepo, 'Other-Org/.github');
  assert.deepEqual(config.members, { assets: 'Assets', sheet: 'Assets/card.yml', manual: 'Assets/docs' });
  assert.equal(config.files.simulator, join(root, 'sim'));
  assert.equal(config.files.dist, join(root, 'public_html'));
  assert.deepEqual(config.reservedSlugs, ['shop']);
  assert.ok(!('routes' in config), 'no route of the site in the configuration');

  // The build's chain on the simulator, the configuration read from the root.
  const { snapshot } = await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' } });
  assert.equal(snapshot.org, 'Other-Org', 'the organisation of the snapshot');
  assert.deepEqual(snapshot.products.map((p) => p.slug), ['brand', 'widget'], 'Widget read, by its sheet Assets/card.yml; Decoy (9_Assets/zurp.yml) is no member; brand is no slug this organisation reserves');
  const widget = snapshot.products.find((p) => p.slug === 'widget');
  assert.equal(widget.posterPath, 'Assets/pic.png', 'the poster as its repository holds it, the file its sheet names');
  assert.equal(widget.repo, 'https://github.com/Other-Org/Widget', 'its « Source » link in its organisation');
  assert.deepEqual([widget.section, widget.status], ['tools', 'draft']);
  assert.deepEqual(
    widget.manual.tabs.map((t) => [t.id, t.files.map((f) => [f.lang, f.file])]),
    [['intro', [['en', 'Assets/docs/intro.en.md']]], ['howto', [['es', 'Assets/docs/howto.es.md']]]],
    'the manual of Assets/docs/, in its vocabulary — its how-to in Spanish delivered: the engine has no list of languages',
  );
  assert.equal(widget.manual.tabs[0].files[0].markdown, '\n## Intro\n\nSee [how to](howto.en.md).\n\n![The widget](../pic.png)', 'its Markdown as written, without its front matter');
  assert.equal(widget.manual.tabs[1].files[0].markdown, '\n# Cómo\n\n## Paso 1', 'its H1 as written');
  assert.deepEqual(widget.manual.tabs[0].files[0].images, [{ src: '../pic.png', target: 'Assets/pic.png' }], 'its image resolved in its assets folder');
  assert.deepEqual(widget.manual.images.map((i) => [i.source, i.size]), [['Assets/pic.png', PNG.length]], 'delivered in its original bytes');
  assert.deepEqual(readFileSync(join(root, '.zurp-catalog', 'manual', widget.manual.images[0].file)), PNG);
  const skipped = kindByRepo(snapshot.problems, 'product-skipped');
  assert.deepEqual(skipped.map((s) => s.repo), ['Gadget', 'Shop']);
  assert.match(skipped[0].problems.join('\n'), /repository Gadget \(Assets\/card\.yml\): field `status`: "wip" is not one of: draft, done/);
  assert.deepEqual(skipped[1].problems, ['repository Shop (Assets/card.yml): repository name: slug "shop" cannot be a page of the site (lower-case letters, digits, - and _ only; not shop)']);
  // Each problem of the model: the repository, the file and the field of this organisation, the severity.
  const place = (p) => [p.kind, p.severity, p.repo, p.release, p.file, p.field];
  assert.deepEqual(snapshot.problems.filter((p) => p.kind === 'product-skipped').map(place), [
    ['product-skipped', 'unpublished', 'Gadget', null, 'Assets/card.yml', 'status'],
    ['product-skipped', 'unpublished', 'Shop', null, null, null],
  ], 'a field of the sheet: its file and its field; the slug: neither');
  assert.deepEqual(kindByRepo(snapshot.problems, ...MANUAL_KINDS).flatMap((r) => r.problems), [
    'repository Widget, Assets/docs/overview.en.md: not a file of the manual — its name is not <tab>.<lang>.md with <tab> one of intro, howto and <lang> a language tag (a language in lower case, then optionally -Script and -REGION); not published',
  ]);
  // Without an interpretation, nothing of the manual is reported but what the engine could not read:
  // neither the H1 of the how-to (a norm of writing is an organisation's) nor its language.
  assert.deepEqual(snapshot.problems.filter((p) => p.repo === 'Widget').map((p) => p.file), ['Assets/docs/overview.en.md'], 'the file outside the vocabulary, and nothing else');

  // The scripts after the build, and the report, on the same configuration.
  const built = await loadBuiltCatalog({ root });
  assert.equal(built.org, 'Other-Org');
  assert.deepEqual(built.sections, [{ id: 'tools' }]);
  const report = catalogReport(built);
  assert.match(report.lines.find((l) => l.startsWith('  widget ')), /https:\/\/github\.com\/Other-Org\/Widget  manual intro en, howto es  no release artifact$/);
  // No slug reserved: the message has no list.
  const free = parseConfig({ ...structuredClone(OTHER), reservedSlugs: [] }, { root });
  const shop = await readRepoProducts(simulatorBackend(free.files.simulator, { org: free.org }), { config: free });
  assert.ok(shop.products.some((p) => p.slug === 'shop'), 'shop is a slug like any other there');

  // GitHub: the requests go to the organisation, its folders, with its User-Agent.
  const calls = [];
  const fetchImpl = async (url, { headers }) => {
    const path = decodeURIComponent(new URL(url).pathname);
    calls.push([path, headers['User-Agent']]);
    if (path === '/orgs/Other-Org/repos') return Response.json([{ name: 'Widget', html_url: 'https://github.com/Other-Org/Widget', license: null }]);
    if (path === '/repos/Other-Org/Widget/releases') return Response.json([]);
    const files = { '/repos/Other-Org/Widget/contents/Assets/card.yml': sheetOf(), '/repos/Other-Org/Widget/contents/Assets/pic.png': PNG };
    return path in files ? new Response(files[path]) : new Response('{"message":"Not Found"}', { status: 404 });
  };
  const viaGitHub = await readRepoProducts(githubBackend({ org: config.org, fetchImpl }), { config });
  assert.deepEqual(viaGitHub.products.map((p) => p.repo), ['https://github.com/Other-Org/Widget']);
  assert.deepEqual([...new Set(calls.map(([, ua]) => ua))], ['other-org-site']);
  assert.deepEqual(calls.map(([p]) => p).filter((p) => p.includes('/contents/')), [
    '/repos/Other-Org/Widget/contents/Assets/card.yml',
    '/repos/Other-Org/Widget/contents/Assets/pic.png',
    '/repos/Other-Org/Widget/contents/Assets/docs',
  ], 'no file of its root: this organisation declares none (`repoFiles`), and zUrp Astronomics\' LICENSE-HARDWARE is none of the engine\'s');
  assert.deepEqual([widget.artifacts, widget.repoFiles], [null, {}], 'no kind of artifact, no file of the root: nothing read');
  rmSync(root, { recursive: true, force: true });
});

// 2b ------------------------------------------------------------------------------------------------
/**
 * The other organisation, with artifacts of its own (libraries: a crate, its sources, its docs) and
 * files of its members' root: none of zUrp Astronomics' formats.
 */
const WITH_ARTIFACTS = {
  ...OTHER,
  artifacts: {
    kinds: {
      crate: { match: '*.crate', fetch: 'download' },
      docs: { match: '*-docs.zip', fetch: 'download' },
      zip: { match: '*.zip', fetch: 'link' },
      sources: { match: '*.tar.gz', fetch: 'link' },
    },
    // Its docs alone do not make a release the one read.
    select: ['crate', 'sources'],
  },
  repoFiles: ['CHANGELOG.md', 'docs/NOTICE.txt'],
};

/** A root of the other organisation (`config`), Widget's releases written in its simulator: { tag, files, ...release }. */
function rootWithReleases(config, releases) {
  const root = otherRoot();
  writeFileSync(join(root, CONFIG_FILE), yaml.dump(config));
  writeFileSync(join(root, 'sim', 'repos', 'Widget', 'CHANGELOG.md'), '# Changes\n\n- 2.0.0\n');
  mkdirSync(join(root, 'sim', 'releases'), { recursive: true });
  writeFileSync(join(root, 'sim', 'releases', 'Widget.json'), JSON.stringify(releases.map(({ files, ...r }) => r)));
  for (const r of releases) {
    for (const [name, content] of Object.entries(r.files ?? {})) {
      mkdirSync(join(root, 'sim', 'releases', 'Widget', r.tag_name), { recursive: true });
      writeFileSync(join(root, 'sim', 'releases', 'Widget', r.tag_name, name), content);
    }
  }
  return root;
}
const release = (tag, at, files, more = {}) => ({ tag_name: tag, published_at: at, draft: false, prerelease: false, ...more, files });
const RELEASES = [
  release('v1.0.0', '2026-09-01T00:00:00Z', { 'widget-1.0.0.crate': 'CRATE 1', 'notes.txt': 'n' }),
  // The one read: the latest published release carrying a file of a selecting kind, a prerelease.
  release('v2.0.0-rc1', '2026-09-15T00:00:00Z', {
    'widget-2.0.0.crate': 'CRATE 2',
    'widget-2.0.0-docs.zip': 'DOCS',
    'widget-2.0.0.zip': 'ZIP',
    'widget-2.0.0.tar.gz': 'SOURCES',
    'README.md': 'not of a kind',
  }, { prerelease: true }),
  // Later, its docs only: of no selecting kind, it takes nothing away.
  release('v3.0.0', '2026-10-01T00:00:00Z', { 'widget-3.0.0-docs.zip': 'DOCS 3' }),
  // A draft and an unreadable date: left out, however late.
  release('v4.0.0', '2026-10-05T00:00:00Z', { 'widget-4.0.0.crate': 'CRATE 4' }, { draft: true }),
  release('v5.0.0', 'soon', { 'widget-5.0.0.crate': 'CRATE 5' }),
];

test('2b. another organisation declares its own artifacts and files: the latest published release carrying a file of a selecting kind is read, the files of its `download` kinds downloaded and delivered by their SHA-256, those of its `link` kinds linked; the files of its root delivered as text, or null — no format known to the engine', async () => {
  const root = rootWithReleases(WITH_ARTIFACTS, RELEASES);
  const config = readConfig(root);
  const be = simulatorBackend(config.files.simulator, { org: config.org });
  const downloads = [];
  const backend = { ...be, downloadAsset: async (r, rel, asset) => (downloads.push(`${r}:${rel.tag_name}/${asset.name}`), be.downloadAsset(r, rel, asset)) };
  const { snapshot } = await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' }, backend });
  const widget = snapshot.products.find((p) => p.slug === 'widget');
  assert.equal(widget.release.tag, 'v3.0.0', 'the version shown is the latest release, whatever it carries');
  const sha = (text) => createHash('sha256').update(text).digest('hex');
  const url = (tag, name) => `https://github.com/Other-Org/Widget/releases/download/${tag}/${name}`;
  assert.deepEqual(widget.artifacts, {
    tag: 'v2.0.0-rc1',
    publishedAt: '2026-09-15T00:00:00.000Z',
    files: [
      { kind: 'docs', name: 'widget-2.0.0-docs.zip', size: 4, url: url('v2.0.0-rc1', 'widget-2.0.0-docs.zip'), sha256: sha('DOCS'), published: true },
      { kind: 'crate', name: 'widget-2.0.0.crate', size: 7, url: url('v2.0.0-rc1', 'widget-2.0.0.crate'), sha256: sha('CRATE 2'), published: true },
      { kind: 'sources', name: 'widget-2.0.0.tar.gz', size: 7, url: url('v2.0.0-rc1', 'widget-2.0.0.tar.gz'), sha256: null, published: true },
      { kind: 'zip', name: 'widget-2.0.0.zip', size: 3, url: url('v2.0.0-rc1', 'widget-2.0.0.zip'), sha256: null, published: true },
    ],
  }, 'by name; the first kind whose pattern matches (docs before zip); README.md of no kind; every file published: no interpretation');
  assert.deepEqual(downloads.sort(), ['Widget:v2.0.0-rc1/widget-2.0.0-docs.zip', 'Widget:v2.0.0-rc1/widget-2.0.0.crate'], 'the `download` kinds of ONE release, nothing else');
  for (const [text, f] of [['DOCS', 0], ['CRATE 2', 1]]) {
    assert.equal(readFileSync(join(root, '.zurp-catalog', 'artifacts', widget.artifacts.files[f].sha256), 'utf8'), text, 'beside the snapshot, as attached');
  }
  assert.ok(!JSON.stringify(snapshot).includes('CRATE 2'), 'never in the snapshot');
  assert.deepEqual(widget.repoFiles, { 'CHANGELOG.md': '# Changes\n\n- 2.0.0\n', 'docs/NOTICE.txt': null }, 'its text as written, null when absent');
  assert.deepEqual(snapshot.problems.filter((p) => p.kind === 'release-ignored').map((p) => p.release), ['v5.0.0'], 'the unreadable date reported, as before');
  assert.deepEqual(snapshot.problems.filter((p) => p.kind.startsWith('org-')), [], 'no interpretation: no problem of the organisation');
  // Read back against this organisation's schema: its kinds, its files.
  assert.deepEqual(readSnapshot(join(root, SNAPSHOT_FILE), config).products.find((p) => p.slug === 'widget').artifacts.files.map((f) => f.kind), ['docs', 'crate', 'sources', 'zip']);
  const edited = structuredClone(snapshot);
  edited.products.find((p) => p.slug === 'widget').artifacts.files[0].kind = 'esp-manifest';
  writeFileSync(join(root, 'edited.json'), JSON.stringify(edited));
  assert.throws(() => readSnapshot(join(root, 'edited.json'), config), /product widget does not satisfy the schema of a product \(field `artifacts\.files\[0\]\.kind`: .*\) — rebuild/, 'a kind of another organisation');

  // No release carries a file of a selecting kind: nothing read, nothing downloaded.
  const none = rootWithReleases(WITH_ARTIFACTS, [RELEASES[2]]);
  downloads.length = 0;
  const empty = await readRepoProducts(simulatorBackend(join(none, 'sim'), { org: 'Other-Org' }), { config: readConfig(none) });
  assert.equal(empty.products.find((p) => p.slug === 'widget').artifacts, null, 'docs alone select no release');
  // A file of a `link` kind without its URL: the backend's failure.
  const noUrl = { ...be, listReleases: async (r) => (await be.listReleases(r)).map((rel) => ({ ...rel, assets: rel.assets.map(({ browser_download_url, ...a }) => a) })) };
  await assert.rejects(readRepoProducts(noUrl, { config }), /repository Widget, release "v2\.0\.0-rc1": the backend lists widget-2\.0\.0\.tar\.gz without a browser_download_url/);
  // A size that does not match: the backend's failure.
  const short = { ...be, downloadAsset: async () => Buffer.from('X') };
  await assert.rejects(readRepoProducts(short, { config }), /widget-2\.0\.0-docs\.zip downloaded as 1 bytes, the release lists 4/);
  for (const r of [root, none]) rmSync(r, { recursive: true, force: true });
});

// 2c ------------------------------------------------------------------------------------------------
/** A module of interpretation of the other organisation (`files.interpretation`): a crate is published when its bytes say CRATE. */
const READING = `export function interpret(product, { bytes }) {
  const problems = [];
  const published = [];
  for (const f of product.artifacts?.files ?? []) {
    if (f.kind !== 'crate') published.push(f.name);
    else if (bytes(f.sha256).toString('utf8').startsWith('CRATE')) published.push(f.name);
    else problems.push({ kind: 'org-left-out', release: product.artifacts.tag, file: f.name, field: null, message: product.origin + ': ' + f.name + ' is no crate, not published' });
  }
  if (product.repoFiles['docs/NOTICE.txt'] === null) problems.push({ kind: 'org-notice', file: 'docs/NOTICE.txt', message: product.origin + ': no docs/NOTICE.txt' });
  return { problems, published, keys: Object.keys(product) };
}
export const readmeKitValues = { registry: 'crates.io' };
`;

test('2c. the organisation\'s interpretation (`files.interpretation`) is called during the read: its problems join the one list (of the two kinds the engine gives an organisation, the severity the engine\'s) — the report, the strict mode —, its `published` marks the artifacts; a module that does not hold to the interface fails the build, naming it', async () => {
  const withReading = (edit = (t) => t) => {
    const root = rootWithReleases({ ...WITH_ARTIFACTS, files: { ...OTHER.files, interpretation: 'lib/reading.mjs' } }, [
      release('v2.0.0', '2026-09-15T00:00:00Z', { 'widget-2.0.0.crate': 'NOT A CRATE', 'widget-2.0.0-docs.zip': 'DOCS', 'widget-2.0.0.tar.gz': 'SOURCES' }),
    ]);
    mkdirSync(join(root, 'lib'));
    writeFileSync(join(root, 'lib', 'reading.mjs'), edit(READING));
    return root;
  };
  const root = withReading();
  const { snapshot } = await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' } });
  const widget = snapshot.products.find((p) => p.slug === 'widget');
  assert.deepEqual(widget.artifacts.files.map((f) => [f.name, f.published]), [['widget-2.0.0-docs.zip', true], ['widget-2.0.0.crate', false], ['widget-2.0.0.tar.gz', true]], 'as the organisation says');
  const own = snapshot.problems.filter((p) => p.kind.startsWith('org-'));
  assert.deepEqual(own.map((p) => [p.kind, p.severity, p.repo, p.release, p.file, p.field]), [
    ['org-left-out', 'partial', 'Widget', 'v2.0.0', 'widget-2.0.0.crate', null],
    ['org-notice', 'notice', 'Widget', null, 'docs/NOTICE.txt', null],
  ], 'the repository the engine\'s, the place the organisation\'s, the severity the table\'s');
  assert.deepEqual(own.map((p) => p.message), ['repository Widget: widget-2.0.0.crate is no crate, not published', 'repository Widget: no docs/NOTICE.txt']);
  const report = catalogReport(await loadBuiltCatalog({ root }));
  assert.ok(report.warnings.includes('left out by the organisation (product published) — repository Widget: widget-2.0.0.crate is no crate, not published'));
  assert.ok(report.warnings.includes('notice of the organisation — repository Widget: no docs/NOTICE.txt'));
  // A severity the module writes beside a kind of its own is not its to choose: the table's stands
  // (interpretation.mjs) — an organisation cannot leave a product out.
  const graver = withReading((t) => t.replace("kind: 'org-left-out'", "kind: 'org-left-out', severity: 'unpublished'").replace("kind: 'org-notice'", "kind: 'org-notice', severity: 'unpublished'"));
  const forced = (await readAndSnapshot({ root: graver, env: { ZURP_CATALOG: 'simulator' } })).snapshot;
  assert.deepEqual(forced.problems.filter((p) => p.kind.startsWith('org-')).map((p) => [p.kind, p.severity, p.file]), [
    ['org-left-out', 'partial', 'widget-2.0.0.crate'],
    ['org-notice', 'notice', 'docs/NOTICE.txt'],
  ], 'the severity of the table, never the one the module writes');
  assert.deepEqual(forced.problems, snapshot.problems, 'the same list as without the severity it wrote');
  assert.deepEqual(forced.products.map((p) => p.slug), snapshot.products.map((p) => p.slug), 'the product published all the same');
  rmSync(graver, { recursive: true, force: true });
  assert.match(report.lines.find((l) => l.startsWith('  widget ')), /artifacts v2\.0\.0: published widget-2\.0\.0-docs\.zip, widget-2\.0\.0\.tar\.gz; not published widget-2\.0\.0\.crate; a part LEFT OUT \(problems below\)$/);
  // The README kit's guide gets the organisation's values; the engine reads them from the module.
  assert.deepEqual((await loadInterpretation(readConfig(root))).readmeKitValues, { registry: 'crates.io' });
  // Strict: what the organisation leaves out fails the build like the engine's problems, nothing
  // written; its notice leaves nothing out, it is only reported.
  const strict = withReading();
  writeFileSync(join(strict, CONFIG_FILE), yaml.dump({ ...WITH_ARTIFACTS, strict: true, files: { ...OTHER.files, interpretation: 'lib/reading.mjs' } }));
  await assert.rejects(
    readAndSnapshot({ root: strict, env: { ZURP_CATALOG: 'simulator' } }),
    (e) => {
      const [failing, reported] = e.message.split(/\nand \d+ problem\(s\) only reported, which never fail it —\n/);
      assert.ok(failing.includes('\n  [partial] repository Widget: widget-2.0.0.crate is no crate, not published'), 'org-left-out fails it');
      assert.ok(!failing.includes('docs/NOTICE.txt'), 'org-notice does not');
      assert.equal(reported, '  [notice] repository Widget: no docs/NOTICE.txt', 'it is only reported');
      return true;
    },
  );
  assert.ok(!existsSync(join(strict, SNAPSHOT_FILE)), 'nothing written');

  // A module that does not hold to the interface: the organisation's error, the build fails naming it.
  for (const [edit, error] of [
    [(t) => t.replace("kind: 'org-left-out'", "kind: 'product-skipped'"), /lib\/reading\.mjs: interpret\(\) of widget returns a problem #1 of kind "product-skipped", not one of org-left-out, org-notice/],
    [(t) => t.replace("kind: 'org-left-out'", "kind: 'unpublished'"), /returns a problem #1 of kind "unpublished", not one of org-left-out, org-notice/],
    [(t) => t.replace("message: product.origin + ': ' + f.name + ' is no crate, not published'", "message: ''"), /returns a problem #1 without its message/],
    [(t) => t.replace('file: f.name,', 'file: 3,'), /returns a problem #1 whose `release`, `file` or `field` is not a text or null/],
    [(t) => t.replace('return { problems, published', 'return { problems: null, published'), /interpret\(\) of widget returns no list of `problems`/],
    [(t) => t.replace('return { problems, published', "return { problems, published: ['gone.crate']"), /interpret\(\) of widget publishes "gone\.crate", not an artifact of the product/],
    [(t) => t.replace('export function interpret', 'export function reading'), /`files\.interpretation`: lib\/reading\.mjs exports no function `interpret`/],
    [(t) => t.replace("bytes(f.sha256)", "bytes('0'.repeat(64))"), /interpret\(\) of widget asks for the bytes of 0{64}, no artifact downloaded/],
  ]) {
    const r = withReading(edit);
    await assert.rejects(readAndSnapshot({ root: r, env: { ZURP_CATALOG: 'simulator' } }), error, edit.toString());
    rmSync(r, { recursive: true, force: true });
  }
  const missing = withReading();
  rmSync(join(missing, 'lib', 'reading.mjs'));
  await assert.rejects(readAndSnapshot({ root: missing, env: { ZURP_CATALOG: 'simulator' } }), /zurp-o-matic: `files\.interpretation`: lib\/reading\.mjs does not exist/);
  for (const r of [root, strict, missing]) rmSync(r, { recursive: true, force: true });
});

// 3 -------------------------------------------------------------------------------------------------
test('3. the site’s configuration holds the organisation’s current values, and its vocabulary is the one of content/', () => {
  const config = readConfig(ROOT);
  assert.equal(config.file, join(ROOT, 'zurp-o-matic.yml'));
  assert.equal(config.org, 'zUrp-Astronomics');
  assert.equal(config.site, 'https://zurp-astronomics.github.io');
  assert.equal(config.orgReadmeRepo, 'zUrp-Astronomics/.github');
  assert.deepEqual(config.members, { assets: '9_Assets', sheet: '9_Assets/zurp.yml', manual: '9_Assets/manual' });
  assert.deepEqual(config.vocabulary.statuses, ['wip', 'future', 'released']);
  assert.deepEqual(config.readmeKit, { releasedStatus: 'released', futureSection: 'future' });
  assert.equal(config.files.simulator, join(ROOT, 'catalog-simulator'));
  assert.equal(config.files.dist, join(ROOT, 'dist'));
  // No route of the site: the engine delivers, the site renders (ticket #13).
  assert.ok(!('routes' in config));
  assert.doesNotMatch(readFileSync(config.file, 'utf8'), /^routes:/m, 'no `routes` in zurp-o-matic.yml');
  assert.deepEqual(config.reservedSlugs, ['brand']);
  // What zUrp Astronomics reads of its members beside their sheet: the artifacts of a release, by
  // kind (the site interprets them: src/lib/install.mjs), and its hardware licence at their root.
  assert.deepEqual(config.artifacts, {
    kinds: {
      'esp-manifest': { match: 'manifest.json', fetch: 'download' },
      'esp-image': { match: '*.bin', fetch: 'download' },
      bench: { match: '*_bench.html', fetch: 'download' },
      hex: { match: '*.hex', fetch: 'link' },
      img: { match: '*.img.xz', fetch: 'link' },
    },
    select: ['esp-manifest', 'hex', 'img'],
  });
  assert.deepEqual(config.repoFiles, ['LICENSE-HARDWARE']);
  assert.equal(config.files.interpretation, join(ROOT, 'src', 'lib', 'catalog-interpretation.mjs'), 'the site\'s interpretation, the module src/data/catalog.ts calls too');
  assert.match(readFileSync(join(ROOT, 'src', 'data', 'catalog.ts'), 'utf8'), /from '\.\.\/lib\/catalog-interpretation\.mjs'/, 'the pages read the same interpretation');
  // The organisation's own fields of a sheet, its extension of the engine's base: those of the sheets
  // of zUrp Astronomics, with their rules as they were.
  assert.deepEqual(config.sheetFields, {
    tagline: { type: 'text', optional: false },
    slogan: { type: 'text', optional: false },
    category: { type: 'text', optional: false },
    description: { type: 'list', optional: false, items: { type: 'text', optional: false } },
    basedOn: { type: 'text', optional: true },
    posterAlt: { type: 'text', optional: false },
    accent: { type: 'text', optional: false, pattern: '^#[0-9a-fA-F]{6}$', means: 'a #rrggbb colour' },
  });
  // The same identifiers on both sides (they live in both during this lot): the sections and their
  // order, the statuses, the tabs and their order, the Install tab.
  const catalog = catalogContent(ROOT);
  assert.deepEqual(config.vocabulary.sections, catalog.sections.map((s) => s.id), 'the sections of content/catalog.yml');
  assert.deepEqual(config.vocabulary.statuses, Object.keys(catalog.statuses), 'the statuses of content/catalog.yml');
  assert.deepEqual(config.vocabulary.manualTabs, manualTabIds(ROOT), 'the tabs of content/site.yml');
  // The tab that holds the Install block is the site's rule (src/lib/manual.mjs), not the engine's.
  assert.ok(!('installTab' in config.vocabulary), 'no Install tab in the engine\'s configuration');
  assert.ok(config.vocabulary.manualTabs.includes(MANUAL_INSTALL_TAB), 'the site\'s Install tab is a tab of the vocabulary');
  assert.equal(siteContent(ROOT).org.url.replace(/\/+$/, ''), `https://github.com/${config.org}`, 'the organisation of content/site.yml');
  // The site reads its URL there; the deployment, the repository of the organisation README.
  assert.doesNotMatch(readFileSync(join(ROOT, 'astro.config.mjs'), 'utf8'), /zurp-astronomics\.github\.io/i, 'no site URL in astro.config.mjs');
  assert.doesNotMatch(readFileSync(join(ROOT, 'src', 'layouts', 'V2Layout.astro'), 'utf8'), /zurp-astronomics\.github\.io/i, 'no site URL in the layout');
  const deploy = readFileSync(join(ROOT, '.github', 'workflows', 'deploy.yml'), 'utf8');
  assert.match(deploy, /\n {10}repository: \$\{\{ needs\.build\.outputs\.org-readme-repo \}\}\n/);
  assert.match(deploy, /\n {10}repo=\$\(node zurp-o-matic\/config\.mjs org-readme-repo\)\n/);
  const print = (what) => execFileSync(process.execPath, [join(ENGINE, 'config.mjs'), what], { encoding: 'utf8' });
  assert.equal(print('org-readme-repo'), 'zUrp-Astronomics/.github\n');
  assert.equal(print('site'), 'https://zurp-astronomics.github.io\n');
});

// 4 -------------------------------------------------------------------------------------------------
test('4. a malformed configuration is refused, every problem named by its key; a missing one too — never a default', () => {
  const parse = (edit) => {
    const raw = structuredClone(OTHER);
    edit(raw);
    return parseConfig(raw, { root: '/r' });
  };
  assert.equal(parse(() => {}).org, 'Other-Org');
  assert.deepEqual(parse((c) => (c.sheetFields = {})).sheetFields, {}, 'an organisation without fields of its own');
  // The strict mode is the one key with a default: off, the behaviour of before it (publish what is found, report).
  assert.equal(parse(() => {}).strict, false, 'no `strict`: not strict');
  assert.equal(parse((c) => (c.strict = true)).strict, true);
  assert.equal(parse((c) => (c.strict = false)).strict, false);
  assert.equal(readConfig(ROOT).strict, false, 'zUrp Astronomics is not strict');
  // Its artifacts, the files of its root and its interpretation may be left out: none, nothing read, none.
  assert.deepEqual([parse(() => {}).artifacts, parse(() => {}).repoFiles, parse(() => {}).files.interpretation], [{ kinds: {}, select: [] }, [], null]);
  const declared = parse((c) => {
    c.artifacts = { kinds: { crate: { match: '*.crate', fetch: 'download' }, archive: { match: 'src-*.tar.gz', fetch: 'link' } }, select: ['crate'] };
    c.repoFiles = ['CHANGELOG.md', 'docs/NOTICE'];
    c.files.interpretation = 'lib/reading.mjs';
  });
  assert.deepEqual(declared.artifacts, { kinds: { crate: { match: '*.crate', fetch: 'download' }, archive: { match: 'src-*.tar.gz', fetch: 'link' } }, select: ['crate'] });
  assert.deepEqual(declared.repoFiles, ['CHANGELOG.md', 'docs/NOTICE']);
  assert.equal(declared.files.interpretation, join('/r', 'lib', 'reading.mjs'));
  // The README kit's keys may be left out: the engine's own templates (zurp-o-matic/readme-kit/),
  // no grouping of the organisation README of its own, no file of the site read for the kit.
  const KIT_FILES = ['readmeKitTemplates', 'readmeKitSiteTexts', 'readmeKitSections', 'readmeKitPitch'];
  const noKit = parse((c) => {
    delete c.readmeKit;
    for (const k of KIT_FILES) delete c.files[k];
  });
  assert.equal(noKit.readmeKit, null, 'no `readmeKit`: none');
  assert.deepEqual(KIT_FILES.map((k) => noKit.files[k]), [null, null, null, null], 'no `files.readmeKit*`: the engine\'s default, no path guessed');
  for (const k of KIT_FILES) assert.equal(parse((c) => delete c.files[k]).files[k], null, `\`files.${k}\` alone left out`);
  assert.deepEqual(parse((c) => delete c.readmeKit.futureSection).readmeKit, { releasedStatus: 'done', futureSection: null }, 'either key of `readmeKit` may be left out');
  assert.deepEqual(parse(() => {}).readmeKit, { releasedStatus: 'done', futureSection: 'tools' });
  const kinds = (k) => ({ crate: { match: '*.crate', fetch: 'download' }, ...k });
  for (const [edit, error] of [
    [(c) => (c.artifacts = []), /`artifacts`: must be a mapping of kinds, select/],
    [(c) => (c.artifacts = { kinds: kinds() }), /`artifacts\.select`: missing/],
    [(c) => (c.artifacts = { select: [] }), /`artifacts\.kinds`: missing/],
    [(c) => (c.artifacts = { kinds: kinds(), select: ['crate'], order: [] }), /`artifacts\.order`: unknown key \(expected one of: kinds, select\)/],
    [(c) => (c.artifacts = { kinds: ['crate'], select: [] }), /`artifacts\.kinds`: must be a mapping of kinds of artifact/],
    [(c) => (c.artifacts = { kinds: kinds({ Crate: { match: '*.c', fetch: 'link' } }), select: ['crate'] }), /`artifacts\.kinds\.Crate`: not an identifier/],
    [(c) => (c.artifacts = { kinds: kinds({ docs: '*.zip' }), select: ['crate'] }), /`artifacts\.kinds\.docs`: must be a mapping \(match, fetch\)/],
    [(c) => (c.artifacts = { kinds: kinds({ docs: { fetch: 'link' } }), select: ['crate'] }), /`artifacts\.kinds\.docs\.match`: missing/],
    [(c) => (c.artifacts = { kinds: kinds({ docs: { match: 'docs/*.zip', fetch: 'link' } }), select: ['crate'] }), /`artifacts\.kinds\.docs\.match`: "docs\/\*\.zip" is not the name of a file attached to a release/],
    [(c) => (c.artifacts = { kinds: kinds({ docs: { match: '', fetch: 'link' } }), select: ['crate'] }), /`artifacts\.kinds\.docs\.match`: "" is not the name of a file/],
    [(c) => (c.artifacts = { kinds: kinds({ docs: { match: '*.zip' } }), select: ['crate'] }), /`artifacts\.kinds\.docs\.fetch`: missing/],
    [(c) => (c.artifacts = { kinds: kinds({ docs: { match: '*.zip', fetch: 'copy' } }), select: ['crate'] }), /`artifacts\.kinds\.docs\.fetch`: "copy" is not one of download, link/],
    [(c) => (c.artifacts = { kinds: kinds({ docs: { match: '*.zip', fetch: 'link', size: 1 } }), select: ['crate'] }), /`artifacts\.kinds\.docs\.size`: unknown key \(expected one of: match, fetch\)/],
    [(c) => (c.artifacts = { kinds: kinds(), select: 'crate' }), /`artifacts\.select`: must be a list of kinds of `artifacts\.kinds`/],
    [(c) => (c.artifacts = { kinds: kinds(), select: ['wheel'] }), /`artifacts\.select\[0\]`: "wheel" is not a kind of `artifacts\.kinds`/],
    [(c) => (c.artifacts = { kinds: kinds(), select: ['crate', 'crate'] }), /`artifacts\.select\[1\]`: "crate" is listed twice/],
    [(c) => (c.artifacts = { kinds: kinds(), select: [] }), /`artifacts\.select`: must name at least one kind/],
    [(c) => (c.repoFiles = 'LICENSE'), /`repoFiles`: must be a list of paths of a member repository/],
    [(c) => (c.repoFiles = ['/LICENSE']), /`repoFiles\[0\]`: "\/LICENSE" is not a path relative to the root of a member repository/],
    [(c) => (c.repoFiles = ['docs/../LICENSE']), /`repoFiles\[0\]`: "docs\/\.\.\/LICENSE" is not a path relative/],
    [(c) => (c.repoFiles = ['LICENSE', 'LICENSE']), /`repoFiles\[1\]`: "LICENSE" is listed twice/],
    [(c) => (c.files.interpretation = '/abs/reading.mjs'), /`files\.interpretation`: must be a path relative/],
    [(c) => delete c.org, /`org`: missing/],
    [(c) => (c.org = 'Other Org'), /`org`: not the name of a GitHub organisation/],
    [(c) => (c.site = 'http://other-org.github.io'), /`site`: "http:\/\/other-org\.github\.io" is not an https:\/\/ URL/],
    [(c) => (c.orgReadmeRepo = 'Other-Org/.github'), /`orgReadmeRepo`: not the name of a repository/],
    [(c) => (c.members.assets = 'a/b'), /`members\.assets`: must be one name/],
    [(c) => (c.members.sheet = '..'), /`members\.sheet`: must be one name/],
    [(c) => (c.members.extra = 'x'), /`members\.extra`: unknown key/],
    [(c) => (c.colour = 'red'), /`colour`: unknown key/],
    [(c) => delete c.vocabulary.statuses, /`vocabulary\.statuses`: missing/],
    [(c) => (c.vocabulary.sections = []), /`vocabulary\.sections`: must be a non-empty list/],
    [(c) => (c.vocabulary.sections = ['Tools']), /`vocabulary\.sections\[0\]`: "Tools" is not an identifier/],
    [(c) => (c.vocabulary.installTab = 'howto'), /`vocabulary\.installTab`: unknown key \(expected one of: sections, statuses, manualTabs\)/],
    [(c) => (c.vocabulary.manualLangs = ['en']), /`vocabulary\.manualLangs`: unknown key/],
    [(c) => (c.readmeKit.releasedStatus = 'released'), /`readmeKit\.releasedStatus`: "released" is not one of `vocabulary\.statuses`/],
    [(c) => (c.readmeKit.futureSection = 'future'), /`readmeKit\.futureSection`: "future" is not one of `vocabulary\.sections`/],
    [(c) => (c.files.simulator = '/abs'), /`files\.simulator`: must be a path relative/],
    [(c) => (c.readmeKit = 'done'), /`readmeKit` must be a mapping of releasedStatus, futureSection/],
    [(c) => (c.files.readmeKitPitch = '/abs/pitch.md'), /`files\.readmeKitPitch`: must be a path relative/],
    [(c) => delete c.sheetFields, /`sheetFields`: missing/],
    [(c) => (c.sheetFields = ['pages']), /`sheetFields`: must be a mapping of field names to their declaration/],
    [(c) => (c.sheetFields.Pages = { type: 'number' }), /`sheetFields\.Pages`: not a field name/],
    [(c) => (c.sheetFields.pages = 'number'), /`sheetFields\.pages`: must be a mapping \(type: text \| number \| list \| opaque\)/],
    [(c) => (c.sheetFields.pages = { type: 'date' }), /`sheetFields\.pages\.type`: "date" is not one of text, number, list, opaque/],
    [(c) => (c.sheetFields.pages.min = 1), /`sheetFields\.pages\.min`: unknown key for a number/],
    [(c) => (c.sheetFields.pages.optional = 'yes'), /`sheetFields\.pages\.optional`: must be true or false/],
    [(c) => delete c.sheetFields.tags.items, /`sheetFields\.tags\.items`: missing/],
    [(c) => (c.sheetFields.tags.items = { type: 'text', optional: true }), /`sheetFields\.tags\.items\.optional`: unknown key for a text/],
    [(c) => (c.sheetFields.caseNumber.pattern = '('), /`sheetFields\.caseNumber\.pattern`: "\(" is not a regular expression/],
    [(c) => (c.sheetFields.caseNumber.means = ''), /`sheetFields\.caseNumber\.means`: must be a non-empty text/],
    [(c) => (c.routes = { manualImage: '/{slug}/manual/{image}' }), /`routes`: unknown key/],
    [(c) => delete c.reservedSlugs, /`reservedSlugs`: missing/],
    [(c) => (c.reservedSlugs = 'shop'), /`reservedSlugs`: must be a list of slugs/],
    [(c) => (c.reservedSlugs = ['Shop']), /`reservedSlugs\[0\]`: "Shop" is not a slug/],
    [(c) => (c.reservedSlugs = ['shop', 'shop']), /`reservedSlugs\[1\]`: "shop" is listed twice/],
    [(c) => delete c.files.dist, /`files\.dist`: missing/],
    [(c) => (c.strict = 'yes'), /`strict`: must be true \(a problem of what the build read fails the build; the comparison with the last deployment is only reported\) or false/],
  ]) {
    assert.throws(() => parse(edit), error, edit.toString());
  }
  assert.throws(() => parse((c) => (delete c.org, (c.site = 'x'))), /`org`: missing; `site`: "x" is not an https:\/\/ URL/, 'every problem, in one message');
  assert.throws(() => parseConfig(null, { root: '/r' }), /zurp-o-matic: \/r\/zurp-o-matic\.yml: the file must be a mapping/);
  const empty = mkdtempSync(join(tmpdir(), 'zurp-noconfig-'));
  assert.throws(() => readConfig(empty), /zurp-o-matic: no configuration at .*zurp-o-matic\.yml/);
  writeFileSync(join(empty, CONFIG_FILE), 'org: [');
  assert.throws(() => readConfig(empty), /zurp-o-matic: .*zurp-o-matic\.yml: not valid YAML/);
  rmSync(empty, { recursive: true, force: true });
});

// 5 -------------------------------------------------------------------------------------------------
test('5. the code of the engine writes none of the organisation’s values (they are its configuration’s), and names no file of the site (the configuration names those)', () => {
  const config = readConfig(ROOT);
  const host = new URL(config.site).host;
  // Each value as a written string of the code (comments left out): the distinctive ones anywhere in
  // a string, the identifiers (and the name `.github`, which api.github.com holds) as a whole string.
  // `members.manual` alone (`manual`) is left out: it is also the name of the snapshot's own folder
  // of manual images (.zurp-catalog/manual/); `9_Assets/manual` is looked for.
  const inside = [
    config.org,
    host,
    config.site,
    config.orgReadmeRepo,
    config.members.assets,
    config.members.sheet.split('/').pop(),
    config.members.sheet,
    config.members.manual,
    relative(ROOT, config.files.simulator),
    // What it reads of its members beside their sheet: the patterns of its artifacts, the files of their root.
    ...Object.values(config.artifacts.kinds).map((k) => k.match),
    ...config.repoFiles,
  ];
  // The organisation's own fields of a sheet are its values too: the engine never names them, as a
  // string or as a property (`p.tagline`, `p['tagline']`).
  const own = Object.keys(config.sheetFields);
  assert.ok(own.includes('tagline') && own.includes('accent'), 'the fields of the site are read');
  // A kind of artifact that is also the name of an encoding of Node (`hex`: digest('hex')) is left out
  // as a whole string; its pattern (`*.hex`) is looked for.
  const kinds = Object.keys(config.artifacts.kinds).filter((k) => !Buffer.isEncoding(k));
  const whole = [config.orgReadmeRepo.split('/')[1], ...config.vocabulary.sections, ...config.vocabulary.statuses, ...config.vocabulary.manualTabs, ...kinds, ...own];
  assert.ok(inside.includes('manifest.json') && whole.includes('bench') && !whole.includes('hex'), 'the kinds of artifact of the site are read');
  // The site's own files and folders, which the engine never reads on its own (astro.config.mjs by a
  // regex was the last one).
  inside.push('astro.config', 'src/', 'scripts/', 'content/', 'package.json');
  const found = [];
  for (const file of codeOf(ENGINE)) {
    const text = withoutComments(readFileSync(file, 'utf8'));
    for (const [literal] of text.matchAll(/'[^'\n]*'|"[^"\n]*"|`[^`]*`/g)) {
      const inner = literal.slice(1, -1);
      for (const v of inside) if (inner.toLowerCase().includes(v.toLowerCase())) found.push(`${relative(ROOT, file)}: ${literal} (${v})`);
      for (const v of whole) if (inner === v) found.push(`${relative(ROOT, file)}: ${literal} (${v})`);
    }
    for (const name of own) {
      for (const [access] of text.matchAll(new RegExp(`[\\w$]*\\??\\.${name}\\b|\\[\\s*['"\`]${name}['"\`]\\s*\\]`, 'g'))) found.push(`${relative(ROOT, file)}: ${access}`);
    }
  }
  // The one access by such a name is not a product's: the README kit shows the tagline of the site
  // (content/site.yml, read through `files.readmeKitSiteTexts`), a text of the site, not a field.
  assert.deepEqual(found, ['zurp-o-matic/readme-kit.mjs: site.tagline'], 'a value of the organisation written in the engine');
});

test('5b. the code of the engine names no route of the site: no path of a page or a file the README kit cites, no route of the configuration, no reserved slug — they are the organisation\'s', () => {
  const config = readConfig(ROOT);
  // The paths of the site the kit's templates write after {{{siteUrl}}}, their fixed parts (between
  // the markers and the placeholders) that name something: `/brand/posters/`, `/software.svg`…
  const parts = new Set();
  const templates = readdirSync(config.files.readmeKitTemplates).filter((f) => f.endsWith('.md'));
  for (const f of templates) {
    for (const [, path] of readFileSync(join(config.files.readmeKitTemplates, f), 'utf8').matchAll(/\{\{\{siteUrl\}\}\}(\/[^\s"'`()[\]]*)/g)) {
      for (const part of path.split(/\{\{[^}]*\}\}\}?|<[A-Za-z][\w-]*>/)) if (part.includes('/') && /[a-z]/i.test(part)) parts.add(part);
    }
  }
  for (const p of ['/brand/posters/', '/brand/status/', '/brand/badges/', '/brand/avatar.png', '/brand/signature.png']) assert.ok(parts.has(p), `${p}: a path of the site, read from the templates`);
  assert.deepEqual(config.reservedSlugs, ['brand'], 'the slug zUrp Astronomics reserves');
  const found = [];
  for (const file of codeOf(ENGINE)) {
    const text = withoutComments(readFileSync(file, 'utf8'));
    const where = relative(ROOT, file);
    // A reserved slug: nowhere in the code, a string or not.
    for (const slug of config.reservedSlugs) if (new RegExp(`\\b${slug}\\b`, 'i').test(text)) found.push(`${where}: ${slug}`);
    for (const [literal] of text.matchAll(/'[^'\n]*'|"[^"\n]*"|`[^`]*`/g)) {
      for (const part of parts) if (literal.toLowerCase().includes(part.toLowerCase())) found.push(`${where}: ${literal} (${part})`);
    }
  }
  assert.deepEqual(found, [], 'a route of the site, or a reserved slug, written in the engine');
});

// 5c ------------------------------------------------------------------------------------------------
/**
 * The formats and files of zUrp Astronomics' domain (its hardware: ESP Web Tools, the STM32 .hex, the
 * Raspberry Pi .img.xz, the web bench, LICENSE-HARDWARE), as the code of an engine may not name them.
 * ESP at the start of a word or of a camelCase segment (`ESP_MANIFEST`, `espId`, `isEspManifest`,
 * 'ESP32'), never inside a word (`withoutCodeSpans`, `response`); the others anywhere, case aside.
 */
const FORMATS = [
  ['ESP', /(?<![A-Za-z])[Ee][Ss][Pp]|Esp|ESP/],
  ['manifest.json', /manifest\.json/i],
  ['bench', /bench/i],
  ['.hex', /\.hex/i],
  ['.img.xz', /\.img\.xz/i],
  ['LICENSE-HARDWARE', /LICENSE-HARDWARE/i],
];

/** Each line of the code of `dir` (comments left out) naming one of FORMATS: `<file>:<line>: <format> in <text>`. */
function formatProblems(dir) {
  const found = [];
  for (const file of codeOf(dir)) {
    withoutComments(readFileSync(file, 'utf8')).split('\n').forEach((line, i) => {
      for (const [format, re] of FORMATS) if (re.test(line)) found.push(`${relative(dir, file).split(sep).join('/')}:${i + 1}: ${format} in ${line.trim()}`);
    });
  }
  return found;
}

test('5c. the code of the engine names no format nor file of zUrp Astronomics\' domain — ESP, manifest.json, a bench, .hex, .img.xz, LICENSE-HARDWARE: the organisation declares its artifacts and files (zurp-o-matic.yml), its site interprets them', () => {
  assert.deepEqual(formatProblems(ENGINE), [], 'a format of the organisation named in the engine');
  // The same check on an engine written for the occasion: it catches each name, and only those.
  const dir = mkdtempSync(join(tmpdir(), 'zurp-formats-'));
  writeFileSync(join(dir, 'caught.mjs'), [
    "export const ESP_MANIFEST = 'x';",
    'export const espId = 1;',
    'export const isEspManifest = () => true;',
    "export const chips = ['ESP32'];",
    "export const name = 'manifest.json';",
    "export const suffix = '_bench.html';",
    "export const BenchId = 2;",
    "export const linked = (n) => n.endsWith('.hex') || n.endsWith('.img.xz');",
    "export const licence = 'LICENSE-HARDWARE';",
  ].join('\n'));
  writeFileSync(join(dir, 'clean.mjs'), [
    '// ESP, manifest.json, a bench, .hex: in a comment, history of the engine',
    '/* ESP Web Tools */',
    'export function withoutCodeSpans(t) { return t; }',
    "export const response = 'respond';",
    "export const digest = (h) => h.digest('hex');",
  ].join('\n'));
  assert.deepEqual(formatProblems(dir).map((f) => f.split(' in ')[0]), [
    'caught.mjs:1: ESP',
    'caught.mjs:2: ESP',
    'caught.mjs:3: ESP',
    'caught.mjs:4: ESP',
    'caught.mjs:5: manifest.json',
    'caught.mjs:6: bench',
    'caught.mjs:7: bench',
    'caught.mjs:8: .hex',
    'caught.mjs:8: .img.xz',
    'caught.mjs:9: LICENSE-HARDWARE',
  ], 'nothing of clean.mjs: comments, and words that hold the letters');
  rmSync(dir, { recursive: true, force: true });
});

// 6 -------------------------------------------------------------------------------------------------
test('6. an organisation’s own fields (its `sheetFields`): a number, a list and a text of a pattern reach the product with their type, read and in the snapshot; a wrong type skips the product, naming the field; a field of zUrp Astronomics is unknown to it', async () => {
  const root = otherRoot();
  const write = (path, content) => {
    mkdirSync(dirname(join(root, path)), { recursive: true });
    writeFileSync(join(root, path), content);
  };
  const repo = (name, fields) => {
    write(`sim/repos/${name}/Assets/card.yml`, sheetOf({ name, ...fields }));
    write(`sim/repos/${name}/Assets/pic.png`, PNG);
  };
  repo('Tagged', { pages: 3.5, tags: [' red ', 'blue'] });
  repo('Pages', { pages: '12' });
  repo('Tags', { tags: 'red' });
  repo('Empty', { tags: [] });
  repo('Case', { caseNumber: 'ZE-42' });
  repo('Missing', { pages: undefined });
  // The fields of zUrp Astronomics' sheets are none of this organisation's: unknown here.
  repo('Slogan', { slogan: 'Widget all the things', tagline: 'A widget.' });
  const config = readConfig(root);
  const { products, problems } = await readRepoProducts(simulatorBackend(config.files.simulator, { org: config.org }), { config });
  const skipped = kindByRepo(problems, 'product-skipped');
  const by = Object.fromEntries(products.map((p) => [p.slug, p]));
  assert.deepEqual(Object.keys(by).sort(), ['tagged', 'widget']);
  assert.deepEqual([by.tagged.pages, by.tagged.tags, by.tagged.caseNumber], [3.5, ['red', 'blue'], 'ZE-0042'], 'the number as a number, the list as a list of trimmed texts');
  assert.deepEqual([by.widget.pages, 'tags' in by.widget], [12, false], 'an optional field left out is absent');
  assert.deepEqual(
    Object.fromEntries(skipped.map((s) => [s.repo, s.problems])),
    {
      Case: ['repository Case (Assets/card.yml): field `caseNumber`: "ZE-42" is not a case number ZE-nnnn'],
      Empty: ['repository Empty (Assets/card.yml): field `tags`: must hold at least one item'],
      Gadget: ['repository Gadget (Assets/card.yml): field `status`: "wip" is not one of: draft, done'],
      Missing: ['repository Missing (Assets/card.yml): field `pages`: missing'],
      Pages: ['repository Pages (Assets/card.yml): field `pages`: "12" is not a number'],
      Slogan: ['repository Slogan (Assets/card.yml): field `slogan`: unknown field', 'repository Slogan (Assets/card.yml): field `tagline`: unknown field'],
      Tags: ['repository Tags (Assets/card.yml): field `tags`: must be a list'],
    },
    'each problem names the repository, the sheet and the field',
  );

  // The snapshot keeps them with their type, and is read back against this organisation's schema.
  await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' } });
  const written = JSON.parse(readFileSync(join(root, '.zurp-catalog', 'remote.json'), 'utf8'));
  const tagged = written.products.find((p) => p.slug === 'tagged');
  assert.deepEqual([tagged.pages, tagged.tags, tagged.caseNumber], [3.5, ['red', 'blue'], 'ZE-0042']);
  const built = await loadBuiltCatalog({ root });
  assert.deepEqual(built.products.find((p) => p.slug === 'tagged').tags, ['red', 'blue']);
  rmSync(root, { recursive: true, force: true });
});

// 7 -------------------------------------------------------------------------------------------------
test('7. an organisation’s field that redeclares one of the engine’s — of its base, or deduced — is the organisation’s error: the build fails, naming the field', async () => {
  for (const [field, error] of [
    ['name', /`sheetFields\.name`: a field of the engine's base \(name, section, status, poster\)/],
    ['poster', /`sheetFields\.poster`: a field of the engine's base/],
    ['status', /`sheetFields\.status`: a field of the engine's base/],
    ['slug', /`sheetFields\.slug`: a field the engine deduces \(the slug is the repository name in lower case\)/],
    ['release', /`sheetFields\.release`: a field the engine deduces/],
    ['manual', /`sheetFields\.manual`: a field the engine deduces/],
    ['version', /`sheetFields\.version`: a field the engine deduces/],
    ['artifacts', /`sheetFields\.artifacts`: a field the engine deduces \(the artifacts are read from the files attached to a release\)/],
    ['repoFiles', /`sheetFields\.repoFiles`: a field the engine deduces/],
  ]) {
    const raw = structuredClone(OTHER);
    raw.sheetFields[field] = { type: 'text' };
    assert.throws(() => parseConfig(raw, { root: '/r' }), error, field);
    // Through the chain of the build: its read of the catalog fails, before any product is read.
    const root = otherRoot();
    writeFileSync(join(root, CONFIG_FILE), yaml.dump(raw));
    await assert.rejects(readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' } }), error, field);
    rmSync(root, { recursive: true, force: true });
  }
  // What an install or a hardware licence is belongs to an organisation (zUrp Astronomics' site
  // interprets them, src/lib/catalog-interpretation.mjs): another may declare them as its own fields.
  const raw = structuredClone(OTHER);
  raw.sheetFields.hardwareLicense = { type: 'text', optional: true };
  raw.sheetFields.install = { type: 'text', optional: true };
  assert.deepEqual(Object.keys(parseConfig(raw, { root: '/r' }).sheetFields).slice(-2), ['hardwareLicense', 'install'], 'no longer refused: no field of the engine');
  const root = otherRoot();
  writeFileSync(join(root, CONFIG_FILE), yaml.dump(raw));
  writeFileSync(join(root, 'sim', 'repos', 'Widget', 'Assets', 'card.yml'), sheetOf({ hardwareLicense: 'CERN-OHL-S-2.0', install: 'pip install widget' }));
  const { snapshot } = await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' } });
  const widget = snapshot.products.find((p) => p.slug === 'widget');
  assert.deepEqual([widget.hardwareLicense, widget.install], ['CERN-OHL-S-2.0', 'pip install widget'], 'the sheet\'s, read as the organisation declares them');
  rmSync(root, { recursive: true, force: true });
});

// 7b ------------------------------------------------------------------------------------------------
/**
 * The other organisation with two opaque fields — `spec`, required, and `extra`, optional —, and
 * `fields` (more of its own, declared after them) and, in its simulator, one repository per sheet
 * of `sheets` (its YAML as written), nothing else.
 */
function opaqueRoot(sheets, fields = {}) {
  const raw = structuredClone(OTHER);
  raw.sheetFields.spec = { type: 'opaque' };
  raw.sheetFields.extra = { type: 'opaque', optional: true };
  Object.assign(raw.sheetFields, fields);
  const root = otherRoot();
  writeFileSync(join(root, CONFIG_FILE), yaml.dump(raw));
  rmSync(join(root, 'sim', 'repos'), { recursive: true, force: true });
  for (const [name, sheet] of Object.entries(sheets)) {
    mkdirSync(join(root, 'sim', 'repos', name, 'Assets'), { recursive: true });
    writeFileSync(join(root, 'sim', 'repos', name, 'Assets', 'card.yml'), sheet);
    writeFileSync(join(root, 'sim', 'repos', name, 'Assets', 'pic.png'), PNG);
  }
  return root;
}
/** The sheet of the other organisation, as written, with `more` (YAML lines) after its fields. */
const opaqueSheet = (name, more) => `name: ${name}\nsection: tools\nstatus: draft\nposter: pic.png\npages: 12\ncaseNumber: ZE-0042\n${more}\n`;

test('7b. an opaque field (`type: opaque`) is declared like the others; its value reaches the product as the sheet writes it — a mapping, a list of mappings, a text, a number, a boolean —, nothing of it checked; absent or null, it is left out when optional and skips the product, naming it, when required', async () => {
  // The declaration: required or optional, no other key; never the items of a list.
  const raw = structuredClone(OTHER);
  raw.sheetFields.measurements = { type: 'opaque' };
  raw.sheetFields.fileStatus = { type: 'opaque', optional: true };
  assert.deepEqual(
    Object.fromEntries(Object.entries(parseConfig(raw, { root: '/r' }).sheetFields).slice(-2)),
    { measurements: { type: 'opaque', optional: false }, fileStatus: { type: 'opaque', optional: true } },
  );
  for (const [edit, error] of [
    [(c) => (c.sheetFields.fileStatus.shape = 'list'), /`sheetFields\.fileStatus\.shape`: unknown key for an opaque \(expected one of: type, optional\)/],
    [(c) => (c.sheetFields.measurements.items = { type: 'text' }), /`sheetFields\.measurements\.items`: unknown key for an opaque/],
    [(c) => (c.sheetFields.measurements = { type: 'list', items: { type: 'opaque' } }), /`sheetFields\.measurements\.items\.type`: an opaque value is passed on whole, never as the items of a list/],
  ]) {
    const c = structuredClone(raw);
    edit(c);
    assert.throws(() => parseConfig(c, { root: '/r' }), error, edit.toString());
  }

  // The values, as written: whatever their shape, the engine passes them on.
  const root = opaqueRoot({
    Nested: opaqueSheet('Nested', 'spec:\n  conditions: { voltage: 3.3, bench: [1, { ok: true, note: null }] }\n  results: []\nextra:\n  - { state: done, text: Flashed }\n  - { state: todo, text: "  Calibrate  " }'),
    Text: opaqueSheet('Text', 'spec: "  pip install widget  "'),
    Number: opaqueSheet('Number', 'spec: 42\nextra: 0'),
    Boolean: opaqueSheet('Boolean', 'spec: false'),
    // What a site would call wrong (a text where it reads a list, a number where it reads a command): the engine does not.
    Wrong: opaqueSheet('Wrong', 'spec: 42\nextra: done'),
    Absent: opaqueSheet('Absent', 'spec: { a: 1 }'),
    Unset: opaqueSheet('Unset', 'spec: { a: 1 }\nextra: null'),
    Missing: opaqueSheet('Missing', 'extra: { a: 1 }'),
    Empty: opaqueSheet('Empty', 'spec: ~'),
    // An unquoted .inf: its text, as written, never a number the snapshot (JSON) cannot carry (7d).
    Infinite: opaqueSheet('Infinite', 'spec: { a: [1, .inf] }'),
  });
  const config = readConfig(root);
  const { products, problems } = await readRepoProducts(simulatorBackend(config.files.simulator, { org: config.org }), { config });
  const by = Object.fromEntries(products.map((p) => [p.slug, p]));
  assert.deepEqual(Object.keys(by).sort(), ['absent', 'boolean', 'infinite', 'nested', 'number', 'text', 'unset', 'wrong']);
  assert.deepEqual(
    [by.nested.spec, by.nested.extra],
    [
      { conditions: { voltage: 3.3, bench: [1, { ok: true, note: null }] }, results: [] },
      [{ state: 'done', text: 'Flashed' }, { state: 'todo', text: '  Calibrate  ' }],
    ],
    'a mapping and a list of mappings, as written, null inside them kept',
  );
  assert.deepEqual([by.text.spec, by.number.spec, by.number.extra, by.boolean.spec], ['  pip install widget  ', 42, 0, false], 'a text untrimmed, a number, zero, false');
  assert.deepEqual([by.wrong.spec, by.wrong.extra], [42, 'done']);
  assert.deepEqual(by.infinite.spec, { a: [1, '.inf'] }, 'an unquoted .inf: the text written, its product published');
  assert.ok(!('extra' in by.absent) && !('extra' in by.unset), 'an optional opaque field absent or null is left out of the product');
  assert.deepEqual(
    Object.fromEntries(kindByRepo(problems, 'product-skipped').map((s) => [s.repo, s.problems])),
    {
      Empty: ['repository Empty (Assets/card.yml): field `spec`: is empty (null)'],
      Missing: ['repository Missing (Assets/card.yml): field `spec`: missing'],
    },
    'a required opaque field absent or null skips its product, naming the field',
  );
  assert.deepEqual(
    problems.filter((p) => !['Empty', 'Missing'].includes(p.repo)),
    [],
    'no problem of the engine for the values it passes on, the « wrong » ones included',
  );
  assert.deepEqual(problems.find((p) => p.repo === 'Missing').field, 'spec');

  // The snapshot keeps them as read, and is read back against this organisation's schema.
  await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' } });
  const built = await loadBuiltCatalog({ root });
  for (const slug of Object.keys(by)) {
    const { posterBytes, artifactFiles, manualFiles, ...read } = by[slug];
    assert.deepEqual(built.products.find((p) => p.slug === slug), read, `${slug}: the same product read and in the snapshot`);
  }
  rmSync(root, { recursive: true, force: true });
});

test('7c. a sheet is read as written, without YAML\'s timestamps: an unquoted date or timestamp in an opaque field is its text, the same in the catalog read and in the snapshot read back (remote.json, what the README kit and the checks read)', async () => {
  const root = opaqueRoot({
    Dated: opaqueSheet('Dated', 'spec:\n  conditions:\n    date: 2026-11-20\n    at: 2026-11-20T08:30:00Z\n    spaced: 2026-11-20 08:30:00.5 +02:00\n  values: [2026-11-29, 3.3]'),
  });
  const config = readConfig(root);
  const { products } = await readRepoProducts(simulatorBackend(config.files.simulator, { org: config.org }), { config });
  const expected = { conditions: { date: '2026-11-20', at: '2026-11-20T08:30:00Z', spaced: '2026-11-20 08:30:00.5 +02:00' }, values: ['2026-11-29', 3.3] };
  assert.deepEqual(products.map((p) => p.spec), [expected], 'read: the texts as written, no Date');
  const { snapshot } = await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' } });
  const built = await loadBuiltCatalog({ root });
  assert.deepEqual(built.products.map((p) => p.spec), [expected], 'the snapshot read back (remote.json): the same');
  assert.deepEqual(built.products.map((p) => p.spec), snapshot.products.map((p) => p.spec), 'the snapshot of the build and the one read back: the same');
  assert.equal(built.products[0].spec.conditions.date, '2026-11-20');
  rmSync(root, { recursive: true, force: true });
});

// 7d ------------------------------------------------------------------------------------------------
/** Each place in `value` of a number that is not finite (`a.b[2]: Infinity`), none when there is none. */
function nonFinite(value, path = '') {
  if (typeof value === 'number') return Number.isFinite(value) ? [] : [`${path}: ${value}`];
  if (value === null || typeof value !== 'object' || Buffer.isBuffer(value)) return [];
  return Object.entries(value).flatMap(([k, v]) => nonFinite(v, Array.isArray(value) ? `${path}[${k}]` : path ? `${path}.${k}` : k));
}

test('7d. a sheet is read without YAML\'s numbers that are not finite: an unquoted .inf, -.inf or .nan, in any case, is its text — in an opaque field at any depth, passed on and its product published, the same in the snapshot read back; in a text field, that text; in a number field, a text where a number is due, its product skipped naming the field —, and no number that is not finite reaches the catalog or its snapshot; the other numbers and the dates are read as before', async () => {
  const intact = 'spec:\n  numbers: [1e3, 0x1F, -0, 3.3, -0.0, 1.5e-3, 0o17, +12, .5]\n  date: 2026-11-20';
  const root = opaqueRoot(
    {
      Opaque: opaqueSheet(
        'Opaque',
        'spec:\n  value: .inf\n  low: -.inf\n  high: +.inf\n  reference: { value: .nan }\n  cases: [.Inf, .INF, .NaN, .NAN, -.INF, { deep: [[-.Inf, 1]] }]\n  quoted: ".inf"\nextra:\n  <<: { merged: .nan }\n  own: 2',
      ),
      Intact: opaqueSheet('Intact', intact),
      Labelled: opaqueSheet('Labelled', 'spec: 1\nlabel: .inf'),
      Pages: 'name: Pages\nsection: tools\nstatus: draft\nposter: pic.png\npages: .inf\ncaseNumber: ZE-0042\nspec: 1\n',
      Readings: opaqueSheet('Readings', 'spec: 1\nreadings: [1, .nan]'),
    },
    { label: { type: 'text', optional: true }, readings: { type: 'list', items: { type: 'number' }, optional: true } },
  );
  const config = readConfig(root);
  const { products, problems } = await readRepoProducts(simulatorBackend(config.files.simulator, { org: config.org }), { config });
  const by = Object.fromEntries(products.map((p) => [p.slug, p]));
  assert.deepEqual(Object.keys(by).sort(), ['intact', 'labelled', 'opaque']);

  // Opaque: each the text written at its place, its case kept; a quoted one the same text.
  assert.deepEqual(
    [by.opaque.spec, by.opaque.extra],
    [
      { value: '.inf', low: '-.inf', high: '+.inf', reference: { value: '.nan' }, cases: ['.Inf', '.INF', '.NaN', '.NAN', '-.INF', { deep: [['-.Inf', 1]] }], quoted: '.inf' },
      { merged: '.nan', own: 2 },
    ],
    'an opaque value: the texts as written, at any depth, a merge key\'s included',
  );
  // Text: the text written.
  assert.equal(by.labelled.label, '.inf', 'a text field written .inf: that text');
  // Number: a text, refused as any text, the field named.
  assert.deepEqual(
    Object.fromEntries(kindByRepo(problems, 'product-skipped').map((s) => [s.repo, s.problems])),
    {
      Pages: ['repository Pages (Assets/card.yml): field `pages`: ".inf" is not a number'],
      Readings: ['repository Readings (Assets/card.yml): field `readings[1]`: ".nan" is not a number'],
    },
    'a number field written .inf or .nan skips its product, naming the field',
  );
  assert.deepEqual(problems.filter((p) => !['Pages', 'Readings'].includes(p.repo)), [], 'no problem for the texts an opaque or a text field passes on');
  assert.deepEqual([problems.find((p) => p.repo === 'Pages').field, problems.find((p) => p.repo === 'Readings').field], ['pages', 'readings[1]']);

  // The rest as before: the numbers as YAML's core schema reads them (-0 an integer zero, -0.0 a
  // negative zero), the date its text (7c).
  assert.deepStrictEqual(by.intact.spec, { numbers: [1000, 31, 0, 3.3, -0, 0.0015, 15, 12, 0.5], date: '2026-11-20' });
  assert.deepStrictEqual(by.intact.spec.numbers, yaml.load(intact, { schema: yaml.CORE_SCHEMA }).spec.numbers, 'the numbers: as the core schema of YAML reads them');

  // Nothing that is not finite in the catalog read, in the snapshot of the build, in the one read back.
  const { snapshot } = await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' } });
  const built = await loadBuiltCatalog({ root });
  assert.deepEqual(nonFinite(products), [], 'the catalog read');
  assert.deepEqual(nonFinite(snapshot.products), [], 'the snapshot of the build');
  assert.deepEqual(nonFinite(built.products), [], 'the snapshot read back (remote.json)');
  assert.deepEqual(built.products.map((p) => p.slug).sort(), ['intact', 'labelled', 'opaque'], 'every product read is in the snapshot');
  // The same values read and in the snapshot read back: JSON's (a negative zero is 0 there, as before).
  for (const product of products) {
    const { posterBytes, artifactFiles, manualFiles, ...read } = product;
    assert.deepEqual(built.products.find((p) => p.slug === product.slug), JSON.parse(JSON.stringify(read)), `${product.slug}: the same product read and in the snapshot`);
  }
  assert.deepEqual(built.products.find((p) => p.slug === 'opaque').spec, by.opaque.spec, 'the texts, the same in the snapshot');
  rmSync(root, { recursive: true, force: true });
});

// 5d ------------------------------------------------------------------------------------------------
/**
 * The languages looked for in the engine: those the site shows (src/lib/manual.mjs) and a few more —
 * a language is never named, whichever it is.
 */
const LANGUAGES = [...MANUAL_LANGS_SHOWN, 'es', 'de', 'it', 'pt', 'nl', 'ja', 'zh', 'ru'];
/**
 * Each line of the code of `dir` (comments left out) naming a language of a manual — one of
 * LANGUAGES or a tag with its region (`pt-BR`) as a whole string —, or a list of them (`MANUAL_LANGS`,
 * `LANGS`): `<file>:<line>: <text>`. The locale given to `localeCompare` is no language of a manual:
 * the sort of a section's products (catalog/assemble.mjs) is out of this rule.
 */
function languageProblems(dir) {
  const found = [];
  for (const file of codeOf(dir)) {
    withoutComments(readFileSync(file, 'utf8')).split('\n').forEach((line, i) => {
      const named = [...line.matchAll(/(['"`])([a-z]{2,3}(?:-[A-Z]{2})?)\1/g)].filter(
        (m) => (LANGUAGES.includes(m[2]) || m[2].includes('-')) && !/localeCompare\([^)]*$/.test(line.slice(0, m.index)),
      );
      if (named.length || /\b[A-Z_]*LANGS\b/.test(line)) found.push(`${relative(dir, file).split(sep).join('/')}:${i + 1}: ${line.trim()}`);
    });
  }
  return found;
}

test('5d. the code of the engine names no language of a manual and holds no list of them: it delivers every language read, the site chooses the one it shows (src/lib/manual.mjs)', () => {
  assert.deepEqual(languageProblems(ENGINE), [], 'a language named in the engine');
  const config = readConfig(ROOT);
  assert.ok(![...Object.keys(config), ...Object.keys(config.vocabulary)].some((k) => /lang/i.test(k)), 'no key of the configuration for the languages');
  // The same check on an engine written for the occasion: it catches a language and a list, and
  // leaves a locale of a sort, a comment and the words of the code alone.
  const dir = mkdtempSync(join(tmpdir(), 'zurp-langs-'));
  writeFileSync(join(dir, 'caught.mjs'), ["export const first = 'en';", 'export const MANUAL_LANGS = [];', 'export const shown = (f) => f.lang === "fr";', "export const region = 'pt-BR';"].join('\n'));
  writeFileSync(join(dir, 'clean.mjs'), [
    "// 'en' then 'fr': in a comment, history of the engine",
    "export const sort = (a, b) => a.name.localeCompare(b.name, 'en', { sensitivity: 'base' });",
    "export const ext = '.md';",
    "export const KIND = 'manual-left-out';",
    "export const formats = new Set(['png', 'jpeg']), digest = (h) => h.digest('hex');",
  ].join('\n'));
  assert.deepEqual(languageProblems(dir).map((f) => f.split(': ')[0]), ['caught.mjs:1', 'caught.mjs:2', 'caught.mjs:3', 'caught.mjs:4'], 'nothing of clean.mjs');
  rmSync(dir, { recursive: true, force: true });
});

// 8 -------------------------------------------------------------------------------------------------
test('8. the snapshot carries its contract version and is checked when read back: another version, none, or a product off the organisation’s schema is refused — rebuild', async () => {
  const root = otherRoot();
  await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' } });
  const file = join(root, '.zurp-catalog', 'remote.json');
  const snapshot = JSON.parse(readFileSync(file, 'utf8'));
  assert.equal(snapshot.contract, SNAPSHOT_CONTRACT);
  const config = readConfig(root);
  assert.deepEqual(readSnapshot(file, config).products.map((p) => p.slug), ['widget'], 'the snapshot it wrote is read');
  const edited = (edit) => {
    const s = structuredClone(snapshot);
    edit(s);
    const f = join(root, 'edited.json');
    writeFileSync(f, JSON.stringify(s));
    return f;
  };
  for (const [edit, error] of [
    [(s) => delete s.contract, /: a catalog snapshot without a contract version, this engine reads contract 6 only — rebuild/],
    [(s) => (s.contract = SNAPSHOT_CONTRACT - 1), /: a catalog snapshot of contract 5, this engine reads contract 6 only — rebuild/],
    [(s) => (s.contract = SNAPSHOT_CONTRACT + 1), /: a catalog snapshot of contract 7, this engine reads contract 6 only — rebuild/],
    [(s) => (s.contract = '6'), /: a catalog snapshot of contract "6", this engine reads contract 6 only — rebuild/],
    // A snapshot of contract 5 (one file per tab, chosen by the engine, `en` before `fr`) is no snapshot of this one.
    [(s) => ((s.contract = 5), (s.products[0].manual.tabs = s.products[0].manual.tabs.map(({ id, files: [f] }) => ({ id, ...f })))), /: a catalog snapshot of contract 5, this engine reads contract 6 only — rebuild/],
    // A snapshot of contract 2 (the manual rendered as HTML by the engine) is no snapshot of this one.
    [(s) => ((s.contract = 2), (s.products[0].manual.tabs[0] = { id: 'intro', lang: 'en', file: 'Assets/docs/intro.en.md', html: '<h2>Intro</h2>' })), /contract 2, this engine reads contract 6 only/],
    // Nor one of contract 3 (its five lists, before the one list of problems).
    [(s) => ((s.contract = 3), delete s.problems, delete s.comparison, Object.assign(s, { skipped: [], ignoredReleases: [], installRejected: [], benchProblems: [], manualProblems: [] })), /contract 3, this engine reads contract 6 only/],
    // Nor one of contract 4 (an install and a hardware licence of the engine's, before the artifacts and the files of the root).
    [(s) => ((s.contract = 4), delete s.products[0].artifacts, delete s.products[0].repoFiles, Object.assign(s.products[0], { install: null, hardwareLicense: null })), /contract 4, this engine reads contract 6 only/],
    // The artifacts and the files of the root, of the organisation's declaration.
    [(s) => delete s.products[0].artifacts, /: product widget does not satisfy the schema of a product \(field `artifacts`: .*\) — rebuild/],
    [(s) => (s.products[0].artifacts = { tag: 'v1', publishedAt: '2026-11-01T00:00:00.000Z', files: [] }), /: product widget does not satisfy the schema of a product \(field `artifacts`: .*\) — rebuild/],
    [(s) => (s.products[0].repoFiles = { 'LICENSE-HARDWARE': null }), /: product widget does not satisfy the schema of a product \(field `repoFiles\.LICENSE-HARDWARE`: unknown field\) — rebuild/],
    [(s) => (s.products[0].install = null), /: product widget does not satisfy the schema of a product \(field `install`: unknown field\) — rebuild/],
    // Its problems: of the model (problems.mjs), the severity their kind's.
    [(s) => delete s.problems, /: not a catalog snapshot \(products, problems, comparison\) — rebuild/],
    [(s) => delete s.comparison, /: not a catalog snapshot \(products, problems, comparison\) — rebuild/],
    [(s) => (s.problems[0].kind = 'skipped'), /: problem #1 is not a problem of the catalog \(unknown kind "skipped"\) — rebuild/],
    [(s) => (s.problems[0].severity = 'notice'), /: problem #1 is not a problem of the catalog \(severity "notice", the kind product-skipped is unpublished\) — rebuild/],
    [(s) => delete s.problems[0].field, /: problem #1 is not a problem of the catalog \(`release`, `file` and `field` must each be a text or null\) — rebuild/],
    [(s) => delete s.products[0].manual.tabs[0].files[0].markdown, /: product widget does not satisfy the schema of a product \(field `manual\.tabs\[0\]\.files\[0\]\.markdown`: .*\) — rebuild/],
    [(s) => (s.products[0].manual.tabs[0].files[0].lang = 'English'), /: product widget does not satisfy the schema of a product \(field `manual\.tabs\[0\]\.files\[0\]\.lang`: .*\) — rebuild/],
    [(s) => (s.products[0].manual.tabs[0].files = []), /: product widget does not satisfy the schema of a product \(field `manual\.tabs\[0\]\.files`: .*\) — rebuild/],
    [(s) => delete s.products[0].posterPath, /: product widget does not satisfy the schema of a product \(field `posterPath`: .*\) — rebuild/],
    [(s) => (s.products[0].pages = '12'), /: product widget does not satisfy the schema of a product \(field `pages`: "12" is not a number\) — rebuild/],
    [(s) => delete s.products[0].caseNumber, /: product widget does not satisfy the schema of a product \(field `caseNumber`: missing\) — rebuild/],
    [(s) => (s.products[0].slogan = 'x'), /: product widget does not satisfy the schema of a product \(field `slogan`: unknown field\) — rebuild/],
    [(s) => (s.products[0].status = 'wip'), /: product widget does not satisfy the schema of a product \(field `status`: "wip" is not one of: draft, done\) — rebuild/],
    [(s) => delete s.products[0].release, /: product widget does not satisfy the schema of a product \(field `release`: .*\) — rebuild/],
    [(s) => (s.products[0].manual.tabs[0].id = 'overview'), /: product widget does not satisfy the schema of a product \(field `manual\.tabs\[0\]\.id`: .*\) — rebuild/],
  ]) {
    assert.throws(() => readSnapshot(edited(edit), config), error, edit.toString());
    await assert.rejects(loadBuiltCatalog({ root, config, snapshotFile: edited(edit) }), error, `${edit}: the scripts after the build refuse it too`);
  }
  // No snapshot, or one to rebuild: the step to take, never a script of the site.
  assert.throws(() => readSnapshot(join(root, 'none.json'), config), (e) => /^no catalog snapshot at .* — build the site first \(ZURP_CATALOG=simulator\|github\)$/.test(e.message) && !/npm/.test(e.message));
  assert.throws(() => readSnapshot(edited((s) => (s.contract = 5)), config), (e) => / — rebuild the site \(ZURP_CATALOG=simulator\|github\)$/.test(e.message) && !/npm/.test(e.message));
  // The schema is the organisation's: the site's refuses this organisation's product.
  assert.throws(() => readSnapshot(file, readConfig(ROOT)), /: product widget does not satisfy the schema of a product \(.*field `pages`: unknown field.*\) — rebuild/);
  rmSync(root, { recursive: true, force: true });
});

// 9 -------------------------------------------------------------------------------------------------
/** A product as the catalog assembles it: its name, its section, its release published at `at` (or none). */
const placed = (name, section, at = null) => ({ slug: name.toLowerCase(), name, section, release: at ? { tag: 'v1', publishedAt: at } : null });
/** Products of two sections, in no order: releases of three dates, names that differ in case. */
const UNORDERED = [
  placed('Echo', 'tools'),
  placed('Delta', 'parts'),
  placed('Charlie', 'tools', '2026-09-01T00:00:00.000Z'),
  placed('bravo', 'tools'),
  placed('Foxtrot', 'parts', '2026-08-01T00:00:00.000Z'),
  placed('Alpha', 'tools', '2026-10-01T00:00:00.000Z'),
  placed('Zulu', 'tools', '2026-01-01T00:00:00.000Z'),
];
const TWO_SECTIONS = [{ id: 'tools' }, { id: 'parts' }];
/** An organisation's order inside a section: the name, backwards. */
const BACKWARDS = (a, b) => b.name.localeCompare(a.name, 'en');
const slugsOf = (products) => products.map((p) => p.slug);

test('9. the order inside a section: the engine\'s default — the products with a release first, the latest on top, then those without, by name —, unless the organisation\'s interpretation declares its own (`compareInSection`); the sections keep the configuration\'s order', () => {
  // The default: release dates first (Zulu, the oldest, still before every product without a
  // release), then the names whatever their case (bravo before Echo); the sections in their order,
  // not the products'.
  const byDefault = ['alpha', 'charlie', 'zulu', 'bravo', 'echo', 'foxtrot', 'delta'];
  assert.deepEqual(slugsOf(assembleCatalog({ products: UNORDERED, sections: TWO_SECTIONS })), byDefault, 'the default');
  assert.deepEqual(slugsOf(assembleCatalog({ products: UNORDERED, sections: TWO_SECTIONS, order: null })), byDefault, 'no order of the organisation: the default');
  // The organisation's order replaces the default inside a section, and only there.
  assert.deepEqual(slugsOf(assembleCatalog({ products: UNORDERED, sections: TWO_SECTIONS, order: BACKWARDS })), ['zulu', 'echo', 'charlie', 'bravo', 'alpha', 'foxtrot', 'delta'], 'the name backwards, inside each section');
  assert.deepEqual(slugsOf(assembleCatalog({ products: UNORDERED, sections: [...TWO_SECTIONS].reverse(), order: BACKWARDS })), ['foxtrot', 'delta', 'zulu', 'echo', 'charlie', 'bravo', 'alpha'], 'the sections, in the order given: never the organisation\'s order');
  assert.throws(() => assembleCatalog({ products: UNORDERED, sections: TWO_SECTIONS, order: 'name' }), /catalog: the order inside a section is not a function/);
  assert.deepEqual(slugsOf(UNORDERED), ['echo', 'delta', 'charlie', 'bravo', 'foxtrot', 'alpha', 'zulu'], 'the products given are left as they were');
});

/** A root of the other organisation with two sections, five products, three releases; `reading`: its module of interpretation, or none. */
function orderedRoot(reading = null) {
  const root = mkdtempSync(join(tmpdir(), 'zurp-order-'));
  const files = reading === null ? OTHER.files : { ...OTHER.files, interpretation: 'lib/reading.mjs' };
  writeFileSync(join(root, CONFIG_FILE), yaml.dump({ ...OTHER, vocabulary: { ...OTHER.vocabulary, sections: ['tools', 'parts'] }, files }));
  if (reading !== null) {
    mkdirSync(join(root, 'lib'));
    writeFileSync(join(root, 'lib', 'reading.mjs'), reading);
  }
  for (const [name, section, at] of [['Alpha', 'tools', '2026-10-01T00:00:00Z'], ['Bravo', 'tools'], ['Charlie', 'tools', '2026-09-01T00:00:00Z'], ['Delta', 'parts'], ['Foxtrot', 'parts', '2026-08-01T00:00:00Z']]) {
    mkdirSync(join(root, 'sim', 'repos', name, 'Assets'), { recursive: true });
    writeFileSync(join(root, 'sim', 'repos', name, 'Assets', 'card.yml'), sheetOf({ name, section }));
    writeFileSync(join(root, 'sim', 'repos', name, 'Assets', 'pic.png'), PNG);
    if (at) {
      mkdirSync(join(root, 'sim', 'releases'), { recursive: true });
      writeFileSync(join(root, 'sim', 'releases', `${name}.json`), JSON.stringify([{ tag_name: 'v1.0.0', published_at: at, draft: false, prerelease: false }]));
    }
  }
  return root;
}
const ORDERING = `export function interpret() {
  return { problems: [] };
}
export const compareInSection = (a, b) => b.name.localeCompare(a.name, 'en');
`;

test('9b. one order everywhere: the organisation\'s `compareInSection` orders the catalog the scripts after the build read (built.mjs: the README kit, the checks) and the one the site assembles (src/data/catalog.ts), through the same function; without it, the default; one that is not a function fails the build, naming the module and the export', async () => {
  // Without an interpretation: the default, the sections of the configuration.
  const plain = orderedRoot();
  await readAndSnapshot({ root: plain, env: { ZURP_CATALOG: 'simulator' } });
  const byDefault = await loadBuiltCatalog({ root: plain });
  assert.deepEqual(byDefault.sections.map((s) => s.id), ['tools', 'parts']);
  assert.deepEqual(slugsOf(byDefault.products), ['alpha', 'charlie', 'bravo', 'foxtrot', 'delta'], 'the default');
  // With the organisation's order: the built catalog in its order, inside each section only.
  const root = orderedRoot(ORDERING);
  await readAndSnapshot({ root, env: { ZURP_CATALOG: 'simulator' } });
  const config = readConfig(root);
  const built = await loadBuiltCatalog({ root });
  assert.deepEqual(built.sections.map((s) => s.id), ['tools', 'parts'], 'the sections of the configuration');
  assert.deepEqual(slugsOf(built.products), ['charlie', 'bravo', 'alpha', 'foxtrot', 'delta'], 'the name backwards, inside each section');
  // The site's side, as src/data/catalog.ts does it: the products read back from the snapshot, the
  // order of the same loadInterpretation, assembled before the site's interpretation reads them.
  const interpretation = await loadInterpretation(config);
  assert.equal(typeof interpretation.compareInSection, 'function');
  const site = assembleCatalog({ products: readSnapshot(join(root, SNAPSHOT_FILE), config).products, sections: config.vocabulary.sections.map((id) => ({ id })), order: interpretation.compareInSection });
  assert.deepEqual(slugsOf(site), slugsOf(built.products), 'the same order on both sides');
  // Both sides pass that order to assembleCatalog; the site, before its interpretation reads the products.
  const code = (path) => withoutComments(readFileSync(join(ROOT, path), 'utf8'));
  const site_ = code('src/data/catalog.ts');
  assert.match(site_, /const interpretation = await loadInterpretation\(readConfig\(process\.cwd\(\)\)\);/, 'the site loads the interpretation the configuration names');
  assert.match(site_, /assembleCatalog\(\{ products, sections, order: interpretation\?\.compareInSection \}\)\.map\(\(product\) => withInterpretation\(/, 'the site assembles with that order, then interprets');
  assert.equal(site_.match(/assembleCatalog\(/g).length, 1, 'one assembly on the site');
  const scripts = code('zurp-o-matic/catalog/built.mjs');
  assert.match(scripts, /const interpretation = await loadInterpretation\(config\);/);
  assert.match(scripts, /assembleCatalog\(\{ products: snapshot\.products, sections, order: interpretation\?\.compareInSection \}\)/, 'the scripts assemble with that order');
  assert.equal(scripts.match(/assembleCatalog\(/g).length, 1, 'one assembly for the scripts');
  // An order that is not a function: the organisation's error, the build fails naming the module and the export.
  const wrong = orderedRoot(ORDERING.replace(/export const compareInSection = .*/, "export const compareInSection = 'name';"));
  await assert.rejects(readAndSnapshot({ root: wrong, env: { ZURP_CATALOG: 'simulator' } }), /zurp-o-matic: `files\.interpretation`: lib\/reading\.mjs exports a `compareInSection` that is not a function/);
  assert.ok(!existsSync(join(wrong, SNAPSHOT_FILE)), 'nothing written');
  for (const r of [plain, root, wrong]) rmSync(r, { recursive: true, force: true });
});
