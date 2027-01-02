// A seedfault of test and the releases of its repository, as GitHub gives them: what seedfault.mjs
// takes is never fetched by a test, nor the real seedfault read. SEEDFAULT has the form of the
// original — its assets folder, its manual, the files that serve to run it, its README with the two
// blocks of the kit and its line of links —, and contents of its own. The address of the original
// repository, and the name of its organisation, are read from the command (SEEDFAULT_REPO), never
// written here: the suite names no real organisation.
//
//   serve(releaseOf('v1.0.0'))   the command called in this process finds that release, the latest
//   serve(null)                  GitHub cannot be reached
//   served(releaseOf('v1.0.0'))  the arguments of node for a process of the command to find it

import { execFileSync } from 'node:child_process';
import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';
import { gzipSync } from 'node:zlib';

import { SIGNAL_WORKFLOW } from '../catalog/member-kit.mjs';
import { SEEDFAULT_REPO } from '../seedfault.mjs';
import { PNG, md, png, put } from './support.mjs';

const ORG_URL = SEEDFAULT_REPO.slice(0, SEEDFAULT_REPO.lastIndexOf('/'));
const ORG = ORG_URL.slice(ORG_URL.lastIndexOf('/') + 1);
const SITE = `https://${ORG.toLowerCase()}.github.io`;

/** The size of the image of the manual: none the engine could have made up. */
export const DRAWING = { width: 64, height: 44 };
/** The names of the files of the manual, each in two languages. */
export const MANUAL = ['overview', 'assembly', 'setup', 'usage'];
/** The alternative text of the image of the manual, by language. */
export const ALT = { en: 'Drawing of the planter', fr: 'Dessin du planteur' };

const manualFile = (name, lang) => md(`The ${name} of the planter, ${lang}.\n\n## Steps\n\n1. One step.\n${name === 'assembly' ? `\n![${ALT[lang]}](images/drawing.png)\n` : ''}`);

/** The text of the README out of its blocks and its line of links: written as it is for every organisation. */
export const README_TEXT = [
  '\n\n<h1 align="center">seedfault</h1>\n\n',
  '\n\n## Why seedfault?\n\nA project of zurp-o-matic, $& and {{all}}. Its measurements: [BENCHMARKS.md](BENCHMARKS.md).\n\n---\n\n',
];

/** The files of the repository, by their path. */
export const SEEDFAULT = Object.freeze({
  '.editorconfig': 'root = true\n',
  '.gitea/workflows/ci.yml': 'name: CI\n',
  '.github/workflows/release.yml': 'name: Release\n',
  [SIGNAL_WORKFLOW]: `# to ${ORG}\n`,
  '.gitignore': '*.log\n',
  '9_Assets/sheet.yml': `name: seedfault
tagline: { en: A planter., fr: Un planteur. }
slogan: { en: Fewer teeth., fr: Moins de dents. }
section: homologation
kinds: [software]
status: released
description:
  en: [A planter that does not exist.]
  fr: [Un planteur qui n'existe pas.]
poster: seedfault.png
icon: seedfault.png
`,
  '9_Assets/seedfault.png': PNG,
  '9_Assets/manual/images/drawing.png': await png('#654321', DRAWING.width, DRAWING.height),
  ...Object.fromEntries(MANUAL.flatMap((name) => ['en', 'fr'].map((lang) => [`9_Assets/manual/${name}.${lang}.md`, manualFile(name, lang)]))),
  'BENCHMARKS.md': '# Benchmarks\n',
  'CLAUDE.md': '# The rules of the original\n',
  LICENSE: 'The licence.\n',
  'README.md': [
    `<!-- its-readme-header:begin — paste once -->\n<a href="${SITE}/seedfault/"><img src="9_Assets/seedfault.png" alt="${ORG.replace('-', ' ')} poster"></a>\n<!-- its-readme-header:end -->`,
    README_TEXT[0],
    `<p><a href="${SITE}/seedfault/">Website</a> · <a href="${SEEDFAULT_REPO}/releases">Releases</a> · <a href="${ORG_URL}">GitHub organisation</a></p>`,
    README_TEXT[1],
    `<!-- its-readme-footer:begin — paste once -->\n<p>${ORG.replace('-', ' ')}, <a href="${SITE}/">Website</a> · <a href="${ORG_URL}">GitHub</a></p>\n<!-- its-readme-footer:end -->\n`,
  ].join(''),
  'scripts/ci/run.sh': 'true\n',
});

/** The release `tag` of a repository of `files`: its archive made by git, as GitHub makes it, every file under one folder. */
export function releaseOf(tag, files = SEEDFAULT) {
  const dir = mkdtempSync(join(tmpdir(), 'engine-release-'));
  try {
    for (const [path, content] of Object.entries(files)) put(join(dir, path), content);
    const git = (...args) => execFileSync('git', ['-c', 'user.name=x', '-c', 'user.email=x@example.org', '-c', 'core.autocrlf=false', '-c', 'commit.gpgsign=false', '-c', 'maintenance.auto=false', ...args], { cwd: dir, maxBuffer: 2 ** 26, stdio: ['ignore', 'pipe', 'ignore'] });
    git('init', '-q');
    git('add', '-A', '-f');
    git('commit', '-q', '-m', tag);
    return { tag, archive: gzipSync(git('archive', '--format=tar', `--prefix=seedfault-${tag.replace(/^v/, '')}/`, 'HEAD')) };
  } finally {
    rmSync(dir, { recursive: true, force: true });
  }
}

/**
 * A `fetch` that answers as GitHub does for the repository `repo` whose latest release is `release`;
 * null: it cannot be reached. Its text is given to other processes (served): it uses nothing of this
 * module.
 */
const github = (repo, release) => async (url) => {
  if (release === null) throw new TypeError('fetch failed', { cause: Object.assign(new Error('getaddrinfo ENOTFOUND github.com'), { code: 'ENOTFOUND' }) });
  const answer = (status, to, body = null) => Object.defineProperty(new Response(body, { status }), 'url', { value: to });
  if (url === `${repo}/releases/latest`) return answer(200, `${repo}/releases${release.tag ? `/tag/${release.tag}` : ''}`);
  if (release.archive && url === `${repo}/archive/refs/tags/${release.tag}.tar.gz`) return answer(200, url, release.archive);
  return answer(404, url, 'Not Found');
};

/** From now on, in this process, GitHub gives `release` as the latest of seedfault; null: it cannot be reached. */
export function serve(release) {
  globalThis.fetch = github(SEEDFAULT_REPO, release);
}

/**
 * The arguments of node that make GitHub give `release` in its process, as `serve` does in this one.
 * The release is written in them: a process that imported this module would load the command before
 * it runs it.
 */
export function served(release) {
  const given = release && `{ tag: ${JSON.stringify(release.tag)}, archive: Buffer.from('${release.archive.toString('base64')}', 'base64') }`;
  return ['--import', `data:text/javascript,${encodeURIComponent(`globalThis.fetch = (${github})(${JSON.stringify(SEEDFAULT_REPO)}, ${given});`)}`];
}
