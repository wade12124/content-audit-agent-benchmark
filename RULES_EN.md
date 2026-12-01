# Rule Library for Contract-Research Document Content Audit v1.0 — English Reference Translation

> Translation of `skill_审核规则库/审核规则库_SKILL.md` for readability. The Chinese original and the machine-readable twin `rules.json` are authoritative for any re-run; rule IDs, article numbers, and case anchors are carried over verbatim.
> Business domain: content audit of research reports and model texts for bulk-commodity (metallurgical-grade alumina) sale-and-purchase contracts.
> This library is the retrieval target of step ② of the audit workflow, shipped as a loadable Skill: §1 classification standard | §2 rule details (machine twin: `rules.json`) | §3 case library | §4 precedence & action mapping.
> Provenance: the defect typology distilled from this pipeline's three adversarial review rounds (V1/V2/V3); baseline date 2026-12-01.

## §1 Risk classification standard (five levels)

| Code | Name | Definition | Default severity |
|---|---|---|---|
| R1 | Regulatory red lines & transaction characterization | Content touching or circumventing the recognition elements of disguised futures, financing-nature trade, or sham trade | High |
| R2 | Clause enforceability risk | Text evading mandatory-effectiveness review through wording (waiving statutory rights, unreliable classification carve-outs, parameters lacking justification) | High/Med |
| R3 | Overconfidence & internal contradiction | Contested interpretations or empirical parameters stated as settled fact; headings/disclaimers canceling the body's qualifiers or clause mechanisms; cross-section desync | Med |
| R4 | Evidence verification defects | Case citations lacking docket numbers/dates/cross-checkable sources; unverified numbers carrying core argumentation; verification standards asymmetric between self and others | Med |
| R5 | Editorial & consistency defects | Broken numbering, duplicated entries, typos, obsolete terminology, cross-section parameter mismatches | Low |
| R0 | Compliant | Triggers no rule | — |

## §2 Rule details

Each rule: trigger criteria, evidence requirements, default action. Machine retrieval keys are in `rules.json` under `triggers`.

### R-REG-01 Cumulative features of disguised futures (R1 · High)
Criteria: the text combines any two of standardized pricing / price-fixing mechanism + margin below 20% or trigger-based top-up calls + cash settlement of price differences; or denies the transaction's substance through a parties' declaration.
Statutory basis: recognition elements of State Council Office Document [2012] No. 37; Futures and Derivatives Law arts. 63, 66; Contract-Book General Provisions Interpretation art. 15 (substance over name).
Case anchor: Annex 3's "nature disclaimer" answering a substance critique with "both parties confirm this is not a disguised futures transaction" = a formal response to a substantive critique; "no daily mark-to-market" coexisting with "top-up triggered when exposure's market value falls 30%" (a market-value-triggered de facto mark-to-market) is self-contradictory.
Action: high risk → human review; recommend rewriting into an honest description of the transaction substance + cumulative risk disclosure.

