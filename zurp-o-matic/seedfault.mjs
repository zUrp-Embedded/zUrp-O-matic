#!/usr/bin/env node
// seedfault, the homologation project of zurp-o-matic: a complete member repository — a sheet, a
// poster, a manual in two languages with an image, the protocol of its measurements — that serves to
// check that the engine has been deployed properly. This command takes its latest release and writes
// it whole for the organisation whose zurp-o-matic.yml it reads: to push to an empty repository named
// `seedfault` (setup/README.md, § 8.1), to update that repository (§ 10), or for the simulator of a
// site.
//
// Usage, from the root of the site:
//   node zurp-o-matic/seedfault.mjs --out <dir> [--root <site>]
// `--out`: the folder written — absent or empty, or the clone of the organisation's `seedfault`
// repository, with nothing git does not hold: everything in it but `.git` is then replaced. Any other
// folder is refused, nothing touched. `--root`: the site whose zurp-o-matic.yml is read (default: the
// one holding this engine). No build and no token is needed. It writes files and stops there: no
// commit, no push. Exit 0 when the repository is written, 1 when it is refused or the release cannot be
// taken, 2 when the command is wrong.
//
// WHERE IT COMES FROM. The latest release of SEEDFAULT_REPO, as GitHub gives it: the address
// `releases/latest` leads to its tag, and the archive is the one GitHub makes of that tag. It is read
// and rendered whole before anything is written.
//
// WHAT IS WRITTEN. Every file of the release, byte for byte, but:
//   - its assets folder, its sheet and its manual take the names of `members`. The sheet is found by
//     what it holds (isSheet), not by its name;
//   - what serves to run the original repository is left out (isOperational): the entries of its root
//     whose name starts with a dot, CLAUDE.md, scripts/;
//   - what is the organisation's is rendered by kit-render.mjs, as the README kit renders it, the
//     organisation's templates included: the header and the footer blocks of the README, the signal
//     workflow. The build finds no gap between them and the kit (catalog/member-kit.mjs). No CI is
//     written: the build says the line of the check is absent, a notice;
//   - the addresses of the original repository, of its organisation and of its site in the README
//     become the organisation's.
// THE SHEET IS NEVER ADAPTED, even to an organisation that knows neither its section, nor its status,
// nor its fields: it is a witness, and the engine must publish it as it is written, saying what it
// ignores.

import { execFileSync } from 'node:child_process';
import { existsSync, mkdirSync, readdirSync, rmSync, statSync, writeFileSync } from 'node:fs';
import { dirname, join, resolve } from 'node:path';
import { fileURLToPath } from 'node:url';
import { parseArgs } from 'node:util';
import { gunzipSync } from 'node:zlib';
import { readConfig } from './config.mjs';
import { kitRenderer } from './kit-render.mjs';
import { README, SIGNAL_WORKFLOW } from './catalog/member-kit.mjs';
import { notInstalled } from './packages.mjs';

const { default: yaml } = await import('js-yaml').catch(notInstalled('js-yaml'));

/** The repository of seedfault: a fact of the engine, as its own page is (ENGINE_PAGE of build-stamp.mjs), not a key of the configuration. */
export const SEEDFAULT_REPO = 'https://github.com/zUrp-Embedded/seedfault';

/** The name of the repository: the slug of the project, the URL of its page and the links of its README follow from it. */
const NAME = 'seedfault';
/** Where the original keeps its sheet, its poster and the rest of its assets, and, in it, its manual. */
const ASSETS = '9_Assets/';
const MANUAL = `${ASSETS}manual/`;
/** How long a download may take, in milliseconds. */
const TIMEOUT = 120_000;

// --- The release --------------------------------------------------------------------------------------

/** What `url` gives: its bytes, and the address it led to. */
async function download(url, options) {
  try {
    const r = await fetch(url, { ...options, signal: AbortSignal.timeout(TIMEOUT) });
    if (!r.ok) throw new Error(`HTTP ${r.status}`);
    return { to: r.url, bytes: Buffer.from(await r.arrayBuffer()) };
  } catch (e) {
    throw new Error(`${url} could not be downloaded (${e.cause?.code ?? e.cause?.message ?? e.message}) — nothing is written`);
  }
}

/**
 * The files of a tar archive as git makes them, by their path: a header of 512 bytes before each
 * entry, its content padded to 512. A path too long for the header is in a pax entry (`x`) before it.
 * An entry that is neither a file nor a folder (a symbolic link) is null.
 * @returns {Map<string, Buffer | null>}
 */
