#!/usr/bin/env node
// SOURCE: zurp-astronomics-site — README kit generator: GitHub organisation README, product README headers, user guide, from the catalog the site was built with
// AUTHOR: engineer
// DATE: 2026-10-03 (revised 2026-10-06, ticket #46: generated at each deployment, no longer committed)
// STATUS: active
// REVISED: 2026-10-06 (ticket #49) — the texts and the layout are Mustache templates in content/readme-kit/; this script only computes what they show
// REVISED: 2026-10-06 (ticket #53) — the product header is pasted ONCE: URLs only (poster, status badge served from the site's JSON, GitHub licence badge), no text of the sheet
// REVISED: 2026-10-06 (ticket #66) — no licence anywhere in the kit: the org README's licence badges
//   and sentence and the product header's GitHub licence badge are gone (a project's licence is its
//   repository's LICENSE, which GitHub shows in the repository's « About » box)
// REVISED: 2026-10-06 (ticket #75) — the product header carries the two licence badges the site draws
//   (software, hardware: /brand/badges/<slug>/<kind>.svg, empty when the repository declares none),
//   after the status badge; the org README still carries no licence
// REVISED: 2026-10-10 (ticket #83) — the product header shows the poster by a RELATIVE path,
//   9_Assets/<slug>.webp of the product repository itself (the human's decision: a README points at
//   the folder beside it, so an offline clone shows it); the org README keeps the absolute poster URLs
// REVISED: 2026-10-12 (ticket #96) — the guide's § 6, publishing a firmware: the manifest's name, the
//   TOML URL, the Launchpad link and the site's repository (for the dispatch) come from here
// REVISED: 2026-10-12 (ticket #101) — the guide's § 6 is « Publier un logiciel »: the ESP manifest's
//   name, the ESP Web Tools version the site loads and its chip families come from here (the
//   Launchpad TOML URL and link are gone)
// REVISED: 2026-10-10 (ticket #92) — every product has its repository: no « product without a
//   repository » any more (`hasRepo`, `noRepo` gone, the templates show the repository of each)
// REVISED: 2026-10-20 (ticket #115) — readme-kit/footer.md, the footer block of every product
//   README, pasted ONCE at its end in place of the hand-written signature: the enamel plate and the
//   signature the site draws (URLs only), the links to the site and to the organisation
// REVISED: 2026-10-21 (ticket #119) — the guide's § 7: its table of the manual's tabs and their
//   anchors come from the vocabulary of content/site.yml (`product.manual.tabs`), no list of tabs
//   written by hand any more
//
// Usage (after the build, which writes the catalog snapshot .zurp-catalog/remote.json):
//   npm run readme-kit                     writes the kit into .zurp-catalog/readme-kit/ (git-ignored)
//   node zurp-o-matic/readme-kit.mjs [--root <site>] [--catalog <remote.json>] [--out <dir>]
// `--root`: the site whose zurp-o-matic.yml is read (default: the one holding this engine).
// Then zurp-o-matic/kit-urls.mjs checks that every URL of the site the kit cites is a file of dist/.
//
// The output mirrors the repository zUrp-Astronomics/.github, where .github/workflows/deploy.yml
// copies it after EACH deployment (dispatches from product repositories included):
//   profile/README.md                  the organisation README (GitHub shows it on the org page)
//   readme-kit/README.md               the user guide (French: the human is a French speaker)
//   readme-kit/repos/<slug>.md         the header block of each product repository's README, pasted
//                                      ONCE: it holds only URLs whose content is served and kept up
//                                      to date elsewhere (ticket #53, see repoHeader below)
//   readme-kit/footer.md               the footer block of every product repository's README, the
//                                      same for all, pasted ONCE at its end (ticket #115, see
//                                      repoFooter below)
//
// WHY NOT COMMITTED ANY MORE. Part of the catalog is read on GitHub at build time (the product
// repositories' sheets and releases): a file committed here could not be the truth of the org
// README, it would silently drift from the deployed site. The kit is generated from the SAME
// catalog the site was just built with (catalog/built.mjs: the build's snapshot, assembled
// by the site's own function), so the org README always shows what the site
// shows, in the same order. Nothing is committed in THIS repository by any workflow (it is
// published by the fleet: a pushed commit would stop the next publication).
//
// TEMPLATES (ticket #49). Every word and the whole layout of the three kinds of file are in
// content/readme-kit/ — org-readme.md (+ projects-table.md), product-header.md, guide.md — and
// content/ (site.yml, catalog.yml, home/pitch.md): logic-less Mustache templates, which the human
// edits without touching this script. This script computes their values (URLs, the grouping of the
// projects) and provides two helpers, `{{#badge}}label|message|colour{{/badge}}`: a shields.io static
// badge, and `{{#urlencode}}…{{/urlencode}}`: its content URL-encoded (a URL given to another one).
// `{{x}}` is HTML-escaped (for HTML tags), `{{{x}}}` is inserted as is (for Markdown).
//
// A product's view holds every field of a product, an absent one as null: `{{#basedOn}}` of a
// product without it is empty, never a key of the same name higher in the context (the site's
// `name` or `tagline` of the organisation README).
//
// DETERMINISTIC. The output depends only on the catalog, the files of the site the configuration
// names, the configuration (zurp-o-matic.yml: the site's URL, the organisation's folders and
// vocabulary) and this script: no date, no hash, no build stamp — so the sync only commits in
// .github when something really changed.
//
// WHAT IT READS OF THE SITE: only the files zurp-o-matic.yml names (`files.readmeKit*`): the
// templates and kit.yml, the site's texts (site.yml: name, tagline, signature, organisation URL,
// titles of the manual's tabs), the titles of the sections (catalog.yml), the pitch; and the module
// of the organisation's interpretation (`files.interpretation`), for the values of its domain the
// guide shows (`readmeKitValues`). A text of the
// site is read here as the site reads it (a YAML file parsed; a Markdown file without its front
// matter, which every one of them carries; the signature's {{name}} / {{affiliation}} filled).
//
// URLS. The routes of the site are the organisation's: the templates write them, from `siteUrl`
// (the configuration's `site`, without a trailing slash) and the product's `slug`. This script
// names none. What keeps them true is kit-urls.mjs: after the kit, every URL of the site it cites
// must be a file of the built site (dist/), or the deployment stops.

