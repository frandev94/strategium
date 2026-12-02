<h1 align="center">
  <picture>
    <source media="(prefers-color-scheme: dark)" srcset="docs/banner-dark.svg">
    <img src="docs/banner-light.svg" alt="Strategium: an orchestrator workflow for omp. The Captain plans, the squads build, you keep the seals." width="100%">
  </picture>
</h1>

<p align="center">
  <a href="https://github.com/frandev94/strategium/releases"><img alt="Latest release" src="https://img.shields.io/github/v/release/frandev94/strategium?style=for-the-badge&label=release&color=791E29&labelColor=180D10&logo=data:image%2Fsvg%2Bxml;base64,PHN2ZyBmaWxsPSIjQzVBMTVBIiB4bWxucz0iaHR0cDovL3d3dy53My5vcmcvMjAwMC9zdmciIGlkPSJtZGktc2t1bGwiIHZpZXdCb3g9IjAgMCAyNCAyNCI%2BPHBhdGggZD0iTTEyLDJBOSw5IDAgMCwwIDMsMTFDMywxNC4wMyA0LjUzLDE2LjgyIDcsMTguNDdWMjJIOVYxOUgxMVYyMkgxM1YxOUgxNVYyMkgxN1YxOC40NkMxOS40NywxNi44MSAyMSwxNCAyMSwxMUE5LDkgMCAwLDAgMTIsMk04LDExQTIsMiAwIDAsMSAxMCwxM0EyLDIgMCAwLDEgOCwxNUEyLDIgMCAwLDEgNiwxM0EyLDIgMCAwLDEgOCwxMU0xNiwxMUEyLDIgMCAwLDEgMTgsMTNBMiwyIDAgMCwxIDE2LDE1QTIsMiAwIDAsMSAxNCwxM0EyLDIgMCAwLDEgMTYsMTFNMTIsMTRMMTMuNSwxN0gxMC41TDEyLDE0WiIgLz48L3N2Zz4NCg%3D%3D"></a>
  <a href="https://omp.sh/"><img alt="omp plugin" src="https://img.shields.io/badge/omp-plugin-C5A15A?style=for-the-badge&labelColor=180D10"></a>
  <a href="LICENSE"><img alt="MIT licence" src="https://img.shields.io/github/license/frandev94/strategium?style=for-the-badge&color=281216&labelColor=180D10"></a>
</p>

<p align="center"><em>“A seal granted is a seal defended.”</em><br><sub>— thought for the day</sub></p>

<p align="center">Español: <a href="README.es.md">README.es.md</a></p>

**Strategium** is an orchestrator workflow for omp. The main session plans and delegates, specialised agents build and review, and you keep the seals. It works any objective: free text, a spec or plan file, or a ticket. **Ticketing is optional**, and with it comes a booking timer.

This is an **omp** plugin: it is installed, updated and run with omp, and it targets no other coding agent.

The plugin ships three things:

| Part | What it is |
|---|---|
| **Extension** | the `strategium` tool and the `/strategium` command: per-session claims, edit guard, optional booking timer |
| **Agents** | `battle-brother`, `veteran`, `librarian`, `apothecary`, `inquisitor`, `confessor`, `archmagos`, plus the bundled `scout` and `sonic` |
| **Skills** | `strategium`, `strategium-alarm`, `strategium-github`, `strategium-release`, `strategium-setup`, `strategium-study`, `strategium-theatre-generator`, `strategium-ui` |

## How a run works

The main session is the **Captain**: it never edits product code. It plans, delegates and guards the seals. You are the **Chapter Master**: only you grant a seal (Plan, Demo, Apply, MR, Commit, Review & merge).

```
Muster → Auspex → Scriptorium → Deployment → Skirmish → Inquisition → Extraction
```

1. **Muster** — the objective and the orders: Plan by default, Demo and MR when they apply (Demo when the objective has something to see running: a screen, an HTTP API, a DLL loaded by a host), and with ticketing the booking. You are asked only when there is a choice (a booking, a Demo or MR toggle, `Review & merge`, a theatre field or the Archmagos box); otherwise the run takes the defaults and goes straight to Auspex.
2. **Auspex** — scouts map the code the objective touches and the repo's check tiers (fast, squad, full); a `sonic` times the full checks on `main` as the baseline and marks a failure that passes on one rerun as flaky.
3. **Scriptorium** — one librarian writes a spec, 1–5 squads and a Merge bar; when the objective splits into areas, one librarian per area, then a lead merges the parts (with the Archmagos Dominus marked in Muster, an `archmagos` integrates the parts instead of the lead).
4. **Deployment** — one branch for the run, the squads declared with their files (the todo gets one item per squad); each isolated agent works in its own omp checkout.
5. **Skirmish** — a `battle-brother` implements each squad test-first with the fast and squad check tiers (the full checks stay with `sonic`); an `apothecary` tries to break the new tests, on the squads the apothecary level selects (`/strategium-config apothecary`, default `risk`) and within a fixed budget.
6. **Inquisition** — an `inquisitor` reviews the diff against the Merge bar and checks that every deleted or weakened test is still covered by another, and a `confessor` of another model family (when available) joins when the plan flags the diff as large or risky, or in the Review & merge loop; a `sonic` runs the repo's full checks and reports their times next to the baseline's.
7. **Extraction** — the commit and the merge request, after your seal. A run that changes a remote machine adds one Apply seal per environment (`staging`, `prod`) before the MR seal: you see a read-only dry run, the backup command and the rollback command, and only then (the guard refuses the grant until that Apply seal is completed) the Captain grants that environment's hosts to the guard, takes the backup, applies and checks the service (only the Captain applies; under Vox Silence nothing is applied). The seal is a tripwire, not a barrier: the Captain completes its item only after the user's OK, and `apply` does not check that the hosts belong to that environment; the muster file's `apply: <env> = ...` line does. The MR seal shows the decisions the builders took that the plan did not settle. With the optional `Review & merge` seal, a fresh inquisitor and confessor review the PR once CI is green, for at most 2 rounds, and a clean review ends in the merge.

```mermaid
%%{init: {"theme": "base", "themeVariables": {"lineColor": "#C5A15A", "edgeLabelBackground": "#281216", "textColor": "#E8DDC5", "fontFamily": "Georgia, serif"}}}%%
flowchart TB
  U(["Chapter Master · you"]) -->|"/strategium"| muster

  subgraph muster["I · MUSTER"]
    direction LR
    M["Captain<br/>objective · booking"] --> S0["Orders<br/>asked only when there is a choice"]
  end
  subgraph auspex["II · AUSPEX"]
    direction LR
    A1["scout ×1-3<br/>map the code"] --> A2["sonic<br/>timed baseline"]
  end
  subgraph scriptorium["III · SCRIPTORIUM"]
    direction LR
    L2["per-area librarians<br/>lead or archmagos"] --> SP{"seal Plan"}
    L1["librarian<br/>spec · squads · Merge bar"] --> SP
  end
  subgraph deployment["IV · DEPLOYMENT"]
    direction LR
    D{{"Captain<br/>branch · squads declared"}}
  end
  subgraph skirmish["V · SKIRMISH"]
    direction LR
    B1["battle-brother<br/>one per squad · tests first"] --> BF{"failed<br/>twice?"}
    BF -->|"no"| B3["apothecary<br/>mutants · fuzz"]
    BF -.->|"yes"| B2["veteran"] --> B3
  end
  subgraph inquisition["VI · INQUISITION"]
    direction LR
    Q1["inquisitor"] --> Q4["sonic<br/>full checks · times"]
    QF{"large or<br/>risky diff?"} -->|"yes"| Q2["confessor"] --> Q4
    QF -->|"no"| Q4
    QS{"auth or<br/>network?"} -->|"yes"| Q3["security-reviewer"] --> Q4
    QS -->|"no"| Q4
    Q4 --> SU{"seal Demo"}
  end
  subgraph extraction["VII · EXTRACTION"]
    direction LR
    X[/"commit · MR"/] --> SM{"seal MR"}
  end
  subgraph debrief["VIII · DEBRIEF"]
    direction LR
    F[/"debrief · day report"/]
  end

  muster --> auspex --> scriptorium --> deployment --> skirmish --> inquisition --> extraction --> debrief --> E(["end of run"])

  auspex <-.->|"Recon · 1/run"| scriptorium
  scriptorium <-.->|"Redraft · 1/run"| skirmish
  skirmish <-.->|"Penance · 2/squad · Retrial · 2/item"| inquisition
  inquisition -.->|"Stand down"| Y(["you"])

  classDef agent fill:#180D10,stroke:#C5A15A,color:#E8DDC5
  classDef seal fill:#791E29,stroke:#C5A15A,stroke-width:2px,color:#E8DDC5
  classDef you fill:#C5A15A,stroke:#791E29,stroke-width:2px,color:#180D10
  classDef station fill:#281216,stroke:#C5A15A,color:#C5A15A
  class M,S0,A1,A2,L1,L2,D,B1,B2,B3,Q1,Q2,Q3,Q4,X,F agent
  class SP,SU,SM seal
  class BF,QF,QS agent
  class U,E,Y you
  class muster,auspex,scriptorium,deployment,skirmish,inquisition,extraction,debrief station
  linkStyle 0 stroke:#C5A15A,color:#E8DDC5
  linkStyle 6,10,12,13,15 color:#E8DDC5
  linkStyle 7,26,27,28,29 stroke:#B8323F,stroke-width:2px,color:#E8DDC5
```

Station names, agent names and alerts have their own voice; the `archmagos` speaks in that voice only in chat and todo, never in the plan file. Tickets, commit messages and merge requests stay plain and professional.