function filesOfTar(tar) {
  const files = new Map();
  let long = null;
  for (let at = 0; at + 512 <= tar.length && tar[at] !== 0; ) {
    const header = tar.subarray(at, at + 512);
    const text = (from, to) => header.toString('utf8', from, to).replace(/\0[\s\S]*$/, '');
    const size = parseInt(text(124, 136), 8);
    const content = tar.subarray(at + 512, at + 512 + size);
    at += 512 + Math.ceil(size / 512) * 512;
    const type = text(156, 157);
    if (type === 'g') continue; // the commit of the archive
    if (type === 'x') {
      long = content.toString('utf8').match(/^\d+ path=(.*)$/m)?.[1] ?? null;
      continue;
    }
    const path = long ?? [text(345, 500), text(0, 100)].filter(Boolean).join('/');
    long = null;
    if (type !== '5') files.set(path, type === '0' || type === '' ? content : null);
  }
  return files;
}

/** The latest release of seedfault: its tag, and its files by their path in the repository. */
async function latestRelease() {
  const latest = `${SEEDFAULT_REPO}/releases/latest`;
  const tag = (await download(latest, { method: 'HEAD' })).to.match(/\/releases\/tag\/(.+)$/)?.[1];
  if (!tag) throw new Error(`${latest} leads to no release — nothing is written`);
  const url = `${SEEDFAULT_REPO}/archive/refs/tags/${tag}.tar.gz`;
  const { bytes } = await download(url);
  let tar;
  try {
    tar = gunzipSync(bytes);
  } catch (e) {
    throw new Error(`${url} is not a whole archive (${e.message}) — nothing is written`);
  }
  // GitHub puts every file under one folder, named after the repository and the tag.
  return { tag: decodeURIComponent(tag), files: new Map([...filesOfTar(tar)].map(([path, content]) => [path.slice(path.indexOf('/') + 1), content])) };
}

// --- The repository of the organisation ---------------------------------------------------------------

/** Whether the file `path` of the original only serves to run that repository. */
const isOperational = (path) => path.startsWith('.') || path === 'CLAUDE.md' || path.startsWith('scripts/');

/** Whether the file `path` of the original is its sheet: a YAML file right in its assets folder, with the fields every sheet has. */
const isSheet = (path, content) => /^[^/]+\.ya?ml$/.test(path.slice(ASSETS.length)) && ['name', 'section', 'status'].every((key) => new RegExp(`^${key}:`, 'm').test(content));

/** The README of the original, given to the organisation: its addresses, then its two blocks. */
function readmeOf(text, { header, footer, orgUrl, siteUrl }) {
  const [, , , owner] = SEEDFAULT_REPO.split('/');
  // An address of the original's organisation or site, alone or followed by seedfault; not one of its other projects.
  const address = (url) => new RegExp(`${url.replaceAll('.', '\\.')}(?![\\w-])(?!/(?!${NAME}(?![\\w-]))[\\w.-])`, 'gi');
  let readme = text.replace(address(`https://github.com/${owner}`), () => orgUrl).replace(address(`https://${owner}.github.io`), () => siteUrl);
  for (const [name, block] of Object.entries({ header, footer })) {
    const place = new RegExp(`<!-- \\S*\\b${name}:begin\\b[\\s\\S]*?\\b${name}:end -->`);
    if (!place.test(readme)) throw new Error(`the ${README} of the release has no ${name} block to replace — nothing is written`);
    readme = readme.replace(place, () => block.trim());
  }
  return readme;
}

/**
 * The files of the seedfault repository for the organisation of `config` (config.mjs), by their path
 * in it, from those of the release; `noSignal`, why it holds no signal workflow, or null when it
 * holds one.
 * @param {ReturnType<typeof import('./config.mjs').parseConfig>} config
 * @param {Map<string, Buffer | null>} release
 * @returns {{ files: Map<string, Buffer | string>, noSignal: string | null }}
 */
function seedfaultFiles(config, release) {
  const { members } = config;
  const kept = [...release].filter(([path]) => !isOperational(path));
  for (const [path, content] of kept) if (content === null) throw new Error(`${path} of the release is not a file — nothing is written`);
  const [sheetPath, sheet] = kept.find(([path, content]) => path.startsWith(ASSETS) && isSheet(path, content)) ?? [];
  if (!sheetPath) throw new Error(`the release has no sheet in ${ASSETS} — nothing is written`);
  if (!release.has(README)) throw new Error(`the release has no ${README} — nothing is written`);

  /** Where a member of the organisation keeps the file `path` of the original. */
  const memberPath = (path) => {
    if (path === sheetPath) return members.sheet;
    if (path.startsWith(MANUAL)) return `${members.manual}/${path.slice(MANUAL.length)}`;
    if (path.startsWith(ASSETS)) return `${members.assets}/${path.slice(ASSETS.length)}`;
    return path;
  };
  const files = new Map(kept.map(([path, content]) => [memberPath(path), content]));

  const kit = kitRenderer(config);
  const { orgUrl, siteUrl } = kit.common;
  const { poster, readmeImage, icon } = yaml.load(sheet.toString('utf8'));
  const imagePath = (name) => (typeof name === 'string' ? memberPath(ASSETS + name) : null);
  const header = kit.header({ slug: NAME, repo: `${orgUrl}/${NAME}`, posterPath: imagePath(poster), readmeImagePath: imagePath(readmeImage), iconPath: imagePath(icon) });
  const footer = kit.footer();
  const workflow = kit.signalWorkflow();
  const absent = kit.absentNames();
  if (absent !== null) throw new Error(absent);

  files.set(README, readmeOf(release.get(README).toString('utf8'), { header, footer, orgUrl, siteUrl }));
  if (workflow !== null) files.set(SIGNAL_WORKFLOW, workflow);
  return { files, noSignal: kit.noSignal };
}

