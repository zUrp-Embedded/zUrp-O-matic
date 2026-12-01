---
Template: the example of a member's sheet, readme-kit/<assets>/<sheet>.example (the sheet a member keeps, `members` of the configuration, `.example` added), regenerated at each deployment of the site from the schema of the organisation. A new member copies it ONCE to its sheet, then fills it; the engine never reads it. Every field of a sheet, each under a comment that says its rule: a required one written empty, so that a copy left unfilled is refused by the build and by the check of a member, each problem naming a field to fill; an optional one commented out. The engine's default, in English; an organisation replaces it with a member-sheet.md of its own in its folder of templates — the kit refuses one that does not make a YAML mapping.
View: siteUrl (without a trailing /), siteHost, org, orgUrl, orgReadmeRepo (owner/name); file (its path in the kit, readme-kit/…); members (assets, sheet, manual: paths in a member repository); fields — every field of a sheet, the engine's then the organisation's, in order: name, type, items (type, items: the items of a list, or null), required, means (on one line), pattern, values (ids: id, last — the identifiers it must be one of, or null), poster (true for the poster's), opaque (true for a field of type opaque), base (true for the engine's), last; posterFormats (ext, last). Every key of the organisation's kit.yml.
Note: a YAML file — a text of the view goes in a comment (#), never in a value.
---

# The sheet of a project of {{{org}}} — {{{file}}} of {{{orgReadmeRepo}}}, regenerated at each
# deployment of the site of {{{org}}} ({{{siteUrl}}}/) from its configuration.
#
# Copy it ONCE to {{{members.sheet}}} in the repository of the project, then fill it: that file is
# the sheet the site reads, never this one.
#
# Each field is under a comment that says what it must be. A required field is empty: until each one
# is filled, the site leaves the project out of its catalog, and its report — and the check of a
# member in the CI of the project — names each field to fill. An optional field is commented out:
# uncomment it to write it. A field that is not below is refused. The guide of the members,
# readme-kit/README.md of {{{orgReadmeRepo}}}, says the whole contract.
{{#fields}}

# {{{name}}} — {{#required}}required{{/required}}{{^required}}optional{{/required}}; {{{type}}}{{#items}} of {{{type}}}{{#items}} of {{{type}}}{{/items}}{{/items}}{{#means}}: {{{means}}}{{/means}}{{#pattern}} — it matches the regular expression `{{{pattern}}}`{{/pattern}}{{#values}}: one of {{#ids}}`{{{id}}}`{{^last}}, {{/last}}{{/ids}}{{/values}}{{#poster}}: the path of the poster in `{{{members.assets}}}/`, a file of one of these formats: {{#posterFormats}}`.{{{ext}}}`{{^last}}, {{/last}}{{/posterFormats}}{{/poster}}{{#opaque}}: any YAML value, of the form the documentation of {{{org}}} gives{{/opaque}}.
{{#required}}
{{{name}}}:
{{/required}}
{{^required}}
# {{{name}}}:
{{/required}}
{{/fields}}