### Going back

A run goes back instead of forward, and every return has a trigger, a target and a budget. When the budget is spent, the run stops and shows you what is open. The red arrows in the diagram above show the returns; the table gives the detail.

| Return | Trigger | Target | Budget |
|---|---|---|---|
| **Recon** | the map of the code is wrong | one more `scout` with that exact gap | 1 per run |
| **Redraft** | the plan is wrong, or a squad's acceptance check cannot be satisfied as written, or you reject the plan at seal Plan | back to Auspex first: one or two scouts refresh the map with what changed (a `## Redraft` section, never a full sweep). Then the same `librarian` re-plans the remaining work (with areas, only the affected area, then the lead merges again; on a run marked for the Archmagos Dominus, one new `archmagos` re-integrates only that area), and seal Plan is asked again | 1 per run |
| **Penance** | the code is wrong: check red, apothecary survivors or fuzz crashes, BLOCKING findings | a `battle-brother` fix run with every open finding ID in one brief, never the previous report; it first reproduces each finding, and one it cannot reproduce comes back NOT REPRODUCED | 2 rounds per squad, then one `veteran` run |
| **Retrial** | the fixed code needs a new look | the `inquisitor` again (the `confessor` re-checks its own IDs) on the open finding IDs and the fix range only, then `sonic` for the full checks | 2 rounds per Merge bar item |
| **Stand down** | the budget is spent, or the failure is not in the code | you, with the open items | — |

If the code can satisfy the squad's check as written, it is a penance; if it cannot, the squad was cut wrong and it is a redraft. A return past a granted seal breaks the seal (except the Review & merge loop), and it is asked for again. What already passed stays passed.

### The agents

The Captain plans and delegates; every other role is an agent it starts. Each one has a single job and a hard limit.

| Agent | Station | What it does | Never | Model / effort |
|---|---|---|---|---|
| <img src="docs/icons/shield-crown.svg" width="18" alt=""> **Captain** (main session) | all | plans, delegates, guards the seals, commits | edits product code | your session's model |
| <img src="docs/icons/radar.svg" width="18" alt=""> `scout` | Auspex | maps the code the objective touches; 1–3 at once, each with its own focus | writes files or runs bash | `@smol` / medium |
| <img src="docs/icons/book-open-page-variant.svg" width="18" alt=""> `librarian` | Scriptorium | writes the spec, the squads and the Merge bar; one per area when the objective splits, then a lead merges | edits repository files | `@plan` / high |
| <img src="docs/icons/head-cog.svg" width="18" alt=""> `archmagos` | Scriptorium | integrates the area plans into one, checking every assumption against the source; only when marked in Muster | edits, writes or starts agents | `@plan` / xhigh |
| <img src="docs/icons/shield-sword.svg" width="18" alt=""> `battle-brother` | Skirmish | builds one squad test-first with the fast and squad check tiers and reports red/green evidence | commits, touches files outside its squad or runs the full checks | its squad's [tier](#tiers) |
| <img src="docs/icons/sword-cross.svg" width="18" alt=""> `veteran` | Skirmish | rebuilds a squad that failed twice, after finding why | commits or runs the full checks | heavy tier (`@task:high`); escalation only |
| <img src="docs/icons/medical-bag.svg" width="18" alt=""> `apothecary` | Skirmish | mutates the squad's changed lines and fuzzes untrusted input, to show where the tests do not protect the code | edits the tests under audit, or leaves the tree changed | `@task` / medium |
| <img src="docs/icons/gavel.svg" width="18" alt=""> `inquisitor` | Inquisition | reviews the diff against the Merge bar and every deleted or weakened test; a PASS needs file:line or command evidence | edits, commits or pushes | `@slow` / high |
| <img src="docs/icons/book-cross.svg" width="18" alt=""> `confessor` | Inquisition | a second, independent review by another model family, when the plan flags the diff as large or risky, or in the Review & merge loop | reads the inquisitor's report | gpt-6-astra (else `@task`) / high |
| <img src="docs/icons/shield-search.svg" width="18" alt=""> `security-reviewer` | Inquisition | joins when the diff touches auth, external input, secrets or the network | edits | bundled, your session's model |
| <img src="docs/icons/skull.svg" width="18" alt=""> `sonic` | Auspex, Inquisition | runs the repo's full checks: the timed baseline first (a failure that passes on one rerun is flaky), the full checks at the end with their times next to the baseline's | fixes what fails | `@smol` / medium |

#### The Chapter

| Who | Rank | Department or organisation |
|---|---|---|
| You · the Captain (main session) | Chapter Master · Captain | Chapter Command |
| `scout` | Neophyte | 10th Company |
| `librarian` | Librarian (specialist) | Librarius |
| `battle-brother` | Battle-Brother | battle company |
| `veteran` | Battle-Brother (veteran) | 1st Company |
| `apothecary` | Apothecary (specialist) | Apothecarion |
| `task` | none (auxiliary), an Adept | Chapter Serfs (unrelated to the Mechanicus) |
| `sonic` | none (auxiliary), a Servitor | maintained by the Armoury |
| `archmagos` | Archmagos Dominus | Adeptus Mechanicus (external) |
| `inquisitor`, `security-reviewer` | Inquisitorial authority and auditor | Inquisition (external) |
| `confessor` | Confessor | Ecclesiarchy (external) |

The librarian, apothecary, inquisitor, confessor, archmagos and security-reviewer roles, and the `task` Adept, are thematic adaptations of their lore (the notes in [docs/chapter.md](docs/chapter.md) say how). The cockpit themes are colour schemes and change no term here. Rank, department and role are kept apart; the full roster is in [docs/chapter.md](docs/chapter.md). `task` is the omp agent for general delegated work.

#### Models

Agents pick their model through omp's role aliases, so you choose the models once in `~/.omp/agent/config.yml` and Strategium follows. Set the three roles it uses, without a `:level` suffix (a suffix overrides the effort of every agent on that role). A role you leave unset falls back to omp's built-ins: `plan` and `task` to your session's model, `slow` to your `default` (with neither set, to omp's slow list, which can mean the costliest model omp knows):

```yaml
modelRoles:
  plan: anthropic/claude-opus-5-5   # librarian, archmagos
  slow: anthropic/claude-opus-5-5   # inquisitor
  task: anthropic/claude-sonnet-5-5 # apothecary, confessor without Codex; standard and heavy tiers, veteran
```

The effort each agent asks for is in the table above. To move a single agent to another model, use `task.agentModelOverrides`, e.g. `inquisitor: anthropic/claude-sonnet-5-5`. During a run, `battle-brother` and `veteran` follow `STRATEGIUM_TIERS` instead: the hook's model replaces that override. The full recommended config and its reasons: [docs/models.md](docs/models.md); `/skill:strategium-setup` checks your roles against it.

#### Tiers

The plan gives every squad a cost tier with a one-line reason, and the plugin runs each `battle-brother` on its squad's tier, so one parallel batch can mix tiers. A tier is an omp model selector; its `:level` suffix sets the effort and beats the agent's own `thinkingLevel`.

| Tier | Default selector | For |
|---|---|---|
| `light` | `@smol:medium` | docs, prompts, renames, fixtures, mechanical edits with a clear check |
| `standard` | `@task:medium` | ordinary code with tests (the default for a squad with no tier) |
| `heavy` | `@task:high` | concurrency, security, parsers, CI workflows holding write tokens, code without tests, anything irreversible. Implementers (`battle-brother`, `veteran`) never use the `slow` role by default; reviewers keep theirs |

Seal Plan shows each squad's tier and a rough estimate (relative cost 1 / 3 / 10, about 5 / 10 / 20 minutes per squad, from the table in the skill), and you can change a tier there (`S2 heavy`) without a redraft. A squad whose builder failed gets its penance one tier up (heavy stays heavy, then the `veteran`) unless the Captain states a tier for it with `strategium` `name` and a reason: logic BLOCKING findings or a red check keep one tier up, survivors only or NON-BLOCKING findings run on the squad's own tier, a mechanical one-liner may go to light, and the debrief lists each stated tier with its reason; the reviewers keep their own tiers. Set `STRATEGIUM_TIERS` to change the selectors, and set the `smol` role, which `light` needs: see [docs/models.md](docs/models.md).

#### Ratings

The Captain rates each agent of the run from the reviewers' reports, with the `rate` action: `proven`, `proven-regression` or `corrupted`, with its evidence (1 to 8 items: finding IDs, the failing check or the breached rule), the model and the effort. The model and effort are the ones the Captain spawned it with (a builder's tier selector split at the colon: `@task:medium` is `@task` and `medium`); the plugin stores them and does not observe them.

| Rating | When |
|---|---|
| `corrupted` | a reproduced BLOCKING finding, an apothecary survivor or fuzz crash, a red acceptance check, or a rule breach (a commit, `git push`, a `gh` write, a write outside its worktree or scratch) |
| `proven-regression` | it passes, but a new BLOCKING finding landed on the lines a penance touched |
| `proven` | none of the above |

A NOT REPRODUCED finding does not count. The rating never comes from the agent's own report. A penance or veteran is a new agent and starts unrated; every agent keeps its own rating. `corrupted` is permanent for the rest of the run: that agent can only be rated `corrupted` again. Ratings live in the run file, survive an omp restart and a `redraft`, and show as a badge on the agent's row (and on its squad's row, for the squad's newest agent), in the `rating:` and `evidence:` lines of its detail, and in the debrief (`## Ratings`, per agent and per model + effort). A builder spawned by a blocking task is not in the cockpit registry, so its squad row shows no badge; the rating is still recorded. With names on, a `corrupted` rating on a squad's latest builder counts as a fall at the end of the run, even if its job ended `completed`; a corrupted first builder followed by a penance that is not corrupted stays a penance, and a builder retired by a redraft no longer counts.

