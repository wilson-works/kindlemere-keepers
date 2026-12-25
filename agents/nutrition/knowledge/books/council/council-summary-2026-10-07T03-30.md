---
council: 2026-10-07T03-30
date: 2026-10-07
run: research-2026-10-07T00-43
marathons: [2026-10-07-nutritionist-agent, 2026-10-07-health-and-fitness-agent, 2026-10-07-dog-training-coach-agent]

---

# Marathon-Research Council — verdict, 2026-10-07 03:30 CDT

This copy keeps what the council said about the food, fitness and dog packs, each line at its own number. The rest was
about other projects and is left blank here.

## Where the council agrees





- **LIMA as a declared default with the disagreement disclosed in one sentence; breed is a motivational prior, never a behavioural prediction** (Morrill 2022, n=18,385, breed ≈9% of between-individual variation) (`dog-training-coach-agent`). I take the Contrarian's refinement over the pack's framing: 19 dogs with a published methodological critique attached is not a counterweight to a four-body consensus position, and presenting it as one reads as hedging for the shock-collar market.
- **The DGA 10th edition is contested content the agent names as contested; anything built on the ACSM 2009 stand is dead** (`nutritionist-agent`, `health-and-fitness-agent`). These are content facts, not build decisions, and they are the only things those two marathons settle.



## Where the council clashes






- **Nutrition and fitness: one agent or two?** The Executor and the First Principles Thinker say the split is an artifact of two queue rows, and cite `live-multi-agent-team-collaboration`'s own specialization trigger — 15–20+ tools or conflicting behavioural modes, not job title; two agents sharing a prompt and toolset are one agent with two labels. **Ruling: they are one advisory agent with two knowledge packs, recorded now as a content decision.** It costs nothing while both are shelved, and the `07-nutrition-interface-boundary-note.md` seam stops being load-bearing.



## Blind spots the peer review caught




- **`health-and-fitness-agent` carries the most claims (937) and the least scrutiny** — all five reviewers said so independently, which is reviewer agreement across five different responses rather than advisor agreement on one brief, and it is weighted accordingly. Only the Contrarian examined it on its own terms. Its highest-liability content went unexamined by four of five: special populations, pregnancy contraindications resting on CSEP 2019 because ACOG and BMJ blocked fetching, the ACSM cancer consensus, the Zone 2 marker disagreement (CV 6–29%), and ~8% meditation adverse events with suicidal ideation in 11% of studies assessing harms. Reviewer 5's question stands unanswered: an agent that escalates on suicidal ideation does not belong in anyone's "low-liability" tier.



## Per-marathon build-ready cards



























### `2026-10-07-nutritionist-agent`

- **Decision:** Content only. Shelved pending the one owner question. One correction ships now, because the pack currently contradicts itself in a way its own validator cannot see and anyone building on it would inherit the contradiction.

- **Open questions:** who buys it (the owner question). What the agent may remember about a user's health — retention, minors, HIPAA-adjacency appear in no source in the pack. Whether it serves anyone outside the US, given DGA, USDA and the SCOFF/988 referral chain are all US instruments. None of these are researchable; all three are decisions, and none is needed while the pack is shelved.
- **Build chunks:**
  - **N1 — reconcile the protein guidance.** The Contrarian's finding, verified: `01-overview.md:37` states that a blanket high-protein message is risky because fewer than 15% of people with CKD know they have it, and `05-nutrition-exercise-interface.md:38–39` then hands over 2.3–3.1 g/kg/day and ">3.0 may promote additional fat-mass reduction," with the healthy-population scope sitting in prose two lines below the table. Fix: every protein row above 2.0 g/kg/day carries its healthy-population scope and the CKD prescription (0.55–0.60 g/kg/day) in the same row. *Accept:* a grep for `g/kg` across the pack returns no value above 2.0 whose own row lacks both the scope and the counter-number.


