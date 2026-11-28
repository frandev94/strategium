---
name: strategium-theatre-generator
description: "Use to create or update a theatre: a user-level skill (theatre-<name>) that describes one ticketing workflow (tracker + code host + time records, e.g. GitHub+GitHub, Jira+GitLab) for any session and for Strategium runs; interviews the user, verifies every command, then writes the theatre from the common principles and the system adapters."
---

# Theatre generator

A **theatre** is a user-level skill named `theatre-<name>` that tells an agent how its owner works with tickets in one context: where the work comes from, how it is tracked, how code is delivered and where time goes. It is a complete workflow on its own (any omp session uses it when touching those systems) and it is also a Strategium theatre (a run loads it by name).

A theatre combines three systems, chosen separately:
- **tracker**: where tickets live (GitHub issues, Jira, GitLab issues);
- **code host**: where branches and PR/MRs live (GitHub, GitLab);
- **time**: where minutes go (GitHub issue fields, Jira worklog, a booking system, none).

The generated theatre belongs to the user, never to the plugin: it holds that user's repos, projects, fields and company details, which must not go to a public repo. This generator ships generic; it carries no personal data.

Supported out of the box: **GitHub issues + GitHub PRs + GitHub issue fields** (adapters below, verified against `gh` 2.106.0). **Jira + GitLab** needs the user's own tools and company details (`acli` or the Atlassian MCP, `glab`, site, projects, workflows): the adapters below are notes to verify on that machine, and writing that theatre is left to the user.

## Procedure

1. **Interview** (one short `ask` form; prefill what memory, existing skills or config already say and ask only the rest):
   - context name, a lower-case slug (letters, digits and `-`: `personal`, `work`, a client name) and when it applies (repo hosts, Jira site, key prefixes);
   - tracker, code host and time systems; the tool used for each (`gh`, `acli`, Atlassian MCP, `glab`, API token, web only) and whether it is installed and logged in (check, never log in for the user);
   - board columns in order, and who moves a ticket (agent, integration, user only);
   - fields that matter (priority, estimate, story points, booked/spent, dates) and which are required;
   - relationship kinds in use (blocks, relates, parent/sub-task, epic);
   - branch, commit and PR/MR title formats; draft or ready; who merges;
   - language of tickets, MRs and commits (and of the chat);
   - house rules: what the agent must never do there;
   - an existing skill or doc to start from (read it first; never guess its path).
2. **Verify every command** the theatre will name against the installed tool (`<tool> <command> --help`) or the official docs, and note the tool's version. A command that could not be verified is written with the word `unverified` next to it, never presented as fact.
3. **Write the theatre** to `<agent dir>/managed-skills/theatre-<name>/SKILL.md` (the agent dir is `PI_CODING_AGENT_DIR`, default `~/.omp/agent`; use `manage_skill` `create` or `update` when that tool exists) from the template below: the principles stated once in the theatre's words, every "how" taken from the matching adapters. No section left as a placeholder; a part the user did not answer becomes a short "ask the user" step. Never write inside the real plugin checkout.
4. **Show it**: the section list and the decisions taken, in the chat. Update an existing theatre in place; when it replaces an older workflow skill, move every rule over (none dropped) and delete the old skill only with the user's OK.

## Common principles (every theatre states these)

