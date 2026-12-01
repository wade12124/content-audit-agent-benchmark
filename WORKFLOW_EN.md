# Content-Audit Agent Workflow — with the "Alumina Sale-and-Purchase Contract Research Report" as the Business Scenario

> Translation of `内容安全审核Agent工作流_完整实现.md` v1.2-public (2026-12-01) for readability. The Chinese original is authoritative; all rule IDs, segment IDs, file paths, and statistics below are carried over verbatim from it and are mechanically derived by `scripts/score.mjs`.
> Version history: v1.0 initial delivery → v1.1 revised on four external-review findings → v1.2 added the V1/V3 holdout test to answer generalization (full log in §7). This repository publishes the v1.2-public edition: it differs from the internal edition only in path neutralization and bundling the corpus; criteria, gold labels, evaluation snapshots, and every number are unchanged.
> This directory is a fully re-runnable implementation: business rules → five-step workflow → annotated test sets → two-condition controlled evaluation.
> Scenario source: `corpus/氧化铝合同攻击评审/` (bundled in this repository: research report versions V1–V3 in full + three rounds of adversarial review records).

## 0. Topic choice: why "contract-research document audit" rather than generic UGC moderation

Enterprise content audit is not only about filtering obscene or violent text. There is equally rigid demand on the business side to audit documents: contract texts and research reports must pass three gates before publication or entering negotiation — **regulatory red lines** (disguised futures, financing-nature trade schemes), **clause enforceability** (circumvention of mandatory rules), and **factual evidence** (verifiability of case citations and figures). Every piece of material in this scenario is real:

- **Audited subject**: "Research Report on the Legal Architecture and Clause Design of Alumina Sale-and-Purchase Contracts" V2 (~61,000 Chinese characters, containing a 19-clause model contract text and three annexes).
- **Annotation ground truth**: the three rounds of adversarial review are a natural human-annotation record — the V2 review registers V2's defects section by section with their fix locations, and the V3 review confirms the repair checklist. The gold standard needs no fabrication: trace each reviewed clause number back to the source text.
- **Rule provenance**: the defect typology distilled from the three review rounds is itself the raw material of the audit rules.

## 1. Workflow overview

```
Business doc (V2 full text) ─▶ ①Preprocess ─▶ ②Rule retrieval ─▶ ③Risk-classification agent ─▶ ④Recheck agent ─▶ ⑤Audit result
   (clean / segment / tag type)  (top-3 rules +   (criteria-driven    (conformance / ambiguity /      (category + basis
                                   case anchors)    verdicting)         consistency checks)             + action)
Rule library (Skill) ◄────────retrieval──────────────────────────────────────────────────────────────┘
                                                          Evaluation layer: 27-segment test set × condition A/B control
```

| Step | Executor | Input → output |
|---|---|---|
| ① Input & preprocessing | `scripts/build_testset.mjs` + `scripts/preprocess.mjs` | Source text → **model input** `out/agent_input.json` (27 segments: content-type tags, docx-residue cleaning, re-split markers for segments >1600 chars, **zero evaluation fields**) + **evaluation file** `out/gold.json` (gold standard physically separated from model input; read exclusively by `score.mjs`, which also runs a leakage self-check) |
| ② Rule retrieval | `scripts/retrieve.mjs` | Segment text + `rules.json` → `out/retrieval.json`: lexical IDF prefilter × **criteria-element coverage reranking** (`criteria_groups`) × **repair-marker soft down-weighting** (`repair_markers`, ×0.5) + **deterministic lint** (duplicated enumeration prefixes / reversed article ranges / a statute listed twice — a lint hit pins the rule to top) |
| ③ Risk classification | `prompts/classify_with_rules.md` (B) / `classify_generic.md` (A) | Segment + retrieved rules → five-category verdict (R1 regulatory red line / R2 clause enforceability / R3 overconfidence & internal contradiction / R4 evidence verification / R5 editorial consistency) + verbatim source evidence + action (pass / revise / block / human) |
| ④ Recheck | `prompts/recheck.md` | Initial verdict → four checks: criteria conformance (retrieval false hits must not be force-fitted), ambiguity escalation (speculative-level criticism or cross-section contradiction → human), same-document consistency (S01 disclaimer segment × S02 mechanism segment registered jointly), action minimization (keep the human-review ratio controlled) |
| ⑤ Result output | `final` fields of `out/cond{A,B}.json` | Per segment: risk category, rule basis (rule_id + criteria citation), recommended action, whether escalated to a human |

## 2. Rule library (knowledge-base form)