After a `corrupted` rating, `rate` ends with a `LESSON` line reminding the Captain to write that agent's lesson to `local://<KEY>-lessons.md` (the plugin writes no file): one `## <agent id> · squad <id> · <model> <effort>` entry with `Findings:`, `Reproduction:`, `Tried:`, `Why it failed:` and `Do not:`, taken from the reviewers' reports and the checks, never from the agent's own report. The next round of that squad (a penance or the veteran) quotes the squad's lessons verbatim in its brief under `Lessons (do not repeat):`, never the raw report; `battle-brother` and `veteran` read that block first and do not repeat what it lists. A `corrupted` rating's first evidence item is `cause: <why it failed, at most 100 characters>`; when the first item does not start with `cause:`, the `LESSON` line ends with `; start evidence with cause: <why>`. A lesson is promoted to long-term memory only when the same failure (same cause, breached rule or failing check) shows in at least 2 runs: before `end` the Captain matches each lesson and `worked:` item against the `cause:` and `worked:` items of the kept debriefs and the host memory, and promotes it with the host's `learn` tool (the cause, the `Do not:` list and the run keys), or shows it to the user when there is no such tool; a first sighting is not promoted. Before `learn` it re-reads the lesson's evidence and drops or rewrites one the record contradicts, and with each promotion it proposes one concrete check (a test, a lint rule or a `git grep` in CI) that is never written without your OK; a penance brief also asks the builder for a same-cause sweep of the repo for each BLOCKING finding, reported in a `Same cause` table. A `proven` or `proven-regression` rating whose first evidence item is `worked: <what, at most 100 characters>` followed by its earlier evidence items (at most 8 in all) records an approach a reviewer confirmed (the `Confirmed approaches` line of the inquisitor or the confessor); it is promoted like a lesson when seen in 2 runs and never quoted under `Lessons (do not repeat):`.

#### Reuse

A squad's later round (a penance, or the veteran escalation) can start from a proven builder's work instead of from nothing. The Captain asks `reuse <squad>`; the plugin writes nothing and answers with up to 3 candidates, each an agent of this run rated `proven` that has ended (never `corrupted`, `proven-regression`, unrated or running; with names off only an async builder, which reaches the cockpit registry, can be offered: a builder from a blocking task is not in it) whose squad shares files with the target squad or, failing that, a directory: `REUSE squad <target>: <id> (squad <src>, shared files, <n> tokens); <id> (squad <src>, same area, usage unknown)`. Shared files come first, then the fewest used tokens (a proxy, since omp exposes no context fill to extensions). Without a candidate it answers `REUSE squad <target>: none (no proven builder of this run that has ended shares its files or area); spawn a fresh builder`.

With a candidate the new spawn is the agent the ladder calls for, with the brief line `Reuse: <id>`: it seeds the builder with that agent's commit(s), its final report (`agent://<id>`) and its history tail (`history://<id>:-60`), which it reads first. The reuse counts as that penance round and the tier still comes from the ladder (one tier up unless the Captain stated one, the veteran heavy), so a reuse follows the same rule as any other penance round. A `task` call whose brief or context names a `corrupted` agent in `Reuse:` is blocked, and so is `name` with a corrupted `source`. The scan reads one `Reuse:` per line (a markdown prefix such as `- ` or `**`, and `` `code` ``, `<angle>` or `agent://` around the id, are fine) and covers only the `task` tool call, not an eval `agent()` brief: spawn builders with `task` for the veto to hold. A squad that cannot pass as written is a redraft, not a corruption: its builder is not rated `corrupted` for that, and the re-planned squad starts at its planned tier. With names on, a reused brother keeps his surname (`PenitentLorenzo`) in the squad he joins; the squad's outcome stays with its first brother.

## Install

Strategium runs inside [omp](https://omp.sh/), our coding agent: install omp first.

**Let an agent do it:** paste this prompt into any coding agent with shell access. It installs omp when it is missing, then the plugin.

```text
Set up omp (https://omp.sh/) with the Strategium plugin on this machine.

1. Run `omp --version`. If omp is not found, install it:
   - macOS / Linux: curl -fsSL https://omp.sh/install | sh
   - Windows (PowerShell): irm https://omp.sh/install.ps1 | iex
   If `omp` is still not on PATH, open a new shell and try again. Stop and report if it still fails.
2. Run `git --version` and `bun --version`. If one is missing, tell me with its official install command; do not install it without asking.
3. Install the plugins (if one is already there, keep it and move on):
   omp plugin marketplace add addyosmani/agent-skills
   omp plugin install agent-skills@addy-agent-skills
   omp plugin marketplace add frandev94/strategium
   omp plugin install strategium@strategium
4. Verify with `omp plugin list` and `omp plugin doctor`.
5. Report a table: step, result, and the error output of any failure. Then tell me to open a fresh omp session and run /skill:strategium-setup.

Change no other omp settings, and do not remove or upgrade anything already installed.
```

**As a marketplace plugin:**

```
/marketplace add frandev94/strategium
/marketplace install strategium@strategium
```

From the shell: `omp plugin marketplace add frandev94/strategium` and `omp plugin install strategium@strategium`.

**Linked from a local checkout:**

```
omp plugin link /path/to/strategium
```

Then, in a fresh session, run `/skill:strategium-setup`. It checks the plugin, its dependencies, the tools and the configuration, and prints a table of what it did. omp 19 does not load a linked plugin's `rules/` into sessions, so the skill reads them from `rules/` itself.

> [!IMPORTANT]
> Restart omp afterwards: a plugin reload inside a running session does not mount the `strategium` tool.

### Requirements

| Needs | Why |
|---|---|
| `bun` | runs the alarm script, the timer alarms and the test suite |
| `git` | worktrees, branches, commits |
| `agent-skills` plugin | the skills the agents autoload (`omp plugin marketplace add addyosmani/agent-skills`, then `omp plugin install agent-skills@addy-agent-skills`) |
| `ponytail` plugin | recommended, smallest-diff mode for every agent |
| `obsidian-second-brain` plugin | optional, theatres that keep records in Obsidian |

## Usage

```
/strategium "free text" [theatre]   work an objective in your words
/strategium @path [theatre]         work a spec or an approved plan file
/strategium <key> [theatre]         work a ticket the theatre knows, or a short name
/strategium --vox-silence <task>    work an objective under Vox Silence (this run only)
/strategium-pause                   stop the clock
/strategium-resume [booked]         continue (a timed run passes today's booked minutes on a new day)
/strategium-add <min>               manual correction, negative to subtract
/strategium-status                  every run and its time
/strategium-config [notify on|off | sound on|off | toast on|off | volume <0-100> [preview] | idle <min> | archmagos on|off | vox-silence on|off | commit on|off | apothecary all|risk|untrusted|off | cockpit-key <key> | cockpit-theme <name>|default | relic on|off|default | servo-skull on|off|default | names on|off|default]  show the effective settings; notify, sound or toast on|off, the alarm's volume (preview plays it at that volume), the idle minutes, archmagos, vox-silence or commit on|off, or the apothecary level (all, risk, untrusted, off), for this session; cockpit-key <key> sets the cockpit key from the next omp start; cockpit-theme <name> sets the cockpit theme and applies it at once; relic on|off|default saves the worn relic look of the cockpit and applies it at once; servo-skull on|off|default saves the cockpit servo-skull switch and applies it at once; names on|off|default saves the agent names switch
/strategium-cockpit                 open the cockpit (also Alt+X, or the key set with cockpit-key)
/strategium-skull <question>        ask the servo-skull about the whole run (answer in the cockpit box, or here)
/strategium-end                     close the run and write its debrief
```

Free text needs the quotes, so it never clashes with a subcommand. Without a ticket, the librarian proposes the acceptance criteria and you confirm them at seal Plan, which cannot be skipped. The command begins the run at once, untimed, under a KEY taken from the objective (a key as given, a file's base name, or the free text's first words in kebab-case).

When a ticket has no acceptance criteria, the librarian also lists its gaps (missing criteria, a bug without a repro, unclear scope). Seal Plan shows the `## Strategium notes` block it would add to the issue; with the GitHub theatre, the "GitHub updates before the MR seal" box checked and write access, that block is appended to the issue body after the Plan OK, between two markers so a later run replaces only it, and the author's text is never rewritten.

When the plan reaches the Review line on size (400 production lines or 10 production files) and its squads group by their own criteria, the librarian adds a `Deliveries` section. Seal Plan shows the split; if you accept it, the GitHub theatre creates one sub-issue per delivery (reusing any that already exist) and the run builds only the first, with its branch and PR on that sub-issue (`Closes #<sub>`, `Part of #<parent>`). The run's key and its time stay on the parent. If you refuse, the theatre comments the refusal on the parent.

Every session owns one run, claimed atomically, so several omp sessions can work on different objectives at the same time. Closing a session pauses its run and releases the claim; reopening that session takes it back and resumes it on its own, unless you had paused it (`/strategium-pause`, action `stop`, the stand down). A timed run on a new day stays paused until today's booking is given. A run still counting at midnight goes on: its block ends at 00:00 in yesterday's day file and a new one starts at 00:00 today, so `status`, `report` and the footer keep counting; a timed run counts there without a booking and without the 50/80/100 alerts (footer `<elapsed> min · new day: /strategium-resume <min>`) until `/strategium-resume <min>` gives today's. The Captain cannot edit the run's repository: from `begin`, `edit` and `ast_edit` are hidden from the main session and agents outside the Strategium roster are refused; once `strategium repo` arms the guard, `ast_edit` and `write` are blocked inside the run's repo and its `<repo>-worktrees` folder, bash test and build runners and bash file writes are blocked (only redirects into `$TEMP`, `$TMP`, `$TMPDIR`, `%TEMP%`, `/tmp/`, `local://`, `out://`, `/dev/null` and file descriptors pass), and battle-brothers are refused until the plan's squads are declared (`strategium` `slices`; parallel squads must not share a file). From `begin`, with or without a repo, the guard also refuses remote access: `ssh`, `scp`, `sftp`, `rsync` with a `host:path` or `rsync://` operand (local-only rsync passes), `ansible` and `ansible-playbook` without `--check`, and `ssh://` paths in the file tools, behind the wrappers and `bash -c` it already unwraps. An agent reaches only the hosts the plan declared with `strategium` `targets` (a list that replaces the old one, shown in `status`); the Captain also reaches the host (or, for ansible, the exact inventory path) you granted with `strategium` `apply` (matched literally after normalisation, so an environment name matches nothing; it adds to the grant, `hosts: []` clears it; Captain only; the Captain records it once the run's `[seal] Apply <env>` item is completed, never under Vox Silence). An agent of the same omp process is judged by every run that process holds. The refusal names the missing `targets` declaration or Apply grant. Like the rest of the guard it is a pattern list, not a shell parser: it stops slips, not a determined workaround (an alias, `echo ssh h | bash` or a command inside `"$(…)"` are not seen). In omp's plan mode the run walks the same stations, but its todo holds only the ones that can run there: Muster (Orders without the Plan box), Auspex and Scriptorium, with the squads declared before `xd://propose`. The proposed plan opens with the stations already done and lists only what the approval starts. "Approve and execute" opens a fresh session and the run moves with it (booking, Archmagos mark and squads included); its todo holds Deployment onwards and starts at Deployment's first task. A plain `/new` leaves the run with its own session. To move a session to another objective (a sub-task, or the parent for coordination time) the tool has `switch <key>`: it ends the current run as a normal `end` (with its debrief) and begins `<key>` in one call, keeping the theatre and the repo. The new run is untimed unless `booked` is given (the old booking is never carried over; `booked` and `via` come only from the new key's own lookup), and a key held by another session is refused unless `takeover` names the holder. Returning to a key already begun today keeps that day's booking (pass `booked` only for a new one). The switch is refused while builders (battle-brothers, veterans) are still running, and it starts the run's budgets fresh (redraft, Archmagos mark, slices to declare again), so do not use it to get around them. The two halves are not atomic: a crash between them leaves the new key's claim; recover with `begin` on the new key: the same session needs no `takeover`; a new session passes `takeover` with the id named in the refusal. Add the ended key's minutes to its Spent, as Records does. A squad may carry `key`, the ticket it works for, in the `slices` action: it must be the run's own key or a key held with `hold (key, booked?, via?, takeover?)`, which claims another ticket for this run (same refusal and `takeover` as `begin`, per key, and its own booking for the day; none means untimed), or the call is refused, and `status`, the cockpit and the debrief show it only when it differs from the run's key.

The debrief: `end` (and `/strategium-end`) writes the run's report to `<state dir>/debriefs/<key, sanitised>-<8-hex>-<YYYY-MM-DDTHH-MM-SS>.md`, which stays after the run ends, and returns its path plus a short summary in chat (time, seals, spawns, cost). Its sections are time per station (active and paused minutes, adding up to the run's total), seals (asked, granted, wait), squads (builder runs, penances, veteran runs, last result, state) and agents spawned per role and the model requested (the selector Strategium asked of the host; the host may run another, so that column is not exact); every other number outside the Cost section is exact, read from the plugin's own records, and survive an omp restart. The Cost section lists, per agent, its tokens in, tokens out, cache and cost; per role, the agents, the cost and a bar comparing roles; and the run total. On a timed run it adds the cost per booked hour (the total over the minutes booked), and the chat summary gets a `COST` line. The figures are omp's list-price estimates: each agent's own spend as omp prices it, without its nested subagents', computed as omp's agent view computes it (tokens include nested subagents; cost does not). Agents only: the Captain's own session is not included, so the totals row reads `Total (agents)` and the chat line `COST (agents, list price)`; a run that used the cockpit servo-skull adds a `servo-skull` row (its squad cell reads `N calls` and the model the alias resolved to, e.g. `3 calls · <model id>`; tokens as an agent counts them, input only with cache apart; and its cost), the totals row then reads `Total (agents and servo-skull)` with `N + servo-skull` in the Agents column, and the note reads "Agents and the cockpit servo-skull only". A subscription plan pays differently. `?` means unknown (no usage recorded, or a model with no price in omp), never 0, and a total with unknown agents reads `$x + ?`. The Captain passes the numbers the agents reported in the optional `reported` parameter of `end` (`apothecary`: `killed`, `survived`, `crashes`; `review`: `pass`, `fail`, `opened`, `fixed`, `not_reproduced`); they show only in the `Apothecary (reported)` and `Review (reported)` sections, or as `Not reported.`. It then copies the file next to the run's other files with `cat "<path>" > local://<KEY>-debrief.md`.

