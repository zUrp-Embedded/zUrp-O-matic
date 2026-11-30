// The schema of a product's `manual`, as the engine delivers it (manual.mjs, readManual): every file
// of each tab as written, in each language it is written in, and the images they show in their
// original bytes — no HTML, no image encoded. A tab's id is one of the vocabulary of the
// configuration (zurp-o-matic.yml `vocabulary.manualTabs`) — a closed enum; a file's language is any
// language tag (MANUAL_LANG_TAG): the engine has no list of languages.
//
// Part of the schema of a product (schema.mjs), tested by test/manual.test.mjs. `z` is given (the
// same astro/zod): this module imports no zod of its own.
//
// THE ENUM STAYS CLOSED. A tab's `id` is exactly one of the ids of the vocabulary, never any
// string: a tab added there is accepted here with no code change, and an id outside it is refused.

import { MANUAL_LANG_TAG } from './manual.mjs';

/**
 * The schema of `manual`: null, or its tabs and images.
 *   - tabs[]: `id`, and `files`, at least one: each file of the tab read, `lang` (its language tag),
 *     `file` (its path in the repository), `markdown` (its text as written, without its front
 *     matter), `images` (every image the text shows: `src` as written, `target` where it resolves in
 *     the repository, null when on the web or out of it);
 *   - images[]: each image delivered, once: `source` (its path in the repository), `file` (its local
 *     file beside the snapshot, named after the SHA-256 of its original bytes), `size`, `sha256`,
 *     `width` and `height` as read.
 * @param {typeof import('astro/zod').z} z
 * @param {readonly string[]} tabIds the ids of the vocabulary (`vocabulary.manualTabs` of the configuration)
 * @param {import('astro/zod').ZodType} [image] the site's content collection only: the schema of an
 *   image given as a local file (Astro's image()), the `image` of each image delivered
 */
export function manualSchema(z, tabIds, image) {
  return z
    .object({
      tabs: z.array(
        z.object({
          id: z.enum(/** @type {[string, ...string[]]} */ ([...tabIds])),
          files: z
            .array(
              z.object({
                lang: z.string().regex(MANUAL_LANG_TAG),
                file: z.string(),
                markdown: z.string(),
                images: z.array(z.object({ src: z.string(), target: z.string().nullable() })),
              }),
            )
            .min(1),
        }),
      ),
      images: z.array(
        z.object({
          source: z.string(),
          file: z.string(),
          size: z.number(),
          sha256: z.string(),
          width: z.number(),
          height: z.number(),
          ...(image ? { image } : {}),
        }),
      ),
    })
    .nullable();
}