import { existsSync, mkdirSync, readFileSync, rmSync, writeFileSync } from 'node:fs';
import { dirname, join, relative, resolve } from 'node:path';
import yaml from 'js-yaml';
import Mustache from 'mustache';
import { readConfig } from './config.mjs';
import { loadBuiltCatalog } from './catalog/built.mjs';
import { KIT_DIR } from './kit-urls.mjs';
import { BASE_PRODUCT_FIELDS, BASE_SHEET_FIELDS } from './catalog/fields.mjs';
import { loadInterpretation } from './catalog/interpretation.mjs';

const arg = (name) => {
  const i = process.argv.indexOf(name);
  return i > -1 ? process.argv[i + 1] : undefined;
};
const config = readConfig(arg('--root') ? resolve(arg('--root')) : undefined);
const outDir = resolve(arg('--out') ?? join(config.root, KIT_DIR));
const snapshotFile = arg('--catalog') && resolve(arg('--catalog'));

// --- The files of the site the configuration names -------------------------------------------------

/** A file of the site named by the configuration, as text; its name relative to the site's root, for the messages. */
function siteFile(file) {
  const name = relative(config.root, file).split('\\').join('/');
  if (!existsSync(file)) throw new Error(`readme-kit: missing file ${name} (named by ${relative(config.root, config.file)})`);
  return { name, text: readFileSync(file, 'utf8') };
}
const readYaml = (file) => {
  const { name, text } = siteFile(file);
  return yaml.load(text, { filename: name });
};
const FRONT_MATTER = /^---\r?\n[\s\S]*?\r?\n---[ \t]*(?:\r?\n|$)/;
/** A Markdown file without its front matter (and the blank lines right after it), the rest as written. */
const readMarkdown = (file) => {
  const { name, text } = siteFile(file);
  if (!FRONT_MATTER.test(text)) throw new Error(`readme-kit: ${name} has no front matter (--- … ---)`);
  return text.replace(FRONT_MATTER, '').replace(/^(?:[ \t]*\r?\n)+/, '');
};
/** The escape of `{{x}}` in the templates: HTML special characters (`{{{x}}}` is as is). */
const escapeHtml = (s) => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// --- Sources ---------------------------------------------------------------------------------------