<details>
<summary><strong>Idle pause, footer and cockpit</strong></summary>

Idle pause: when no agent works and nothing waits to run, the run's clock pauses after `STRATEGIUM_IDLE_MIN` idle minutes (default 3), the `idle` sound plays (with notifications on) and the footer shows it paused. The next turn resumes it on its own; the Captain does not call `start`. A run you paused by hand (`/strategium-pause`, action `stop`, the stand down) never resumes by itself. A question or a plan review waiting for you counts as busy: the clock keeps running and the `attention` alarm calls you (with notifications on). A timed run on a new day stays paused until today's booking is given.

Footer: the station shows as `<station> › <task>`, where `<task>` is the active todo task without its agent tag, cut to 32 characters with `…`. A seal keeps `⏳ seal <name>` with the whole name (`Demo (2)`); a return shows `↩ <station> › <task>`. The footer appears as soon as `/strategium` begins the run (`strategium: <KEY> · <elapsed> min`); once the skeleton's first task is started it shows e.g. `Muster › Objective`, then `Muster › Orders`. A `todo init` that rebuilds a run's todo does not move the footer (omp starts its first task by itself); the next `start` or `done` does. The exception is the hand-off after a plan approval, whose todo (Deployment onwards) replaces the plan-mode stations: the footer moves to its first task at once. When the terminal is wide enough (the footer text plus two spaces and the hint fit the width) the line ends, flush right, with the hint that names the cockpit key (`ALT + X to enter cockpit` by default); narrower, or with an unknown width, there is no hint. The width is read on each footer draw (every minute and on each status change), not on resize.