### `2026-10-07-health-and-fitness-agent`

- **Decision:** Content only. Shelved with the nutrition pack as the second knowledge pack of one advisory agent, not a sibling agent. Its sourcing is repaired before anyone quotes it to a client, because the one claim the agency would sell on — "we are current, competitors are on the 2009 stand" — rests on a press release about a paper nobody read. Four of five reviewers flagged that this marathon got the least scrutiny in the pack; that is treated as the finding it is.

- **Open questions:** whether this pack's mind-body content belongs in a consumer-facing agent at all, given ~8% meditation adverse-event incidence with suicidal ideation in 11% of studies assessing harms. That is the one place where "lowest liability first" reasoning in this council was simply wrong.
- **Build chunks:**
  - **F1 — second-source the headline.** Each of the five ACSM April 2026 numbers (≥80% 1RM × 2–3 sets, ~10 sets/muscle/week, 2×/week, failure optional, equipment irrelevant) gets either the Currier et al. paper itself or a second independently extractable source; anything that cannot get one is labelled `asserted` in the file. *Accept:* no ACSM 2026 number in the pack is sourced solely to an ACSM announcement without an `asserted` label on the same line.
  - **F2 — repair the pregnancy section.** Contraindications currently rest on the 2019 CSEP guideline because ACOG and BMJ blocked fetching. *Accept:* ACOG CO 804's contraindication list is present from an extractable source, or the section carries an explicit note that it is CSEP-2019-only and names what is missing.


### `2026-10-07-dog-training-coach-agent`




- **Build chunks:**
  - **D1 — record the stance.** One sentence stating reward-based/LIMA as the declared default, one sentence disclosing the professional disagreement, and the Johnson & Wynne 2024 entry carrying its n (19 dogs) and its published methodological critique on the same line as the claim. *Accept:* the methodology file states the default and the disagreement in two sentences; no contested-area entry presents a single small trial as a peer of a multi-body consensus position without its n beside it.



## Cross-marathon dependency graph

```






nutritionist N1 ─┐
fitness F1,F2  ─┼─> [one advisory agent, two content packs] ──> BLOCKED on the owner question
dog D1         ─┘


Negative edge, ruled: mcp-connectors ──X── domain packs.
  Shipping a tool-less advisory agent as a public MCP server hands its only safety
  control to a host the agency cannot audit, because annotations are untrusted hints.
  The rail and the escalation table cancel. ADR-3.



```






















## What still needs an ADR



- **ADR-3 — domain agents do not ship as public MCP servers** while their only safety control is prose the host's model may ignore. Sourced to `mcp-connectors-for-web-apps` on untrusted annotations and on Anthropic vetting nothing.


## The one question for the owner

**We have three finished, fully-cited expert knowledge packs — nutrition, fitness and dog training —
and no named buyer for any of them. Do you want one of them turned into a demo agent we can show
clients, or all three shelved until a client asks for one?**

Recommended answer: **shelve all three.**

The three packs lose nothing by waiting; they are cited content and they do not rot for a
few months, except for the two sourcing repairs above, which are cheap and happen regardless. If you
want a demo anyway, the dog pack is the one to use: no licensure, no crisis line, no health data.

## Things we feel but cannot show



- **The liability exposure of shipping any of the three health or pet agents.** Zero sources on liability, insurance, FTC health-claim rules or product terms across 270 sources and ~4,100 lines. Two advisors grepped for it independently. We cannot size what we cannot cite, which is precisely why it is one owner question and not a research row.

- **What the health agents may remember about a user, and what happens to a stored SCOFF result or a bite history.** Retention, minors and HIPAA-adjacency appear in no source in any of the three domain marathons. The Outsider is right that the hole is *between* marathons, which is why all five passed their own scope checks.
- **Anything outside the United States.** DGA, USDA, BLS, AAFCO, AKC's CGC ladder and 988 are all US instruments, and no marathon addresses geography.