const { products } = await loadBuiltCatalog({ snapshotFile, root: config.root, config });
const siteTexts = readYaml(config.files.readmeKitSiteTexts);
// The signature comes filled: its {{name}} / {{affiliation}} markers, the site's.
const site = { ...siteTexts, signature: Mustache.render(siteTexts.signature, { name: siteTexts.name, affiliation: siteTexts.affiliation }, {}, { escape: (v) => String(v) }) };
const kit = readYaml(join(config.files.readmeKitTemplates, 'kit.yml'));
const template = (name) => readMarkdown(join(config.files.readmeKitTemplates, `${name}.md`));
/** The sections in the configuration's order, each with its title (the site's). */
const sectionTitles = readYaml(config.files.readmeKitSections)?.sections ?? [];
const sections = config.vocabulary.sections.map((id) => {
  const title = sectionTitles.find((s) => s?.id === id)?.title;
  if (typeof title !== 'string') throw new Error(`readme-kit: section ${JSON.stringify(id)} has no title in ${relative(config.root, config.files.readmeKitSections)}`);
  return { id, title };
});
/** The manual's tabs in the configuration's order, each with its title and what it holds (the site's). */
const manualTabs = config.vocabulary.manualTabs.map((id) => {
  const t = (site.product?.manual?.tabs ?? []).find((tab) => tab?.id === id);
  if (typeof t?.title !== 'string' || typeof t?.holds !== 'string') throw new Error(`readme-kit: tab ${JSON.stringify(id)} has no title and holds in ${relative(config.root, config.files.readmeKitSiteTexts)}`);
  return { id, title: t.title.trim(), holds: t.holds.trim() };
});

const SITE = config.site;
if (!products?.length || !sections?.length) throw new Error('readme-kit: empty catalog — the files the configuration names, or the snapshot, changed shape?');

// --- What the templates are given of the site and of the organisation ------------------------------