Cockpit: `/strategium-cockpit` (or Alt+X, or your cockpit key) opens the full-screen overlay (it covers the prompt, the todo list and the transcript until Esc or `q` closes it; it also closes by itself when the agent asks you something, asks to approve a tool or opens a plan review) while this session has a run open: the key, the clock and the seals on top as a chain (`✠ Plan → ○ Demo`, no row when the run has no seals), under them a status line (`▶ AGENT AT WORK` while a turn runs or a background job such as an async subagent, a bash job or an eval job is still running, `○ VOX OPEN · esc to give orders` in gold when the agent has stopped, no job is running and the prompt is free for your orders; a dialog from another extension has no event, so it is not announced), then one station as a title (by default the active one: the first phase with a running todo task, else the first with a waiting one; ←/→ browse the others, see the keys below) (`▶` running, `↶` after a return, `○` waiting; a waiting seal adds `· seal <name> awaits you`), one box per agent type present in it, and the latest chronicle entries. The boxes, in this order, take the todo tasks with that tag and the agents deployed in that station: CAPTAIN, SCOUTS, LIBRARIANS (also `[archmagos]`), BATTLE-BROTHERS (also `[veteran]`), APOTHECARIES, INQUISITOR, SECURITY-REVIEWER, SONIC and ADEPTS (`[task]`). A box shows only when the station has a task or an agent of its type. Each line has its state mark: `▶` running, `✓` done, `○` waiting, `✗` failed; BATTLE-BROTHERS lines carry `†` (or `‡` for a veteran), and add one `squad <id> …` line per declared squad. Lines run `▶`, `✗`, `○`, then `✓`; a box shows at most 8 lines (fewer in a short window, so the chronicle keeps 5 rows) and its last line counts the rest, e.g. `+5 more (3 done, 2 idle)`. Keys: ↑/↓ move a gold `▸` cursor over the box lines and the chronicle entries (nothing is selected when the cockpit opens; the first ↑, ↓ or Tab selects a line, and the cursor follows its line when the run changes); a selected line that a box would hide stays drawn, and the `+k more` row counts the rest; Tab jumps to the first line of the next box; ←/→ show the previous or next station, and the title then reads `<mark> <station> · viewing · active: <active station>`; Home returns to the active station, which the cockpit also does by itself when the run moves to another station. Enter opens the detail of the selected line in place of the boxes and the chronicle: a squad shows its files, `parallel`, tier and the agents that ran it (battle-brother, penances and the veteran) with their results; an agent its role, id, station, elapsed time, state, live status (progress, ETA, intent, signalled line), cost and tokens; a seal the whole panel; a chronicle entry its full text, uncut; a task its text; ↑/↓ scroll a long detail. Enter in an agent detail, or in a squad detail with at least one agent (it opens the squad's newest agent, the last one deployed), opens `TRANSCRIPT <id>` in place of the detail: the agent's own conversation, read-only, from the newest row up (↑/↓ scroll, it follows new entries while the file grows, re-read at most once a second and only when it changed). The rows are `user: <brief>` (the Captain's brief, not you), the assistant's text, `→ <tool> <intent>` for a tool call and `← <tool> ok: <first line>` or `← <tool> error: <first line>` for its result; thinking blocks are never shown. A done or failed agent adds `final answer:` and its answer file, or `no final answer file`. When there is nothing to show, one line says why: `no session file: this session is not saved, so its agents' transcripts are not either`, `<id>: a nested agent; its transcript is not read`, `<id>: not a transcript id`, `no transcript yet: omp writes it after the agent's first reply`, `transcript unreadable: <code>` or `no messages yet`. The title is `TRANSCRIPT <id>` (plus ` · a–b/n` when rows are hidden) and the footer `esc/bksp back · q close · ↑↓ scroll`; the agent and squad details show `enter transcript` in theirs. Only the last 512 KiB of the transcript (plus up to the first 512 KiB of its head, for the brief) and the first 64 KiB of the answer are read (when bytes were skipped, `… earlier entries not shown` leads the rows, under the agent's brief, the first `user` message of the log, looked for in the first 512 KiB, 64 KiB at a time), at most the newest 1000 rows are kept, each row is cut at 400 characters and each text block at 40 lines, control and bidi characters become spaces, and symlinks and other non-regular files are refused. The Enter that opens a transcript is the one keypress that reads a file (that agent's transcript and answer); every other key reads none, an open transcript is looked at again at most once per second and read again only when a file changed, and closing the transcript drops what it read. Backspace or Esc go back one level (from a transcript to the detail it came from, with its scroll), with the cursor on the same line as before. `q` closes the cockpit in one press from any level, and Esc closes it from the top level (so twice from a detail, three times from a transcript), whatever the cursor or the station. On wide terminals the footer lists the keys (`esc/q close · ↑↓ line · ←→ station · tab box · home active · enter open`; in a detail, `esc/bksp back · q close · ↑↓ scroll`). The cursor is not saved: a reopened cockpit starts with no selection on the active station. A granted seal turns ✠ and, with notifications on, plays the `done` sound. While a seal waits, a full-width panel under the station title shows what the Captain prepared for it (the Captain fills it with the `seal` action; without it the panel shows `the details are in the Captain's message`); no panel when nothing waits. The chronicle (newest 200 entries), the list of deployed agents, the squad marks and the seal panel lines are saved with the run, so they survive an omp restart; ending the run clears them; an agent launched from eval stays `▶` until the eval cell that waits for it returns, or until omp delivers its result, then turns `✓` or `✗`. Colours are truecolor when the terminal supports it and 256-colour otherwise. Under each running agent or squad the cockpit draws a row with its elapsed time, its cost (`10m · $0.42 · …`, or `$?` while no usage is known) and, from the agent's own todo list, `done/total · ~ETA · current task`, or else its last intent (the tool name when intent tracing is off); the row follows the agent's own file, so it updates while the parent's turn waits. An agent that has made its first tool call and then has none in flight and none ended for 5 min turns gold with `stalled Nm` and logs one chronicle entry (a long `bun test` is not stalled; a later tool call ends the stall). A subagent can also call `strategium` `signal` (`pct`, `eta_min`, `line`, `blocked`) to write its own row: `line` replaces the current task or intent, `eta_min` the computed ETA and `pct` the `done/total`; `blocked: true` turns the row gold, logs one chronicle entry and rings the `attention` alarm once per block (every transition into blocked rings once); a blocked row with nothing in flight for 5 min is also marked stalled. The Captain learns of a block from the user or from the chronicle entry `blocked: <line>` and can read the agent's progress at `agent://<id>`. The main session cannot call `signal`, and it never names another agent. An eval agent that has no host id, or a subagent in another OS process, shows its elapsed time only. The cockpit still cannot show test or mutant counts. The cockpit draws Nerd Font glyphs with `STRATEGIUM_GLYPHS=1` and plain symbols otherwise, never emoji. The colours come from a theme: `blood-angels` by default (a dark Night background that fills the overlay to its full width), `ultramarines`, `dark-angels`, or `cogitator`, the previous palette on the terminal's own background. `/strategium-config cockpit-theme <name>` saves the choice and applies it at once, with no restart (`cockpit-theme default` deletes the saved choice, so the theme falls back to `STRATEGIUM_COCKPIT_THEME` if set, else `blood-angels`). When the run ends with the cockpit open (`end`, `/strategium-end`), the overlay stays up as a final screen: the `DEBRIEF` file line, time per station, seals, spawns and cost, `PR merged` when the run recorded its merge (names on or a vault set), and `esc/q close` (any other key does nothing); with the cockpit closed nothing opens. A `switch` or a new `begin` replaces the final screen with the new run's live cockpit, and `/strategium-cockpit` with no run still only warns.

Relic look (off by default): `/strategium-config relic on` gives the cockpit a worn techno-relic finish: the border and rule runs get broken stretches and rivets, truecolor terminals add a gold tarnish with faint scanlines, and blank space gets a few scratches. It applies only to the wide layout (72 columns or more), draws nothing over text, and is seeded by the run key, so a redraw never changes it. `relic off` stops it, `relic default` drops the saved choice, and `STRATEGIUM_RELIC` sets it when nothing is saved. With it off the cockpit looks exactly as before.

Agent names (off by default): `/strategium-config names on` makes the plugin hand out a lore name to every agent of the run through the `strategium` tool's `name` action: `BrotherLorenzo` for a squad's first builder, `PenitentLorenzo` for its penance, `VeteranLorenzo` for the veteran, and a title of its own for each other role (see `docs/chapter.md`). A name is unique inside the run, has no digits except a `sonic` servitor's designation, is at most 28 characters and survives an omp restart. With names on, a spawn whose name the plugin did not hand out is refused with the reason naming the action; with names off no lore name is checked. `names off` stops it, `names default` drops the saved choice, and `STRATEGIUM_NAMES` sets it when nothing is saved. After a refused spawn omp may show the retried id as `Name-2` (omp's suffix); the plugin maps it back to the name. With names on, a roster keeps each brother's service record (squads passed on the first build, penances, saves by the veteran, falls, and the honours Purity Seal, Iron Halo, Laurel Imperialis and Crux Terminatus; see `docs/chapter.md`) in `roster.json` in the state directory, shared by every omp session. A new squad's surname goes to the best available brother, skipping the corrupted ones (3 falls, or more penances than passes after 5 squads: kept in reserve, honours kept) and any brother on campaign in another session's open run; a pool name is recruited only when none is left. Two sessions never get the same brother: allocation and the record are written under a lock (`roster.lock`), and the record is written when the run ends. A roster the plugin cannot read (bad JSON, wrong version, an invalid name or counter, over 256 KiB) is never overwritten: a `WARN` line says so, names come from the pool, and you fix or delete the file. The plugin sees the agent's job status, not the reviewers' verdict, so a builder that returns `completed` counts as passed, and the Laurel Imperialis needs the merge to run as `gh pr merge` or `glab mr merge` from the Captain's own shell (a merge elsewhere earns none). With names off no roster is read or written.

Once squads are declared, an unnamed `battle-brother` or `veteran` item is refused at the call even with names off, and a builder spawn (task, eval `agent(label=…)` or workpool) whose key matches no squad is refused at spawn: its `name` must be the squad id.

With names on, the cockpit shows each squad's builder by name with the badges of his record (`PenitentLorenzo ✠4 ☉1 ❦1 · squad alpha forging`), the squad's detail shows the record, the chronicle writes agents by name, and the debrief and the `end` result list the run's honours and falls (see `docs/chapter.md`).

Roster details: a brother's squad in another session's run holds him until that run ends, is redrafted, loses its claim, or stays silent for 24 hours (a paused run may not beat). A builder that ends `aborted` or `cancelled` leaves its squad without an outcome; a fall is `failed` or a `corrupted` rating on the squad's latest builder (see Ratings). The Laurel counts only a `gh pr merge` or `glab mr merge` that starts the command (after any `cd … &&`), without `--auto`, `--help`, `-h`, a pipe or `;`, runs in the foreground and succeeds. A busy roster lock when names are handed out gives pool names with a `WARN`; at `end` it is waited for 12 s, and a roster still busy then loses that run's record (`WARN ROSTER not written`). A lock whose process is gone is taken at once. A `begin` takeover drops the old run, so its record is lost: end it with `end` plus takeover first if it should count. A merge that only schedules (glab auto-merge, a merge queue) still counts, and a `&` that backgrounds the command is not a foreground merge.

Tally: at `end`, every rated builder with a known squad adds one count to `<state dir>/tally.json` under (model, effort, squad kind), as `proven`, `proven-regression` or `corrupted`; the kind comes from the squad's files (`workflow`, `docs`, `ui` or `code`). The file is written under the same lock as the roster, atomically, and works with names off; an unreadable one gives `WARN TALLY not written` and never stops the end. `strategium` `report` (without a date) lists `TALLY <model> <effort> <kind>: proven <p>, proven-regression <r>, corrupted <c>` per row and, when a tier of that kind failed most of at least 3 ratings, `PROPOSE <kind> squads: default tier <next> (now <t>: …)`. Muster offers each proposal as an unchecked field of the Orders ask; an accepted one goes into the librarian's brief. Deleting `tally.json` resets it. The tally has no run dimension, so the ratings of one run can already trigger a proposal; the user decides whether to accept it. A proposal is skipped while a heavier tier of that kind already has at least 3 results (adopted): a lone row, such as one penance, does not mute it, and only a failure there (3 or more results, corrupted the majority) proposes the next step. A rated builder whose squad cannot be resolved is not counted: `TALLY recorded <n> rating(s) (<k> skipped)`. Computing the tally never stops `end`: any failure gives `WARN TALLY not written`. On a busy lock the worst case is 12 s for the roster (names on) plus 2 s for the tally, or 12 s for the tally alone with names off.

Servo-skull (off by default): `/strategium-config servo-skull on` makes a fast model write one or two spoken-style sentences about how the current station is going, drawn in a `SERVO-SKULL` box between the boxes and the CHRONICLE (below 72 columns, one `servo-skull: …` line under the header; the detail and transcript views hide it). It runs only while the cockpit is open and makes at most one call per interval (`STRATEGIUM_SERVO_SKULL_EVERY_MIN`, default 1 minute), and only when the station state changed since the last attempt; closing the cockpit aborts the call in flight. The model is an omp role alias (`STRATEGIUM_SERVO_SKULL_MODEL`, default `@smol`, must start with `@`), so Strategium names no model id. It reads only what the cockpit already holds in memory, the agents' status lines and the chronicle, cleaned of control characters and cut to size; it never reads transcripts, never writes to or asks the agents, and keeps no summary across an omp restart. Its spend (cost at omp's list price, tokens, calls) is summed per run and shows as a `servo-skull` row in the run report; it does not count towards `Spent (min)`. When it has nothing to show, the box holds one dim row: `listening…`, `nothing new`, `no model for <alias>`, `no auth`, `call failed: <reason>` (or plain `call failed` when there is none) or `not a role alias: <value>`. `servo-skull off` stops it, `servo-skull default` drops the saved choice, and `STRATEGIUM_SERVO_SKULL` sets it when nothing is saved. With it off the cockpit looks exactly as before and no model call is made. `/strategium-skull <question>` asks it about the whole run instead: every station so far, every agent in the registry (role, name, state, squad, last line, cost), the chronicle, seals, returns and the time against the booking, all from the cockpit's own state (no transcripts, no asking agents; everything agents wrote is untrusted data the model is told not to obey). It uses the same model alias and counts in the debrief's `servo-skull` row, with no cap of its own (each answer is asked by you): each question is one paid model call at the alias's price, with up to about 8k tokens of facts. `/strategium-config` shows `· ask: /strategium-skull <question>` on its servo-skull line while it is on. The answer shows in the cockpit's `SERVO-SKULL` box, titled `answer to "<question>"`, until the next summary replaces it, and in the chat when the cockpit does not show the box (closed, under 72 columns, or a detail view open); with the servo-skull off it says how to turn it on.