// --- The folder written -------------------------------------------------------------------------------

/** What git writes for `args` in the repository whose root is `dir` — never one above it —, `.git` left as it is; null when it fails. */
function git(dir, ...args) {
  try {
    return execFileSync('git', [`--git-dir=${join(dir, '.git')}`, `--work-tree=${dir}`, '--no-optional-locks', ...args], { cwd: dir, encoding: 'utf8', stdio: ['ignore', 'pipe', 'ignore'] });
  } catch (e) {
    if (e.code === 'ENOENT') throw new Error('git is not installed: it says whether the folder may be replaced — nothing is written');
    return null;
  }
}

/** Refuses the folder `out` when it may not be written for the organisation `org`: it holds something, and is not the clone of its seedfault, or has something git would lose. */
function checkDestination(out, org) {
  if (!existsSync(out) || (statSync(out).isDirectory() && readdirSync(out).length === 0)) return;
  const expected = `give a folder that is absent or empty, or the clone of ${org}/${NAME}`;
  const origin = existsSync(join(out, '.git')) ? git(out, 'remote', 'get-url', 'origin')?.trim() : undefined;
  if (!origin) throw new Error(`${out} is not an empty folder, nor a clone — nothing is written; ${expected}`);
  // The address of a clone may hold a token: it is not shown.
  if (!new RegExp(`(?:^|[/@.])github\\.com(?::\\d+)?[/:]${org}/${NAME}(?:\\.git)?/?$`, 'i').test(origin)) {
    throw new Error(`${out} is the clone of another repository, ${origin.replace(/\/\/[^/@]*@/, '//')} — nothing is written; ${expected}`);
  }
  // An ignored file too: git does not hold it, and it would be lost.
  const pending = git(out, 'status', '--porcelain', '--untracked-files=normal', '--ignored');
  if (pending === null) throw new Error(`git cannot read the state of ${out} — nothing is written`);
  if (pending !== '') throw new Error(`${out} has changes that are not committed — nothing is written; commit them, or discard them:\n${pending.trimEnd()}`);
}

const USAGE = 'usage: node zurp-o-matic/seedfault.mjs --out <the folder to write: absent or empty, or the clone of the seedfault of the organisation> [--root <the site whose zurp-o-matic.yml is read, by default the one holding this engine>]';

/**
 * The command: reads its arguments and the configuration, takes the release, writes the repository,
 * says what it wrote. Returns its exit code.
 * @param {string[]} argv the arguments after the script
 * @param {{ log?: (line: string) => void, error?: (line: string) => void }} [io]
 */
export async function main(argv, { log = console.log, error = console.error } = {}) {
  let values;
  try {
    ({ values } = parseArgs({ args: argv, options: { out: { type: 'string' }, root: { type: 'string' } } }));
    if (!values.out) throw new Error('no folder to write given (--out)');
  } catch (e) {
    error(`${NAME}: ${e.message}\n${USAGE}`);
    return 2;
  }
  const out = resolve(values.out);
  try {
    const config = readConfig(values.root ? resolve(values.root) : undefined);
    checkDestination(out, config.org);
    const release = await latestRelease();
    const { files, noSignal } = seedfaultFiles(config, release.files);
    if (existsSync(out)) for (const entry of readdirSync(out)) if (entry !== '.git') rmSync(join(out, entry), { recursive: true });
    for (const [path, content] of files) {
      mkdirSync(dirname(join(out, path)), { recursive: true });
      writeFileSync(join(out, path), content);
    }
    log(`${NAME}: the repository of ${config.org}, from the release ${release.tag}, written to ${out} (${files.size} files): ${[...files.keys()].join(', ')}`);
    if (noSignal !== null) log(`${NAME}: ${noSignal}`);
    return 0;
  } catch (e) {
    error(`${NAME}: ${e.message}`);
    return 1;
  }
}

if (process.argv[1] && resolve(process.argv[1]) === fileURLToPath(import.meta.url)) {
  process.exitCode = await main(process.argv.slice(2));
}