1. **The ticket is the unit of work.** One ticket per piece of work, small; big ones split into children (sub-issues, sub-tasks). Splits are proposed in a comment and created only with the user's OK.
2. **One card per piece of work.** The PR/MR is linked to the ticket (closing keyword or integration) and never gets a card of its own, unless it has no ticket.
3. **Single source of truth.** Each fact lives in one place (ticket field, label, board status); never a second field that repeats it.
4. **Tickets hold useful data, not a work log.** No "started" comments, copied plans, time reports or internal tool names (run keys, squads, agents, seals). Time goes only to the time system.
5. **Links are connected**: tracker references in the system's own form; code as permalinks to a commit with line ranges, checked before posting.
6. **Relationships are set, not only written.** On create or body change, every ticket the text names is classified: dependency → blocking link; slice → parent/child; anything else → text only (or the tracker's "relates" link when it has one). A dependency of one optional part does not block the whole ticket. Check the other direction, read the result back, and say in the chat what went where.
7. **Fields filled on create** (priority, estimate) by comparing with similar open tickets, with the reason in the chat; dates empty unless there is a deadline.
8. **Status flow** follows the board; automatic moves (integrations, workflows) are never done by hand.
9. **One summary comment per ticket** when the PR/MR opens or is marked ready, edited later instead of adding new ones: fixed by, what changes (permalinks), tests, not done and limits, merge conflicts.
10. **PR/MR body**: closing reference, the same summary, acceptance as a checklist, tests with exact counts and CI result. Screenshots attached through the host's attach feature, never committed to a branch.
11. **Shell safety**: texts from the tracker or host never go inline into a shell argument; bodies through files or quoted heredocs with a random terminator (`<<'EOF_<random>'`).
12. **Never** merge, close, transition to done, delete, or log in / refresh tokens without the user's explicit OK.

## Adapters

Each line says how it was checked. Re-check at generation: tools change.

### Tracker: GitHub issues (`gh`)
- Verified with `gh issue edit --help` (2.106.0): `--type <name>` / `--remove-type`; relationships `--add-blocked-by`, `--remove-blocked-by`, `--add-blocking`, `--parent`, `--remove-parent`, `--add-sub-issue`, `--remove-sub-issue` (numbers or URLs). No "related" kind in `gh`: related stays in text.
- Issue fields (`Booked`, `Spent`, priority…) and issue types are organization features: read them live through `gh api repos/OWNER/REPO/issue-field-values` (unverified here: check the endpoint, its API version header and the token scopes with `gh api --help` and the docs before writing it into a theatre). Never hard-code field or option ids; read them live.
- Board: GitHub Projects v2 through `gh project item-list`, `gh project field-list`, `gh project item-edit` (check each with `--help`); ids read live; built-in project workflows are read, never recreated by hand.

### Code host: GitHub (`gh`)
- Verified with `gh pr create --help`: `--draft`, `--body-file <file|->`; a PR that closes an issue says `Closes #n` (same repo) or `Closes OWNER/REPO#n` in its body.
- Verified with `gh pr comment --help`: `--attach './shot.png#alt text'` uploads an image or video; `gh pr checks` for CI.

### Time: GitHub issue fields
Number fields such as `Booked (min)` and `Spent (min)` on the issue; read the current value right before writing `old + minutes`. Same endpoint caveat as above (unverified until checked).

### Tracker: Jira (left to the user; verify on the machine)
- Tools: `acli jira workitem …` (Atlassian CLI) or the Atlassian MCP; check which is installed and the exact subcommands with `--help`.
- Relationships: issue links with named types (usually Blocks / is blocked by, Relates / relates to, Duplicate); sub-tasks under a parent; epics or the `parent` field. Jira has a real "relates to", so principle 6's "anything else" becomes a Relates link.
- Status changes are workflow transitions (the transition name or id, not the status name): read the available transitions first.
- Time: worklog on the work item (and Tempo if the site uses it). Fields (priority, estimate, labels, components): custom fields by id, read live.

### Code host: GitLab (left to the user; verify on the machine)
- Tools: `glab mr create --draft`, `glab mr note`, `glab ci status`; check with `--help`.
- With a GitLab↔Jira integration, the Jira key in the branch name, commit or MR title links the MR; closing keywords transition the ticket only if the integration is set up to (ask the user).
- GitLab issues: `Closes #n`; issue links, child tasks and epics depend on the tier.
- Screenshots go through an MR note upload, never committed to a branch.

### Time: a booking system
The day's booking gives the booked minutes. Details come from the user's own setup at generation; ask, never guess.

## Theatre template

Frontmatter is exactly this: `name` is `theatre-` plus the lower-case slug (letters, digits and `-`), and `description` is not empty. The plugin refuses a theatre whose `description` is empty or missing, or whose `name` differs from the folder name (a missing `name` falls back to the folder name).

```markdown
---
name: theatre-<name>
description: "Use when working with <tracker> tickets and <code host> PR/MRs in <context>; also the theatre for Strategium runs there."
---

# Theatre: <name>
When it applies: <hosts, sites, key prefixes>. Systems: tracker <x> (<tool>), code <y> (<tool>), time <z>.
Language: <tickets/MR/commits>; chat in <language>. Verified with <tool versions>.

## Rules            the 12 common principles, in this theatre's terms
## Tickets          create (type, fields, labels), read, comment, relationships (exact commands)
## Board and status columns, who moves what, exact transition commands, automations not to touch
## Code delivery    branch, commit, PR/MR title and body, draft/ready, CI, attachments
## Time             where minutes go and how
## Never            house rules

## Strategium       (the sections a run reads; the rest above applies too)
- Muster: work source, ticket text and acceptance, booked minutes, status change on start, chat language
- Repo: where repos live / how to clone
- Delivery: commit, MR and pipeline conventions (points to Code delivery)
- Records: where the log goes; how time is booked (points to Time)
- House rules: points to Never
- Extra skills: skills briefs must name, if any
```

Every item under `## Strategium` names the section of the theatre that answers it; a part with no answer says "none".

## Loading a theatre

- **In a run**: `/strategium <objective> <name>`, `theatre: <name>` in the prompt, or `STRATEGIUM_THEATRE=<name>` (`theatre-<name>` also works as the value). The plugin's own `strategium-<name>` wins when both exist; an unknown name is an `ERROR` listing where it looked.
- **In a plain session**: omp loads the skill by its `description` like any other user skill, so the agent follows it whenever the task touches those systems; `/skill:theatre-<name>` loads it by hand.