Vault records (off by default): `/strategium-config vault <absolute folder>` makes the plugin append one line per run event to your notes vault's daily note, so the run shows up in your log without you typing it. `vault off` stops it, `vault default` drops the saved choice (a saved `off` wins over the variable), and `STRATEGIUM_VAULT` sets the folder when nothing is saved. A relative path is refused; a folder that does not exist yet is accepted and reported at the first event. Surrounding double quotes are stripped. With it off nothing is written, no notice is shown and a run's output and run file are unchanged. Four events are recorded, each with the real local time: `run begun`, `seal <id> granted` (one per seal), `PR opened <url>` (the first `gh pr create` or `glab mr create` the Captain runs successfully, just `PR opened` when its output has no URL) and `run ended[, PR merged] (<a> min active, <p> min paused)`. A run that crosses midnight writes each line into its own day's note. The PR line is recorded when the create command starts its own line (a leading `title=$(cat <<'X' … X)` assignment is fine, and so is a `cd … &&` prefix); `git push && gh pr create` on one line is not recorded, and neither is a create with `-w`, `--web` or `--dry-run`, or one followed by other commands. Subagents never write.

The vault says where and how to write in a contract file, `<vault>/.strategium.json` (a regular file, at most 16 KiB; keys it does not know are ignored; it is read on every event, so a fix takes effect at the next one):

```json
{"daily":"Daily/{date}.md","heading":"## 📝 Log","line":"- {time} - Strategium {key}: {text}","createDaily":true,"notes":["Projects/*.md","Hosts/**/*.md"],"noteHeading":"## Work log"}
```

