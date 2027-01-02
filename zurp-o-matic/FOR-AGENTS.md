# zurp-o-matic: instructions for an agent

**Date**: 2027-01-02
**Last revision**: 2027-01-02
**Status**: active — what an agent that installs the engine on behalf of a human does, and what it asks the human for
**Referenced by**: `zurp-o-matic/FOR-AGENTS.fr.md` (its French version), `zurp-o-matic/INSTALL.md`, `zurp-o-matic/setup/README.md`, `zurp-o-matic/CHANGELOG.md`, the `README.md` of the engine's repository

**English** · [Français](FOR-AGENTS.fr.md)

The agent acts with the rights of a human. The steps are in [Installing zurp-o-matic](INSTALL.md), and
their details in the [setup guide](setup/README.md).

## Before acting

1. Read [Installing zurp-o-matic](INSTALL.md), and the sections of the guide its steps lead to.
2. Note what exists: organisation, repositories, rights of the account and of `gh`, version of Node.
3. Present a plan: repositories to create and their visibility, settings to change on GitHub, moment the site goes online, what becomes of seedfault after the check, what the human will do.
4. Have it accepted, once and for all. The agreement covers each action of the plan. An action outside the plan needs a new agreement.

## Who does what

| The agent, alone | The agent, once the plan is accepted | The human |
|---|---|---|
| Read, download, check | Create the repositories, and push to them | Create the organisation |
| Write and commit in the local clones | Configure Pages, the organisation and the repositories | Create the tokens, and paste them in their secrets |
| Build and test the site offline | Run a deployment | Log `gh` in, and change its rights |
| Read the deployments and their reports | Change the visibility of seedfault | Make the settings GitHub opens to its interface only ([§ 8.4](setup/README.md#84-the-check-list-of-a-finished-site)) |

## Presenting a token

One message per token ([§ 7.3](setup/README.md#73-readme_sync_token--the-deployment-pushes-to-orggithub), [§ 7.4](setup/README.md#74-zurp_site_dispatch--the-members-signal-the-site)), with the values of the organisation already written:

1. The address of the form filled in, and the repository to choose there.
2. What the token allows, on which repository, and until when.
3. The address of the form where to paste it, the exact name of the secret, and the repositories that get it.

The human copies the value from one form to the other, or gives it to `gh` in their own terminal. It never
goes through the conversation. The agent then checks that the secret exists, by its name:
`gh api /repos/<org>/<site repository>/actions/secrets`, and `…/actions/organization-secrets` for a secret of
the organisation.

## At the end

- The address of the site, and the result of the checks ([§ 8.2](setup/README.md#82-the-deployment), [§ 8.3](setup/README.md#83-the-installation-proven-and-seedfault-removed)).
- The repositories created, the settings changed, and any difference from the plan.
- The expiration date of each token.
- What waits for the human ([§ 8.4](setup/README.md#84-the-check-list-of-a-finished-site)).