const ORG_URL = site.org.url.replace(/\/+$/, '');
const siteHost = SITE.replace(/^https?:\/\//, '');

/** `zUrp-Astronomics/Basilisk` for https://github.com/zUrp-Astronomics/Basilisk. */
const repoPath = (p) => p.repo.replace(/^https:\/\/github\.com\//, '').replace(/\/+$/, '');

// --- Template helpers ---------------------------------------------------------------------------------

/** shields.io static badge: `-` and `_` are escaped by doubling, the rest is URL-encoded. */
const shieldPart = (s) => encodeURIComponent(s.replace(/-/g, '--').replace(/_/g, '__'));
const shield = (label, message, color) =>
  `![${label}: ${message}](https://img.shields.io/badge/${shieldPart(label)}-${shieldPart(message)}-${color})`;

/** `{{#badge}}label|message|colour{{/badge}}` (the message may itself hold a `|`). */
const badge = () => (text, render) => {
  const s = render(text);
  const first = s.indexOf('|');
  const last = s.lastIndexOf('|');
  if (first < 0 || first === last) throw new Error(`readme-kit: badge ${JSON.stringify(s)} is not label|message|colour`);
  return shield(s.slice(0, first).trim(), s.slice(first + 1, last).trim(), s.slice(last + 1).trim());
};

/** `{{#urlencode}}…{{/urlencode}}`: the content, rendered, then URL-encoded (encodeURIComponent). */
const urlencode = () => (text, render) => encodeURIComponent(render(text));

// --- Rendering: every name a template looks up is in its view ----------------------------------------
//
// Mustache shows a name its view does not have as nothing: a template naming a value the engine no
// longer gives (`{{plateUrl}}`) would publish `<img src="">` without a word, and kit-urls.mjs, which
// checks the URLs written, never sees an empty one. So the kit is rendered by Mustache itself, through
// a context that notes each name its lookup does not find — in the view, nor higher in the context,
// Mustache's own rule (Context.lookup) — and each partial it is not given; nothing is written while
// one is noted, and the failure names every one, by template file. A name present but empty (null,
// '', false, an empty list: an optional field a product does not have) is found, and so are the
// helpers of the view (`badge`, `urlencode`). Only what Mustache looks up is checked: the inside of
// a section that renders nothing is never looked up. The templates stay logic-less: nothing to learn.

/** A template's file, relative to the site's root, for the messages. */
const templateFile = (name) => relative(config.root, join(config.files.readmeKitTemplates, `${name}.md`)).split('\\').join('/');

/** The names the templates looked up and their view does not have: template file → names, in order. */
const absent = new Map();

/** `obj` holds `key`, its prototype included (Mustache's hasProperty). */
const holds = (obj, key) => obj != null && typeof obj === 'object' && key in obj;

/** Whether Mustache's lookup finds `name` from `context` up: Context.lookup's own rule, a dotted name included. */
function found(context, name) {
  if (name === '.') return true;
  for (let c = context; c; c = c.parent) {
    if (name.indexOf('.') > 0) {
      const names = name.split('.');
      let value = c.view;
      let hit = false;
      for (let i = 0; value != null && i < names.length; i++) {
        if (i === names.length - 1) hit = holds(value, names[i]) || (typeof value !== 'object' && Object.hasOwn(Object(value), names[i]));
        value = value[names[i]];
      }
      if (hit) return true;
    } else if (holds(c.view, name)) return true;
  }
  return false;
}

/** A Mustache context that notes each name its lookup does not find. */
class NotingContext extends Mustache.Context {
  constructor(view, parent, note) {
    super(view, parent);
    this.note = note;
  }
  push(view) {
    return new NotingContext(view, this, this.note);
  }
  lookup(name) {
    if (!found(this, name)) this.note(name);
    return super.lookup(name);
  }
}

/**
 * The template `name` rendered with `view` (and the helpers); `partials`: each partial's name → the
 * template it is. A name it looks up that is not in the view is noted against the file that names it,
 * the partial's own when it is in a partial; a partial it is not given, as `{{> name}}`.
 */
function render(name, view, partials = {}) {
  const files = [templateFile(name)];
  const note = (missing) => {
    const file = files.at(-1);
    if (!absent.has(file)) absent.set(file, new Set());
    absent.get(file).add(missing);
  };
  const texts = Object.fromEntries(Object.entries(partials).map(([p, t]) => [p, template(t)]));
  const writer = new Mustache.Writer();
  writer.renderPartial = function renderPartial(token, ...rest) {
    if (!Object.hasOwn(partials, token[1])) return void note(`{{> ${token[1]}}}`);
    files.push(templateFile(partials[token[1]]));
    try {
      return Mustache.Writer.prototype.renderPartial.call(this, token, ...rest);
    } finally {
      files.pop();
    }
  };
  return writer.render(template(name), new NotingContext({ ...view, badge, urlencode }, undefined, note), texts, { escape: escapeHtml });
}

const common = { generated: kit.generated, siteUrl: SITE, orgUrl: ORG_URL };

// --- 1. Organisation README (zUrp-Astronomics/.github → profile/README.md) ---------------------------

// Every field a product may have: the engine's base and the organisation's (`sheetFields`).
// The sheet's `poster` is not one: a product carries the path it names (`posterPath`).
const PRODUCT_FIELDS = [...BASE_SHEET_FIELDS.filter((k) => k !== 'poster'), ...BASE_PRODUCT_FIELDS, ...Object.keys(config.sheetFields)];

// A product of the projects table: every field of the product — the engine's and the
// organisation's, which the templates name and this script does not —, one it does not have as null.
// Present, the key ends Mustache's lookup there: an optional field left out of a sheet shows
// nothing, never the value of the same key higher in the context (`name`, `tagline`: the site's).
const projectView = (p) => ({
  ...Object.fromEntries(PRODUCT_FIELDS.map((k) => [k, null])),
  ...p,
});

/** Products of `list`, one entry per catalog section (sections order, empty ones skipped). */
const bySection = (list) =>
  sections
    .map((s) => ({ title: s.title, products: list.filter((p) => p.section === s.id).map(projectView) }))
    .filter((s) => s.products.length > 0);

function orgReadme() {
  // Grouping (the human's README, kept): work in progress by catalog section, then the `future`
  // section on its own (its title + " projects"), then the released products by section (the
  // template says what shows while there is none). A released product leaves the work-in-progress
  // list for the released one.
  // The configuration names them (`readmeKit`): the « future » section, the « released » status.
  const FUTURE = config.readmeKit.futureSection;
  const RELEASED = config.readmeKit.releasedStatus;
  const notReleased = products.filter((p) => p.status !== RELEASED);
  const released = products.filter((p) => p.status === RELEASED);
  const future = notReleased.filter((p) => p.section === FUTURE);
  return render(
    'org-readme',
    {
      ...common,
      name: site.name,
      tagline: site.tagline,
      signature: site.signature,
      pitch: readMarkdown(config.files.readmeKitPitch).trim(),
      panelAlt: kit.panelAlt,
      siteHost,
      wipSections: bySection(notReleased.filter((p) => p.section !== FUTURE)),
      future: future.length ? { title: sections.find((s) => s.id === FUTURE).title, products: future.map(projectView) } : null,
      releasedSections: bySection(released),
    },
    { projects: 'projects-table' },
  );
}

// --- 2. Product README headers (top of each product repository's README.md) -------------------------
//
// PASTED ONCE (ticket #53, the human's decision). The site never writes in the product repositories,
// so a header that copied the sheet went stale at the first change or release. The block holds only
// URLs whose content is served, and kept up to date, elsewhere — and no text of the sheet (name,
// slogan, tagline, « based on », posterAlt): it is never pasted again, such a text would go stale:
//   - the poster, the file its sheet names (`poster:`) in the repository itself, a relative path
//     (ticket #83: an offline clone shows it too), linking to the product page;
//   - the status badge: shields.io renders the product's status JSON, which the site rewrites at
//     each build;
//   - the software licence badge, then the hardware one (ticket #75: « je veux la licence hardware »):
//     SVG files the site draws at each build — the licence the repository declares (LICENSE, LICENSE-HARDWARE),
//     or an empty SVG GitHub shows as nothing. So the block pasted today shows a licence the day its
//     file arrives in the repository, and never « not specified » (why #66 had dropped the GitHub
//     licence badge).
// Their URLs are the template's (the site's routes); its alt texts and the comments around it come
// from content/readme-kit/kit.yml (`header`). The view: the site's URL, the product's slug, its poster.

function repoHeader(p) {
  return render('product-header', { header: kit.header, siteUrl: SITE, slug: p.slug, posterPath: p.posterPath });
}

// --- 2b. Product README footer (end of every product repository's README.md) ------------------------
//
// PASTED ONCE (ticket #115, the human's request: « automatiquement à jour »), like the header, and
// the same for every product: no product name in it. It replaces the signature each README used to
// carry, written by hand. What may change is served by the site at stable URLs, the template's: the
// enamel plate and the signature (drawn at each build from content/site.yml's `signature` and
// `header.subtitle`). The links, to the site and to the organisation, are text: they are stable.
// Its texts come from content/readme-kit/kit.yml (`footer`).

function repoFooter() {
  return render('product-footer', { footer: kit.footer, siteUrl: SITE, orgUrl: ORG_URL });
}

// --- 3. User guide (French: the human is a French speaker) -------------------------------------------

// The values of the organisation's domain its guide shows (§ 6, publishing a release: for zUrp
// Astronomics the manifest's name, the version of the tool that installs and its chip families;
// § 7, the languages its site shows a manual in): its interpretation's (`readmeKitValues`,
// catalog/interpretation.mjs), never the engine's.
const interpretation = await loadInterpretation(config);
const orgValues = interpretation?.readmeKitValues ?? {};

function guide() {
  const view = {
    ...common,
    begin: kit.header.begin,
    end: kit.header.end,
    footerBegin: kit.footer.begin,
    footerEnd: kit.footer.end,
    orgSettingsUrl: `${ORG_URL.replace('github.com/', 'github.com/organizations/')}/settings/profile`,
    // The organisation's Pages site is the repository named after its host (GitHub's rule).
    siteRepo: `${ORG_URL.replace(/^https:\/\/github\.com\//, '')}/${siteHost}`,
    // § 7, the manual (ticket #119): the vocabulary of its tabs, in the order of the page (the
    // configuration's), with the site's titles (content/site.yml). The languages its site shows are
    // the organisation's (`readmeKitValues`), the engine has none.
    manualTabs: manualTabs.map((t, i, all) => ({ ...t, last: i === all.length - 1 })),
    products: products.map((p) => ({
      name: p.name,
      slug: p.slug,
      repo: p.repo,
      repoPath: repoPath(p),
    })),
  };
  for (const key of Object.keys(orgValues)) {
    if (Object.hasOwn(view, key)) throw new Error(`readme-kit: ${interpretation.file}: \`readmeKitValues.${key}\` is a value the engine gives the guide`);
  }
  return render('guide', { ...view, ...orgValues });
}

// --- Write ------------------------------------------------------------------------------------------

const files = new Map([
  ['profile/README.md', orgReadme()],
  ['readme-kit/README.md', guide()],
  ['readme-kit/footer.md', repoFooter()],
  ...products.map((p) => [`readme-kit/repos/${p.slug}.md`, repoHeader(p)]),
]);

if (absent.size > 0) {
  const lines = [...absent].map(([file, names]) => `  - ${file}: ${[...names].join(', ')}`);
  console.error(
    `readme-kit: the templates name ${[...absent.values()].reduce((n, s) => n + s.size, 0)} value(s) their view does not have — Mustache would show them empty; nothing is written.\n${lines.join('\n')}\n` +
      "A template names only values its view holds; one that shows nothing is held empty (null, '', false, an empty list), never left out.",
  );
  process.exit(1);
}

rmSync(outDir, { recursive: true, force: true });
for (const [path, content] of files) {
  const abs = join(outDir, path);
  mkdirSync(dirname(abs), { recursive: true });
  writeFileSync(abs, content);
}
console.log(`README kit written to ${outDir} (${files.size} files, ${products.length} products): ${[...files.keys()].join(', ')}`);