- `daily`: a relative path with `/` or `\`, ending in `.md` and containing `{date}` (the local `YYYY-MM-DD`). No segment may be empty, `.`, `..`, start with a dot (so `.obsidian` and `.git` stay out) or hold `:` `<` `>` `"` `|` `?` `*`. The file must resolve inside the vault: a symlink or junction that leaves it is refused, and an existing daily that is not a regular file (or is over 4 MiB or not UTF-8) is left untouched. A missing daily is not created unless the contract has `"createDaily": true` (your notes app's template or daily review normally creates it): without it the event is skipped with the warning `daily missing`; with it the daily and its folders are created. A segment may not end in a space or a dot.
- `heading`: one markdown heading line, `#` to `######`, e.g. `## 📝 Log`.
- `notes` (optional): a list of 1 to 32 relative `.md` globs naming the notes `record` may append to (see below). Same segment rules as `daily` (`/` or `\`, at most 200 characters, no empty, dot-led or space/dot-ended segment, none of `:` `<` `>` `"` `|` `?` `\0`); `*` stands for any characters inside one segment, `**` is allowed only as a whole segment (zero or more folders); `?`, `[]` and `{}` are not wildcards and are refused. One bad glob makes the whole contract invalid (`contract invalid: notes must be a list of 1 to 32 relative .md globs (* within a segment, ** as a whole segment)`). Without `notes`, `record` writes only the daily.
- `noteHeading` (optional): one markdown heading line, same rule as `heading`. A note line goes under that heading as for the daily (the heading is added at the end of the note when missing); without `noteHeading` the line is added after the note's last line, with the note's line endings and BOM and no heading.
- `line`: one line that contains `{text}` and no `{word}` other than `{time}` (local `HH:MM`), `{key}` (the run key) and `{text}` (the event), and does not start with `#`. With the example, the first event reads `- 05:12 - Strategium 151: run begun`.

The line goes under the first line that equals the heading, after the last non-blank line of that section (before the next heading of the same or higher level); when the heading is missing, the heading and the line are added at the end; fenced code blocks (``` or ~~~) are never read as headings. A mid-file insert re-checks the daily's size and modification time just before writing, redoes the insert once if it changed, and replaces the file through a temp file in the state folder, restoring the old bytes if the write fails. Lines already in the daily are never changed, and the file keeps its line endings and BOM. A line is written at most once: the event ids (`begin`, `seal:<id>`, `pr`) are kept in the run file, so an omp restart, a same-key `begin`, a takeover, a plan hand-off or a replayed result adds no duplicate. When the folder is unreachable, the contract is missing or invalid, the daily cannot be written or another run holds the write lock, the run goes on as usual and you get one warning per run (`Strategium cannot write to the vault <dir>: <reason>. The run goes on, but this event is not in the vault; fix the folder or run /strategium-config vault off.`); that event's line is lost, not retried. The plugin writes only the daily note and, through `record`, the notes the contract lists, and the lines it writes by itself carry only the run key, the seal id, the PR URL and the time summary: never an environment value or a secret.

Captain entries (`record`): the Captain adds judgement lines with the `strategium` action `record` (`text`, and `note` optional), so the vault's contract, the secret filter and the path checks sit in one place and the plugin does the writing. It needs an active run of the session (its key fills `{key}`) and a vault set; it is Captain only (a subagent gets `ERROR strategium tool is for the main session only`). Each call writes one line in the contract's format with the real local time to the daily and, when `note` is given, to that note too; entries are not deduplicated (two identical calls add two lines) and show no notice. `note` is a vault-relative path that must match one of the contract's `notes` globs (matched by path segments, no regular expression; case is folded on Windows and macOS), must resolve inside the vault (a symlink or junction that leaves it is refused), must be an existing regular file (a note is never created) and may not be today's daily. Nothing is written until every check passes, in this order: run, text, secret filter, vault, contract, note. The first output line decides: `RECORDED daily` (plus `RECORDED note <note>` with a note); `ERROR record needs text`; `ERROR no active run in this session`; `ERROR no vault set (/strategium-config vault <absolute folder>)`; `ERROR vault <dir>: <reason>`; `ERROR record refused: note <note>: <reason>; nothing was written`; `ERROR the text looks like a secret (<kind>); nothing was written; rephrase without the value`. The only partial result is a note that fails at write time (over 4 MiB, not UTF-8, busy, changed while writing): the output is `RECORDED daily` then `ERROR note <note>: <reason>; the daily line stays`.

`record` refuses text longer than 200 characters (after trimming) with `ERROR record needs text of at most 200 characters` and writes nothing; a `note` that is a folder or any other non-regular file is refused as `not a regular file`, also before anything is written; a path with a control character (`\x00` to `\x1f`) is not a valid note or daily path.

Secret filter: `record` refuses text that looks like a secret and never echoes the matched text. `<kind>` is `token` (GitHub, GitLab, `sk-` style (only at the start of a word, so `task-…` passes), Slack, AWS, Google, npm, JWT and `Bearer` tokens), `private key` (a PEM header), `NAME=value` (an upper-case name of 3 or more characters glued to `=` and a value), `credential` (a word such as password, secret or api key followed by `=`, or by `:` and a long value) or `key-like string` (a run of 32 or more letters, digits, `+` or `=` mixing upper case, lower case and digits; `/`, `\`, `.`, `-` and `_` end a run, so paths, URLs and slugs pass, and so do hex hashes and UUIDs). It is a filter, not a guarantee. Known false positives, refused although harmless: `NAME=value` prose such as `NODE_ENV=production` (write `NODE_ENV set to production`), `token: <16 or more characters without a space>` (put a space or a word after `token:`), `Bearer <16 or more characters>` (reword, e.g. `bearer scheme`), and a long camelCase identifier with a digit such as `recordLineWithBeforeWriteCopyPass2` (split it or shorten it). A key with `/`, `-` or `_` inside is not caught unless it comes with a name (`NAME=…`, `token: …`), so never paste one. The scan is linear in the text length.

Guard: `record` writes from the plugin process, not through a tool call of the Captain, so the edit guard needs no exception and is unchanged. During a run it refuses bash commands that write files (`rm`, `mv`, `cp`, `touch`, `tee`, `sed -i`, writing `git` commands, redirects) and lets only redirects to scratch places (`$TEMP`, `/tmp`, `local://`, `out://`) pass; write/edit targets inside the repo and its worktrees are refused. The write and edit tools and the obsidian MCP still reach the vault, so `record` is the recommended way in, not a security boundary: it reaches only the contract's daily and `notes`.

</details>

> [!WARNING]
> A select or confirm dialog that another extension opens while the cockpit is up gets no keys and stays stuck, even after Esc or `q` (omp gives the focus back to the editor), so close the cockpit before running such a command.

> [!TIP]
> With Caps Lock on, Alt+X arrives as Alt+Shift+X, which the cockpit key does not match, so the cockpit does not open: use `/strategium-cockpit`, or set another key with `/strategium-config cockpit-key <key>` (or `STRATEGIUM_COCKPIT_KEY`), e.g. `f8`, which Caps Lock does not change; a key omp or another extension already holds is reported at start.

### Ticketing (optional)

A run is **timed** when its objective is a ticket of a theatre, or when you give it a booking (in Muster, or later). The **booking** is the time budget for today: the timer fires at 50 %, 80 % and 100 % of it — the highest threshold it crosses, so a run that starts past 50 % goes straight to the next one. At 100 % the Captain stands down: it stops starting agents and reports what is done and what is left. Each day is its own shift with its own booking.

An **untimed** run still counts its time (`status`, `report`), with no alerts, no stand down and no shifts.

A sub-task has no booking of its own, so the theatre resolves one and passes `booked` plus `via {key, reason}` to `begin` or `switch`. `reason` is `parent booking` (a real sub-task takes its parent's booking, `via.key` = the parent; a story never takes its epic's) or `estimate` (the ticket's remaining estimate: Original Estimate − time logged − today's minutes, `via.key` = that ticket). Without either, the run stays untimed (said out loud, never the parent's whole budget); a parent that cannot be read goes back to the "not booked today" question, never a guessed parent. Time spent coordinating or on a shared MR is a `switch` to the parent key with its own booking. `via` only works with `booked`: a `via` alone or a malformed one answers one `ERROR` line and changes nothing; a `begin`, `start` or `switch` with `booked` and no `via` is an own booking and drops it. Keys booked through the same parent share that booking's alerts: 50/80/100 % fire once for the group on the sum of their minutes today (the parent's own time included), whichever session ticks first; an `estimate` never pools. `status` shows ` via <P> (<reason>)` on the key's line (plus ` · shared <P> <el>/<booked> min (<pct>%)` when pooled), `report` adds a `VIA <KEY> <P> (<reason>)` line before `TOTAL`, and `TIMER` adds ` via <P> (shared <k>+<k>)`. A new day drops `via`: look the booking up again and call `begin` on the same key with `booked` and `via`. Group minutes are wall time: the union of the group keys' spans (keys running at once count once) plus each key's prior and adjustments. Only the session whose tick comes first sends the group's TIMER message; the others see it in the footer. Minutes a key logged under its own booking before joining a group count toward the group once it joins. The debrief's per-key booked cost uses the parent's full booking for each sub-task (known limit).

When two or more tickets run at once, `report` adds, after its `OVERLAP <n> min` line, one `OVERLAP <key>+<key> HH:MM-HH:MM (<n> min, <n> each)` line per interval in which the same keys ran together (an interval still open ends in `now`, or at 23:59 on a past day) and one `SPLIT <key> <n> min` line per key: its measured minutes with every overlap shared equally among the keys in it, so the totals add up to the wall time of the union of the blocks. Minutes are floored, so the sum can fall up to one minute per key short of it. Prior and adjustments stay out of the split. Without an overlap the report is unchanged.

A held key counts only while an agent of one of its squads runs and the run's clock runs; `switch` to a held key (or back to the run's key) moves the Captain's focus without ending the run, and the focus key counts like the run's key. Stop, pause, idle, shutdown and `end` stop every key; `end` and shutdown release them, and reopening the session takes them back. The 50/80/100 alerts use the minutes split equally among the run's keys open at the same time, so they never add up to more than the wall time; book each key from its `SPLIT` line. `report` itself is unchanged.

### Configuration

| Variable | Meaning |
|---|---|
| `STRATEGIUM_THEATRE` | default theatre for `/strategium`; empty → the GitHub theatre when the run's repo is on GitHub |
| `STRATEGIUM_STATE_DIR` | where the session state lives (default `~/.omp/agent/state/strategium`) |
| `STRATEGIUM_GLYPHS` | `1` to use Nerd Font glyphs instead of emoji |
| `STRATEGIUM_NOTIFY` | `1` turns on the alarm (its sound and desktop notifications, each with its own switch); off by default, and off means neither; `/strategium-config notify on` or `off` overrides it for the session |
| `STRATEGIUM_SOUND` | the alarm's sound; on by default, `0` turns it off (a toast-only alert needs no audio player); `/strategium-config sound on` or `off` overrides it for the session |
| `STRATEGIUM_VOLUME` | the alarm's volume, `0` to `100`; default `20`; `/strategium-config volume <n>` overrides it for the session, `volume <n> preview` (or `volume preview`) also plays it |
| `STRATEGIUM_TOAST` | the desktop notification (Windows toast, macOS notification, `notify-send`); on by default, `0` turns it off; `/strategium-config toast on` or `off` overrides it for the session |
| `STRATEGIUM_IDLE_MIN` | whole minutes without work before the run's clock pauses; default `3`, `0` turns it off; `/strategium-config idle <min>` overrides it for the session |
| `STRATEGIUM_ARCHMAGOS` | `1` lets a run mark the Archmagos Dominus in Muster; off by default; `/strategium-config archmagos on` or `off` overrides it for the session |
| `STRATEGIUM_APOTHECARY` | `all`, `risk` (default), `untrusted` or `off`: which squads get an apothecary (mutation tests); `/strategium-config apothecary <level>` overrides it for the session |
| `STRATEGIUM_COMMIT` | `1` gives every run the Commit seal (the Captain asks before each commit); off by default; `/strategium-config commit on` or `off` overrides it for the session |
| `STRATEGIUM_VOX_SILENCE` | `1` makes new runs silent (Vox Silence); off by default; `/strategium-config vox-silence on` or `off` overrides it for the session, `/strategium --vox-silence <objective>` or the tool's `begin` with `vox_silence` sets it for one run, and the run file keeps it across a restart or a takeover. Every alarm is silent during a silent run (`attention`, `ask`, idle pause, seal granted, booking 50/80/100 %; the clock and the busy state are unchanged) and its end gives one `done` notification when notify is on. An `ask` under it is refused: the Captain takes the preselected answer and records question, options, pick and reason in a vox log (one ticket comment per station edited in place, or `## Vox log` in the muster file) instead of waiting. `vox-silence off` applies to new runs: a running run stays silent until it ends, or until the Captain begins it again with `vox_silence: false`; `status` prints `VOX SILENCE on`, and the footer and the cockpit header show a volume-off glyph Under it the Captain grants Plan, UI and MR itself: the plan is posted on the ticket in a collapsed `<details>` marked self-approved and the run goes on (a high-risk plan stands down with the plan posted), UI screenshots are attached to the ticket, the PR stays a draft (never ready, never merged, no In Review move; the guard refuses, among others: `gh pr ready`/`gh pr merge` (and `glab`), issue close/reopen, `gh auth refresh`, force-push, a push to `main`/`master`, Project status writes once builders have launched, and the same through `gh api`, a piped or heredoc-fed shell or nested shells) and the last line of the Extraction station's vox log comment says `Vox silence: done, awaiting review` or `Vox silence: stood down: <reason>`. A stand down commits and pushes the work in progress on the run's branch, posts the open items on the ticket and ends the run; a standing order in the muster file still wins. It never merges, force-pushes, pushes to the default branch or closes or reopens issues, and omp plan mode is not used. It never grants an Apply seal: nothing is applied and the PR stays draft. |
| `STRATEGIUM_COCKPIT_KEY` | the key that opens the cockpit, e.g. `ctrl+shift+k` or `f8`; it needs `ctrl`, `alt` or `super`, or is `f1`-`f12`, so a bare letter never takes your typing; default `alt+x`; `/strategium-config cockpit-key <key>` saves another for the next omp start and wins over it, `cockpit-key default` drops it |
| `STRATEGIUM_COCKPIT_THEME` | the cockpit theme: `blood-angels` (default), `ultramarines`, `dark-angels` or `cogitator`; it applies only when no theme is saved: `/strategium-config cockpit-theme <name>` saves one, applies it at once and wins over this, `cockpit-theme default` drops it; an unknown value is warned at session start and ignored |
| `STRATEGIUM_RELIC` | `1` turns on the cockpit's worn relic look, `0` turns it off; off by default; it applies only when no choice is saved: `/strategium-config relic on` or `off` saves one and applies it at once and wins over this, `relic default` drops it; any other value is ignored |
| `STRATEGIUM_SERVO_SKULL` | `1` turns on the cockpit servo-skull (a model summary of the current station), `0` turns it off; off by default; it applies only when no choice is saved: `/strategium-config servo-skull on` or `off` saves one and applies it at once and wins over this, `servo-skull default` drops it; any other value is ignored |
| `STRATEGIUM_SERVO_SKULL_EVERY_MIN` | minutes between servo-skull calls, a whole number of 1 or more; default `1`; anything else falls back to `1` and `/strategium-config` lists it as ignored |
| `STRATEGIUM_SERVO_SKULL_MODEL` | the omp role alias the servo-skull uses, default `@smol`; it must start with `@` (a model id is refused with `not a role alias: <value>`) and the role must be set in omp, see `docs/models.md`; the servo-skull's cost goes to the `servo-skull` row of the run report |
| `STRATEGIUM_TIERS` | the selector of each cost tier, `;`-separated `tier=selector` entries, e.g. `light=anthropic/claude-haiku-5-5:low;standard=@task:low`; a tier you leave out keeps its default (`light=@smol:medium`, `standard=@task:medium`, `heavy=@task:high`); an unknown tier or an empty selector is ignored and shown by `strategium status` |
| `STRATEGIUM_NAMES` | `1` turns on the agent names (the `strategium name` action and the spawn guard that refuses a name the plugin did not hand out), `0` turns them off; off by default; it applies only when no choice is saved: `/strategium-config names on` or `off` saves one and wins over this, `names default` drops it; any other value is ignored |
| `STRATEGIUM_VAULT` | the absolute path of a vault folder to record runs in, see Vault records; off by default; it applies only when no choice is saved: `/strategium-config vault <absolute path>` or `off` saves one and wins over this, `vault default` drops it; a relative path or an empty value is ignored |

`/strategium-config` shows the effective values: the notify, sound, volume and toast settings, the idle minutes, the archmagos setting, the commit setting, the cockpit key, the cockpit theme (`cockpit-theme: <name> (<source>)`), the relic look (`relic: on|off (<source>)`), the agent names (`names: on|off (<source>)`), the vault (`vault: off (<source>)`, or `vault: <dir> (<source>) · contract ok`, or `vault: <dir> (<source>) · <reason>`) and the servo-skull (`servo-skull: on|off (<source>) · model <alias> [→ <model id> once resolved] · every <n> min`, plus any ignored `STRATEGIUM_SERVO_SKULL*` value), each with its source, the theatre, the glyphs and the state directory.

The state (one JSONL per day plus the run claims) stays outside the repository, so no session data is ever committed.

### The alarm

`alarm/vox.ts` synthesises every sound from scratch: no samples, no dependencies, all original and under the project's MIT licence. They share one grimdark kit at 100 bpm in C minor (war drums with a double kick, drop-C guitar and bass, choir, brass, bell). Levels are `50`, `80`, `100` (the guitar chugs tighten from one to the next), `done` (also the sound of a seal granted in the cockpit), `attention`, `idle` (a quieter stand-by sound when the clock pauses after idle) and `theme` (four bars, 9.6 s, that loop without a seam: a guitar riff with the bass and the double kick locked to it, under the choir; plays when the session's run ends, or by hand: `bun alarm/vox.ts theme`); with a message it also raises a desktop notification (Windows toast, macOS notification, Linux `notify-send`); `STRATEGIUM_SOUND=0` skips the sound and `STRATEGIUM_VOLUME` (`0` to `100`, default `20`) sets its volume. With notifications on, the plugin plays its own bundled `alarm/vox.ts` at 50/80/100 % of a booking, on `attention` (an `ask`, a waiting plan review, the Captain's `attention` call, a pause after a silent gap), on the `idle` pause, `done` when a seal is granted and `theme` when the run ends. Nothing chooses the command: only the toggles notify, sound, toast (and volume) exist. A vox run that exits non-zero is reported once per session.

```
bun alarm/vox.ts 100 "the booking is over"
```

### Theatres

A theatre is a skill that binds the run to your organisation: where the tickets live, how the time is booked, how the merge requests are written, which records are kept. A theatre name (`theatre: <name>`, `STRATEGIUM_THEATRE`, `/strategium <objective> <name>`) loads the plugin's `strategium-<name>` skill when it ships one, else your own `theatre-<name>` skill (in omp's agent dir `skills` or `managed-skills` (`PI_CODING_AGENT_DIR`, default `~/.omp/agent`), `~/.agents/skills`, `~/.agent/skills`, or the `.omp/skills`, `.agents/skills` and `.agent/skills` of the working directory and its ancestors up to the repo root, closest first, never home itself); any user skill named `theatre-*` can be loaded as a theatre, as long as it has a `description` and its frontmatter `name`, if any, is that same name; a name is lower-case letters, digits and `-` only; either prefix may be spelled out, and the plugin's wins when both exist. An unknown name is an `ERROR` listing every place it looked, and nothing begins. `begin` answers with `THEATRE <name> skill://<skill>` and `status` adds `skill=skill://<skill>` to the run's line. Without a theatre nothing is pushed: the delivery is the branch with its commits. Write your own with the **theatre generator** (`strategium-theatre-generator`, in a plain omp session: `/skill:strategium-theatre-generator`): it interviews you (tracker, code host, time systems and their tools, board columns, fields, relationship kinds, branch/commit/MR formats, language, house rules), checks every command against the installed tool (a command it cannot check is marked `unverified`), and writes a user-level `theatre-<name>` skill with the shared ticketing principles and a `## Strategium` section. That skill works in any session and loads in a run with `theatre: <name>` or `STRATEGIUM_THEATRE`. GitHub + GitHub is covered; a Jira + GitLab theatre needs your own tools (`acli` or the Atlassian MCP, `glab`) and company details, so it is left to you. After a plugin upgrade from another session, `begin`'s `THEATRE` line and `status` name the sibling install's `SKILL.md` path in backticks instead of `skill://<skill>` (`skill://` still points at the removed install), and the `/strategium` kickoff does the same for the Captain skill.

**Upgrading from 0.2.62 or earlier:** user theatres used to be named `strategium-<name>`. Such a folder still loads, but session start warns once: rename the folder to `theatre-<name>` and its frontmatter `name:` to `theatre-<name>` (`/skill:strategium-setup` finds them and offers the rename). When both exist, `theatre-<name>` wins.

The plugin ships the **GitHub theatre** (`strategium-github`): the issue is the ticket (created in Muster when the objective is free text or a file), a Project gives the status, and the issue fields `Booked (min)` and `Spent (min)` (or Project fields of the same name when the issue fields do not exist) give the booking. The issue gets one comment from the run, a summary of the pull request. The delivery is a draft pull request that closes the issue on merge (with `Review & merge`, the theatre merges it after a clean review); it is not added to the Project, because it shows on the issue's card. When Muster creates the issue, every open issue of the repo named in its body as a dependency or a slice is also set as a GitHub blocked-by or sub-issue link (existing links are kept, a parent already set is never replaced). Moving the card to Done on merge needs the Project's "Item closed" workflow, and Muster warns when it is off (at the end, Records checks the board and sets Done itself if the card was left behind). It is the default: when the run's repo is on GitHub, the run uses it unless another theatre is named, `STRATEGIUM_THEATRE` names one, or you say `none`.

## Development

```
bun run check                     # strict TypeScript over the extension
bun test                          # timer, claims across processes, the extension through a fake host, alarm WAVs
```

On pull requests that touch `extensions/`, `tools/tui-shot/`, `skills/strategium/todo.ts` and `alarm/` (both imported by the cockpit), `package.json`/`bun.lock` (the omp pin) or the workflow itself, `.github/workflows/tui-shot.yml` also runs the real-omp tui-shot replays on Windows (`bun tools/tui-shot/shot.ts --all --no-png`), in two legs: omp from the pinned devDependency and omp 18.22.0 (installed in a scratch folder), each split in three time-balanced shards (`--shard=I/3`) so every job stays under 5 minutes.

```
extensions/strategium/            the extension (tool, command, timer, edit guard)
extensions/strategium/timer.ts    day files, claims, elapsed time
alarm/                            the vox-caster and its tests
agents/                           agent definitions
skills/                           the skills
rules/                            the run's rules, which the Captain reads at the start of a run
```

The extension is plain TypeScript with no runtime dependencies; `bun` is only needed to run it and to run the tests. The README's banner, badges, diagram and icons follow a Blood Angels palette: [docs/style.md](docs/style.md).

Releases are automatic: a merge to `main` that changes `extensions/`, `skills/`, `agents/`, `alarm/`, `rules/` or `.omp-plugin/` (test files excluded) runs `.github/workflows/release.yml`. Conventional commits set the version (while 0.x, a breaking change, marked with `!` or a `BREAKING CHANGE:` footer, bumps the minor and any other conventional commit the patch; non-conventional commits bump nothing and stay out of the changelog). Merges that only touch docs, tests or dev tooling release nothing; their commits ride along in the next release's changelog. To release by hand, use the `strategium-release` skill.

## License

MIT

Strategium is an unofficial fan work inspired by Warhammer 40,000. Warhammer 40,000, Blood Angels and related names are trademarks of Games Workshop Limited; this project is not affiliated with or endorsed by Games Workshop.