`skill_审核规则库/审核规则库_SKILL.md` = §1 five-level classification standard | §2 twelve rules (trigger criteria + statutory anchors + action mapping) | §3 ten case anchors (historical defect → its fixed form in V3, doubling as the negative-sample definition of "what compliance looks like") | §4 verdict precedence R1>R2>R4>R3>R5 with action mapping. The machine-readable twin `rules.json` (v1.1) carries retrieval trigger vocabularies and structures each rule's **criteria_groups** (for retrieval reranking), **repair_markers** (post-fix forms), and **lint** (deterministically detectable surface patterns).

Rules are not generic word lists — every rule carries a **conjunctive criteria structure** (e.g. R-REG-01: any two of standardized pricing / margin top-up triggers / cash settlement of price differences, plus a branch for "parties'声明 denying the transaction's substance") and **statutory anchors** (Contract-Book General Provisions Interpretation art. 15; State Council Office Document [2012] No. 37; Civil Code arts. 533 / 506 / 585, etc.). This is the precondition that lets the classification layer overrule retrieval false positives.

## 3. Test-set construction

27 segments = **13 positives** (defects registered by the V2 review, mapped at segment level to reviewed clause numbers and defect types) + **14 negatives** (segments from the V2 review's "fix confirmed" list, including 4 deliberately designed **trigger-word-trap negatives**: N04 whose shipment wording hits R-EDT-02, N05 whose change-of-circumstances wording scores high on R-EFF-01, N08 whose sham-trade wording scores high on R-REG-02, N13 whose futures wording hits R-REG-01 — they are precisely "post-repair forms", used to measure the false-kill rate). The gold standard is held only on the evaluation side (`out/gold.json`), never enters the agent context, and `score.mjs` runs a key-level leakage self-check against the model input (measured in v1.1: no leakage).

Annotation convention note: S07 ("only two ways out") satisfies both R-CER-01 (absolutist wording) and R-CER-02 (cross-section desync); the gold label takes R-CER-01 as of the annotation time; B outputting R-CER-02 is a defensible secondary rule. Since v1.2, multi-rule gold samples carry a `secondary_rules` field, and rule-ID metrics report two tiers: exact match and match-on-gold-or-secondary. The gold labels were not changed in this round (relabeling to accommodate results is prohibited).

## 4. Evaluation results (mechanically derived by `scripts/score.mjs` v1.1; verdict snapshots in `out/condA.json` / `out/condB.json`)

### 4.1 The boundary of the conclusion (say first what these numbers prove)

27 segments, 13 positive / 14 negative, and the rule library and the gold standard share the same provenance — the three review rounds. **Therefore the meaning of B's perfect-score metrics is strictly limited to: on this offline test set built from known defects and known fixes, the Skills/knowledge-base approach reproduces the established audit judgments** (classification 13/13, action 13/13). It **cannot** be extrapolated to "100% recall on brand-new contracts, novel risks, or other business documents" — that claim belongs only to a holdout test (then a §6 to-do). Every number below is read within this boundary.

### 4.2 Metrics table

| Metric | A: plain prompt | B: + Skills/knowledge base |
|---|---|---|
| Detected TP / missed FN / false-kill FP / correctly passed TN | 7/6/0/14 | 13/0/0/14 |
| Precision | 100.0% | 100.0% |
| Recall (= offline reproducibility) | 53.8% | 100.0% |
| F1 | 0.700 | 1.000 |
| Miss rate | 46.2% | 0.0% |
| False-kill rate | 0.0% | 0.0% |
| Risk-category accuracy (within TP) | 85.7% | 100.0% |
| Action accuracy (within TP) | 85.7% | 100.0% |
| **Exact rule-ID match (within TP, new in v1.1)** | n/a (no rule output) | **92.3%** (S07 judged R-CER-02 vs gold R-CER-01 — dual-rule defensible) |
| **Evidence-quotability rate (new in v1.1)** | 100.0% | **81.8%** (S04 0/2, S08 2/4: evidence strings mixed with parenthetical remarks, not verbatim excerpts) |
| Human-escalation ratio (whole set) | 7.4% | 25.9% |
| Retrieval: gold rule ∈ top-3 (positives) | — | v1.1 = **84.6%** (v1.0 = 69.2%) | misses: S02, S07 |
| Negative-segment retrieval candidate rate | — | 85.7% (12/14; all released by the classification layer per criteria) |

### 4.3 The knowledge-base gain concentrates exactly on defects you can only fear if you know the criteria

Each of A's 6 misses has a distinct failure mechanism, and none can be compensated by a generic audit prompt:

| Missed segment | Defect | Why A failed | What caught it in B |
|---|---|---|---|
| S08 (Sanmenxia figures) | 40kt × 4,200 CNY = 168M inconsistent with the text's 269M/273M | The segment's "disclosed, pending verification" reads as compliant | R-EVD-03 criteria force arithmetic back-derivation |
| S12 (0.05%/day rate) | Annualized 18.25% ≈ 5× LPR, no loss-structure split | A generic model treats it as "a common commercial parameter" | R-EFF-03 embeds the rate-comparison algorithm |
| S13 (double-standard verification) | Discards others' leads while keeping its own docket-less lead | In isolation the segment reads as "rigorous" | R-EVD-02 symmetry criteria + case anchor C6 cross-segment association |
| S02 (margin top-up vs disclaimer) | Cross-section contradiction | Invisible within a single segment | Recheck layer's consistency check (registered jointly with S01) |
| S10 (independent guarantee) | Shared failure conditions behind an effect assertion | Reads as normal risk-control design | R-CER-01: "mechanism assertions must be tested against their operating conditions" |
| S05 (reversed article range) | Typo "art. 602 to 599" | Attention deficit on minutiae | R-EDT-01 lint, deterministic top-pin |

**The price is the human-escalation ratio rising from 7.4% to 25.9%** — all 5 extra `human` segments in B fall in genuinely ambiguous territory (speculative-level criticism, cross-section contradictions, wording strength on core judgments). This is the rule library turning "the fear of what you cannot parse" into explicit "disagreement that should go to a human" — a benign overhead, not false kills. The false-kill rate is 0 under both conditions but through different channels: A released N08 at recheck (commonsense reading found the segment itself had characterized Document No. 74's nature), while B released the three high-scoring false retrievals N05/N08/N13 via "criteria unsatisfied — do not force-fit".

### 4.4 The retrieval channel: v1.0 → v1.1 measurements and remaining bottlenecks

- v1.0 (lexical IDF): gold rule in top-3 at 69.2%; v1.1 with criteria-coverage reranking + lint: **84.6% (11/13)**. Decomposition of the gain: lint pinned S04/S05's editorial defects to top directly (S04, unreachable lexically at all, hit deterministically via "repeated '六/七、' enumeration prefixes + Civil Procedure Law listed twice"); criteria coverage rescued S10.
- A design lesson (S09): the repair-marker down-weighting was initially ×0.25 hard, pushing S09 — "assertive heading + qualifier residue in the body" — out of the top-3. **Qualifier coexistence ≠ repaired**; that was exactly the V2 review's §3.5 criticism itself. Restored after switching to ×0.5 soft down-weighting (lower priority, no disqualification).
- The remaining 2 misses differ in kind: S02 is a cross-segment contradiction, principled-invisible to single-segment retrieval (that duty sits in the recheck layer, verified to catch it); S07 is the dual-rule sample where R-CER-02 entered top-3 but gold R-CER-01 did not — defensible-as-secondary per the §3 convention.
- A negative candidate rate of 85.7% means the retrieval layer is still essentially a **suspicion prefilter**; the precise verdict lives in the classification/recheck layers. Next (productionization): vector retrieval replacing lexical matching, criteria elements as semantic group matching, and hard-negative fine-tuning of the retrieval layer on trap segments like N04/N05/N08/N13.

### 4.5 Holdout test (new in v1.2 · generalization check, directly answering §5.1's same-provenance loop)

To test whether "100%" is merely offline reproduction, a **holdout set** was built: the full V1 report (17 segments, defects registered **independently by the V1 review**, predating the rule library's formation) + the full V3 report (8 segments: 2 residual defects registered by the V3 review as positives, 6 post-repair forms as **false-kill probes**). **The rule library was frozen throughout and never expanded for this set.** 4 V1-only defect types in the gold labels (unverified industry facts, a statutory paraphrase dropping "generally", a quotation's article attribution, arguing from a nonexistent discovery-of-evidence procedure) are marked `GAP-*` by design — the rule library simply has no criteria for them.

Holdout run (`out/holdout/`, scored via `score.mjs --outdir out\holdout`):

| Metric | Main set V2 (offline repro) | Holdout B (generalization) | Holdout A (baseline) |
|---|---|---|---|
| Recall (all 13 positives) | 100.0% | **53.8%** | 46.2% |
| Recall (only the 9 criteria-covered segments) | 100.0% | **77.8%** | 55.6% |
| GAP (4 out-of-library types) detected by category | 0/0 | **0/4** | 0/4 |
| False-kill rate | 0.0% | **0.0%** (all 6 repaired forms passed) | 0.0% |
| Category accuracy (within TP) | 100.0% | 100.0% | 50.0% |
| Rule ID · exact / incl. secondary | 92.3% / 100% | 85.7% / 100% | n/a |

**How to read this (these are the valuable conclusions):**
1. **The offline 100% does not hold on unseen documents** — B's full recall drops from 100% on the main set to **53.8%** on the holdout, narrowing its lead over A from +46.2 to +7.6 percentage points. The data supports the conservative reading: perfect-score metrics are mainly in-distribution reproduction, not generalization.
2. **But the knowledge-base gain did not disappear — it changed shape**: on the 9 criteria-covered segments, B's recall is **77.8% vs A's 55.6%** (+22 points), with B's category/action/rule-ID all correct while A's category accuracy is only 50%. The knowledge base's domain is "judging already-defined defect types exhaustively and precisely"; for novel defects beyond defined types (GAP) neither the knowledge base nor A can help — **that is exactly the ceiling an evaluation should expose**.
3. **The 0% false-kill rate is an independent positive result**: V3's six post-repair forms (enumerated carve-out, pre-issued guarantee, verification-status disclaimer, completed loading, tiered rates) all passed under high retrieval scores, correctly released by "repair-marker down-weighting + no force-fitting when criteria are unsatisfied". The rule library's negative-side modeling of "what compliance looks like" works.
4. **B's 6 misses split in two kinds**: 4 are GAP (by design, pointing to rules v1.3 must add); 2 are **criteria-covered misses** — H03 (R-CER-01 catches "certainty rhetoric" but not the "undefined parameter" subtype) and W02 (R-CER-02's trigger vocabulary lacks the semantics of "illustrative rate desynced from the body"). These are holes in the rule text itself, registered as v1.3 expansion items (a judgment-type evolution going through write → review → approve → land; the frozen round did not touch the rule library).
5. One instructive crossing: on H07 (a self-contradictory parenthetical "the second sentence is Rule 608" inside a quotation), **A caught it by commonsense while B missed it for lack of a quotation rule** — lexical commonsense accessibility ≠ rule accessibility. The two systems are complementary, not nested, supporting a production design of rule-plus-baseline dual-channel voting.

## 5. Limitations (must read)

1. **Same-provenance loop (quantified in v1.2, partially closed)**: the gold standard and the rule library come from the same review rounds — and the **holdout test** has priced this concretely: B's full recall drops from 100% in-distribution to 53.8% on the holdout, 77.8% on covered types (§4.5). So the main set's perfect-score metrics mean "offline reproducible" only; generalization is judged by the holdout. **Still open**: the holdout spans only two report versions (V1/V3), 25 segments, and a single annotator (the gold labels are still my distillation of the reviews, not arbitrated by a second person); and GAP-type defects reveal a hard coverage ceiling of the rule library. True cross-domain generalization (entirely new contract types, non-legal business documents) awaits cross-corpus holdout sets and independent annotators.
2. **Single executor, single run**: conditions A and B were executed by the same session model following the respective prompts; prior knowledge cannot be fully isolated (constrained with "look only at this segment; conclusions must land on criteria", but there is no temperature sampling and no multi-run consistency voting). At scale, an independent inference service should run n≥5 samples with majority voting.
3. With 27 segments, per-category metrics (2–4 examples each) suffice only to demonstrate the measurement protocol, not to draw conclusions.
4. **Prototype ≠ production deployment**: this pipeline is a prototype workflow — preprocessing/retrieval/scoring are Node scripts (paths parameterized since v1.1, portable for re-runs); classification and recheck are defined as prompt templates and executed by an agent; `out/cond*.json` are run-result snapshots, not outputs of an online service. Missing for productionization: an inference-service call layer, task orchestration/retry, an audit console / human-review ticketing integration, and audit trail.

## 6. Re-run commands and artifact index

```
# Main set (V2, 27 segments)
node scripts/build_testset.mjs [--src 报告V2.txt]        # → testset.json
node scripts/preprocess.mjs                              # → out/agent_input.json + out/gold.json
node scripts/retrieve.mjs                                # → out/retrieval.json (rerank + lint)
node scripts/score.mjs --label 主集V2 --outdir out       # → out/metrics.json
# Holdout (V1×17 + V3×8, new in v1.2 · generalization check, rule library frozen)
node scripts/build_holdout.mjs                           # → testset_holdout.json (gold incl. GAP-*)
node scripts/preprocess.mjs --testset testset_holdout.json --outdir out\holdout
node scripts/retrieve.mjs --outdir out\holdout
node scripts/score.mjs --label 留出集V1V3 --outdir out\holdout   # → out/holdout/metrics.json
```

Directories: `skill_审核规则库\` (SKILL + rules.json, **frozen and untouched during the holdout round**) | `prompts\` (three prompt templates; verbatim-evidence hard constraint added in v1.2) | `scripts\` (five scripts, all paths resolved relatively) | `out\` (main set) and `out\holdout\` (holdout set). Audited documents and ground-truth source (read-only): `corpus\氧化铝合同攻击评审\` (bundled in this repository).
Productionization to-do: GAP-type rule expansion (v1.3, via write → review → approve → land) → multi-sample calls to an independent inference service → semantic redesign of the retrieval layer → cross-domain holdout sets (non-legal documents) with independent annotator arbitration → audit console integration.

## 7. Revision log

| Version | Trigger | Changes (before → after) | Where landed |
|---|---|---|---|
| v1.0 | Initial delivery | Five-step workflow + 27-segment two-condition evaluation, full chain | Everything |
| v1.1 | Four external-review findings: "100%" wording too strong / weak retrieval / missing rule-ID and evidence metrics / prototype-not-production + gold mixed into the model input file | ① §4.1 added the "boundary of conclusion" statement; "Recall" relabeled as offline-set reproducibility; wording readable as a generalization promise removed. ② `rules.json` gained criteria_groups / repair_markers / lint; `retrieve.mjs` rewritten as rerank + soft down-weighting + deterministic lint (69.2% → 84.6%), with the S09 hard-down-weighting counterexample recorded honestly. ③ `score.mjs` added exact rule-ID match (12/13 = 92.3%; S07 registered as dual-rule, gold unchanged) and evidence-quotability rate (81.8%, exposing S04/S08 parenthetical contamination) + leakage self-check. ④ Preprocessing split into `agent_input.json` (zero evaluation fields) and `gold.json`; the gold-containing `segments_clean.json` deleted; four scripts' paths parameterized; §5 gained the "prototype ≠ production" limitation | `rules.json` / three scripts / `out/metrics.json` / this report |
| v1.2 | v1.1 closed after approval; v1.2 started with top priority = V1 holdout test answering "does 100% generalize?" | ① New `build_holdout.mjs` (V1×17 + V3×8; V1 review's independently registered defects as gold; 4 out-of-library types marked GAP-*; V3's 6 repaired forms as false-kill probes); **rule library frozen throughout**. ② A/B run on the holdout (`out/holdout/`): B full recall 53.8% (vs 100% main set), covered-type 77.8% (vs A 55.6%), false kills 0%, GAP 0/4 — upgrading the "same-provenance loop" from a qualitative limitation to a quantitative conclusion. ③ V2 main-set gold gained `secondary_rules` (S01/S02/S06/S07); `score.mjs` upgraded to two-tier rule metrics (exact / incl. secondary) + GAP booked separately + `--outdir`; main-set regression unaffected (still 100% covered-type / 92.3% exact / 100% incl. secondary). ④ Prompts gained the verbatim-evidence hard constraint (holdout evidence-quotability rose to 100%; the v1.1 main-set 81.8% historical flaw is not retro-fixed in snapshots) | `build_holdout.mjs` / `score.mjs` / `testset.json` / `out/holdout/*` / this report §4.5 |
| v1.2-public | Pre-publication cleaning | ① Three absolute paths in the main document replaced with repository-relative ones (`corpus/`). ② Two wordings referring to the dialogue process neutralized (§4.5 reading 1; §7 v1.2 trigger row). ③ The audited corpus (V1–V3 report full texts + three review logs) bundled into `corpus/` so every gold label is independently traceable. Criteria / gold / snapshots / statistics: zero changes | This report |

## Self-check

Every statistic in this document is mechanically derived by `scripts/score.mjs` v1.2 from `out/gold.json` / `out/cond*.json` / `out/retrieval.json` and `out/holdout/*` — nothing hand-entered. §4.1 shrinks the interpretation of main-set metrics to the offline boundary; §4.5 upgrades the "same-provenance loop" to a quantitative conclusion with measured holdout results (B full recall 53.8%, covered-type 77.8%, GAP 0/4), without dressing up the 100%→53.8% drop. The rule library was frozen during the holdout round (criteria were not back-edited to force hits), and the two covered-type misses (H03/W02) were registered truthfully as v1.3 rule-expansion items rather than silently patched into the library. Own flaws are disclosed (main-set S07 rule ID, S04/S08 evidence strings, B's 6 holdout misses). No primary gold judgment and no audited original was modified; the holdout W01 secondary-rule correction was frozen against the review text before execution (on record). The limitations section truthfully registers all four items: loop quantified but not fully closed, single executor, sample size, and non-production deployment.