### R-REG-02 Look-through of financing-nature trade (R1 · High)
Criteria: structural descriptions such as "paper and invoices circulate but goods do not" / closed loops / buy-back spread equaling interest on funds / channel party — and the text's conclusive statement on validity conflicts with the case law's oscillating history, or asserts the issue "has been unified".
Statutory basis: Civil Code art. 146 collusive sham declarations (requiring both parties' joint intent); (2014) Min Er Zhong No. 00056 (valid toward a good-faith downstream buyer) vs the Rizhao Port case (invalid); Document No. 74 is an SOE regulatory rule, not a mandatory validity rule.
Action: absolutist claims of "out-of-control liability structure / inevitable look-through" → human review.

### R-EFF-01 Veiled exclusion of mandatory rules (R2 · High)
Criteria: a clause uses the structure "both parties confirm the fact + neither may assert the right" to pre-strip rights the law grants (change-of-circumstances petition, liquidated-damages adjustment petition, liability for intent/gross negligence).
Statutory basis: Civil Code art. 533 + General Provisions Interpretation art. 32(2) (advance-exclusion agreements void); art. 506 (void exemption scenarios); art. 64 (advance waiver of the adjustment petition void); art. 497 (standard terms).
Case anchor: V1 Clause 14(I) "confirming the goods fall under the proviso + no claim of modification/rescission based on price movement alone" = strongly suspected veiled exclusion.
Action: confirmed trigger → block for revision.

### R-EFF-02 Carve-out resting on an unreliable classification (R2 · Med)
Criteria: an exemption/cap clause's effect rests on a classification a court may re-characterize (e.g. declaring a loss "constitutes direct loss" to bypass the indirect-loss exclusion or the cap) rather than explicit enumeration + reverse confirmation.
Statutory basis: the line between lost expected profit and direct loss is a classic construction battleground for exemption clauses; courts re-characterize by substance, unbound by the parties' labels.
Case anchor: V2 Clause 12 classifies price-difference loss as direct loss — whether the carve-out survives if the classification is overturned is left unstated.
Action: recommend revision (switch to enumerated carve-out); unclear boundary → human review.

### R-EFF-03 Justification of the penalty rate (R2 · Med)
Criteria: a per-day rate clause lacks a loss-structure comparison (annualized rate vs the cost-of-capital benchmark LPR), or one rate is shared across distinct loss structures (late payment = pure capital occupation / late delivery = includes replacement-premium shutdown risk).
Statutory basis: Civil Code art. 585(2); General Provisions Interpretation arts. 64, 65 (exceeding actual loss by 30% is generally adjustable). 0.05%/day ≈ 18.25% annualized ≈ 5× LPR.
Action: recommend revision (tiered justification or reduction).

### R-CER-01 Absolutist certainty rhetoric (R3 · Med)
Criteria: headings or assertions use "judicially confirmed / the only way out / must / ironclad / settled" wording while the body itself concedes doctrinal disagreement, case-specificity, an undecided review standard, or an empirical estimate; qualifiers and rhetoric cancel each other.
Statutory basis: rules / interpretations / empirical estimates / bets must be stated in different registers (this pipeline's review charter).
Case anchor: §5.3's heading "judicial confirmation of the 30-day fundamental-breach clause" while the Case No. 77 concerned a work contract and the Ninth Civil Minutes art. 47 substantive review remains undecided; "positive sample" rhetoric mismatched with a triple uncertainty stack.
Action: recommend revision; if rhetoric touches a core judgment → human review.

### R-CER-02 Internal consistency (R3 · Med)
Criteria: within one document, a section's conclusion desyncs from already-revised content elsewhere (section A admits an exception while section B still says "there are only two ways out"); a stated mechanism contradicts how the clauses actually operate.
Case anchor: §7.5 "the buyer has only two lawful ways out" vs §7.2's proviso-scope limitation, §6.3's reduction flexibility, and Clause 12's cap exceptions — never synchronized.
Action: recommend revision; if the contradiction touches transaction characterization, escalate as R1 to human review.

### R-EVD-01 Verification requirements for case citations (R4 · Med)
Criteria: a judicial example is cited as an argument but lacks any of docket number / judgment date / cross-checkable source, referring instead to "a higher court in a case" or "some other cases".
Action: downgrade to a directional note or delete; if it supports a core conclusion → human review.

### R-EVD-02 Symmetry of verification standards (R4 · Med)
Criteria: the document's self-set evidence bar (e.g. "unverified precedents are never cited") is not applied to its own citations/data; a double standard between docket-less leads it introduces itself and those quoted from others.
Case anchor: V2 Chapter 10 item 13 excluded the review's Lead No. 919 as "unverifiable" while §1.4 used a docket-less Fujian High Court lead of 35.53M CNY.
Action: human review.

### R-EVD-03 Arithmetic self-consistency (R4/R5 · Med/Low)
Criteria: figures in the text that are arithmetically back-derivable contradict each other (ratio × base failing to restore, quantity × price ≠ amount), and the figures support quantitative conclusions; unverified amounts carry the calibration function of a core judgment.
Case anchor: the Sanmenxia case — 40% advance of 107.592M CNY (back-deriving 269M total) vs 20% penalty of 54.512M (back-deriving 273M) vs 40kt × 4,200 CNY = 168M: three inconsistent totals.
Action: pure arithmetic contradiction → recommend revision; figure supports a core judgment and is flagged pending verification → human review.

### R-EDT-01 Editorial consistency (R5 · Low)
Criteria: index numbering restarted/duplicated, a statute listed twice, reversed ranges ("art. 602 to 599"), cross-section parameter mismatches (body says 30 days, the worked example uses 20).
Action: recommend revision (mechanically fixable).

### R-EDT-02 Obsolete terminology (R5 · Low)
Criteria: using a superseded trade-terms edition (Incoterms 2000's "passes the ship's rail") without version annotation, coexisting with domestic statutory delivery rules in a way that creates interpretive disputes.
Action: recommend revision.

## §3 Case library (defect → fixed form; attached on retrieval hits)

| ID | Defect instance | Rule hit | Fixed form (V3) |
|---|---|---|---|
| C1 | V2 Annex 3 nature disclaimer (self-characterization against substance-based determination) | R-REG-01 | Rewritten as "transaction nature & risk disclosure": difference-settlement confined to breach settlement; regulators/courts may independently determine by substance; cumulative-feature risk disclosed |
| C2 | V2 Clause 8 top-up trigger vs "no daily mark-to-market" disclaimer | R-CER-02 | Margin defined as "performance security, topped up on agreed trigger conditions, not daily mark-to-market settlement" (distinction holds; contradiction dissolved) |
| C3 | V2 Clause 12 "constitutes direct loss" classification | R-EFF-02 | Switched to four-item enumerated carve-out + reverse confirmation "the carve-out's effect is unaffected even if classified indirect" |
| C4 | V2 Clause 14(I) confirm-and-may-not-assert structure | R-EFF-01 | Changed to factual confirmation + new paragraph 4 "does not constitute an advance exclusion of art. 533" |
| C5 | V2 Annex 1 numbering 6/7 duplicated/restarted | R-EDT-01 | Renumbered consecutively 1–9 |
| C6 | V2 §1.4 docket-less Fujian High Court lead | R-EVD-01/02 | Downgraded to "no docket number provided, not independently verified, directional note only" |
| C7 | V2 §7.5 "only two ways out" | R-CER-01/02 | Three-layer defenses added + qualifier that the proviso is not absolute |
| C8 | V2 abstract's 0.28% reduction rate + 105K/545M inconsistency | R-EVD-03 | Downgraded to "on the order of hundreds of thousands"; quantitative calibration removed from the abstract; third inconsistency disclosed |
| C9 | V2 Clause 7(IV) undifferentiated 0.05%/day late-payment rate | R-EFF-03 | Late payment reset from 0.03%/day with §6.4 tiered justification by breach type |
| C10 | V2 §5.3 heading "judicial confirmation" | R-CER-01 | Retitled "judicial sample and transplantability" |

## §4 Precedence and action mapping

- Verdict precedence: R1 red line > R2 enforceability > R4 evidence > R3 certainty > R5 editorial. On multi-rule hits, categorize by the highest class; register the rest as accompanying rules.
- Action enum: `pass` / `revise` (recommended, non-blocking) / `block` (must revise before publication) / `human` (escalate to human review).
- Default mapping: R1 → human; R2 → block or revise (per certainty); R3/R4 → revise or human (human when core judgments are involved); R5 → revise.
- Recheck agent's duties (workflow step ④): uphold or overturn samples that are ambiguous (weak evidence, rule conflict, speculative) or conflicting (mutually exclusive categories, differing actions across rules); the human-escalation ratio is itself an evaluation metric.
