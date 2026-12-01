# 内容安全审核 Agent 工作流与基准（Content Audit Agent Workflow & Benchmark）

以《氧化铝购销合同法律架构与条款设计研究报告》为业务场景的**法律/合同文档内容审核 Agent** 完整实现与评测基准：业务规则库（Skill 形态）→ 五步工作流（预处理/规则检索/风险分类/复核/输出）→ 标注测试集（主集 27 段 + 留出集 25 段）→ 双条件对照评估（A 普通 Prompt vs B +知识库）。

主文档：[内容安全审核Agent工作流_完整实现.md](内容安全审核Agent工作流_完整实现.md)（方法、指标、局限与修订记录全在其中）。

## English Overview

A complete, reproducible **workflow and evaluation benchmark for a content-audit agent operating on legal and contract documents** (Chinese-language corpus). Instead of generic UGC moderation, the scenario audits a contract-structuring research report against three gates: regulatory red lines (disguised futures / financing-trade schemes), clause enforceability, and factual-evidence verifiability.

**Pipeline (5 steps):** preprocessing → rule retrieval (word-level IDF × criteria-group coverage reranking × repair-marker soft down-weighting × deterministic lint) → risk-classification agent → recheck agent (criteria conformance / ambiguity escalation / cross-section consistency / action minimization) → verdict with rule citation and suggested action. The rule library ships as a Skill: 12 rules, each with conjunctive trigger criteria, statutory anchors, action mapping, plus 10 case anchors defining "what a fixed defect looks like".

**Key findings (the honest ones):**
- On the curated main set (27 segments: 13 positives from a human adversarial-review record, 14 negatives incl. 4 deliberate trigger-word traps), the knowledge-base condition (B) reproduces the established audit judgments perfectly — classification and action 13/13, zero false kills. This measures **offline reproducibility, not generalization**.
- On a **held-out set** (V1×17 + V3×8 segments, rule library frozen throughout), B's recall drops 100% → **53.8%**; on defect types the rules actually cover it stays **+22 points above the plain-prompt baseline (77.8% vs 55.6%)**; out-of-library defect types: **0/4 detected by either condition**. The knowledge base's ceiling equals its coverage of predefined defect types — that is the real conclusion.
- False-kill rate is **0%** in both conditions: all six "repaired-form" passages pass despite high retrieval scores, validating the negative-side modeling of the rule library.

The corpus (three report versions + three adversarial review logs, self-authored, fully de-identified) ships in `corpus/` so every gold label can be independently traced. Limitations — single annotator, demo-scale per-category samples, single-run execution, prototype ≠ production — are documented in section 5 of the main document, and every reported number is mechanically derived by `scripts/score.mjs`.

**Licensing (dual):** code & docs under MIT; all benchmark data (`corpus/`, test sets, `out/`) under **CC BY-NC 4.0** (attribution required, **no commercial use**).

**Full English documentation:** the complete methodology document is translated in [WORKFLOW_EN.md](WORKFLOW_EN.md) (§0–§7 + self-check, all numbers carried over verbatim), and the rule library in [RULES_EN.md](RULES_EN.md) (five risk classes, twelve rules, ten case anchors). The Chinese originals remain authoritative for re-runs; the corpus and annotated data stay in Chinese by design (they are the benchmark objects themselves — translating them would break the verbatim-evidence gold labels).

## 核心结论（先读这里）

- 知识库方案（B）在主集上分类/动作 13/13 满分，但该指标只等于**离线可复现性**；
- 规则库冻结下的留出集实测：B 全量召回 53.8%（主集 100% → 留出 53.8%），判据覆盖型 77.8% vs 基线 A 55.6%，库外新型缺陷（GAP）0/4——**知识库增益的边界＝已定义缺陷类型的覆盖度**；
- 误杀率两条件均为 0，"修复后形态"负样本全部正确放行。

## 目录结构

| 路径 | 内容 |
|---|---|
| `内容安全审核Agent工作流_完整实现.md` | 主文档：工作流设计、评估结果、留出测试、局限性、修订记录 |
| `WORKFLOW_EN.md` / `RULES_EN.md` | 主文档与规则库的完整英文译文（数字与规则 ID 逐字保留，中文原件为准） |
| `skill_审核规则库/` | 审核规则库（人读 SKILL.md + 机读 `rules.json`：12 条规则含判据要素组/修复标记/lint 触发词表 + 10 案例锚） |
| `prompts/` | 三个提示词模板：`classify_generic.md`（A 条件）、`classify_with_rules.md`（B 条件）、`recheck.md`（复核层） |
| `scripts/` | 五个可复跑脚本（Node，路径全相对）：`build_testset.mjs` / `preprocess.mjs` / `retrieve.mjs` / `build_holdout.mjs` / `score.mjs` |
| `out/` | 主集运行快照：`agent_input.json`（零评测字段入模件）、`gold.json`（金标准，与模型输入物理分离）、`retrieval.json`、`condA.json`/`condB.json`（双条件判定）、`metrics.json` |
| `out/holdout/` | 留出集同套产物（V1×17 + V3×8，规则库冻结期实跑） |
| `testset.json` / `testset_holdout.json` | 两版标注测试集 |
| `corpus/氧化铝合同攻击评审/` | 被审语料（只读）：研究报告 V1–V3 全文 + 三轮对抗性评审实录——金标准标注的溯源依据 |

## 复跑

```bash
# 主集（V2，27 段）
node scripts/build_testset.mjs
node scripts/preprocess.mjs
node scripts/retrieve.mjs
node scripts/score.mjs --label 主集V2 --outdir out

# 留出集（V1×17 + V3×8，规则库冻结）
node scripts/build_holdout.mjs
node scripts/preprocess.mjs --testset testset_holdout.json --outdir out/holdout
node scripts/retrieve.mjs --outdir out/holdout
node scripts/score.mjs --label 留出集V1V3 --outdir out/holdout
```

`condA.json`/`condB.json` 为 Agent 按 prompts 执行的运行结果快照（非本地脚本产出）；脚本链可复跑的是预处理、检索与评分，评分全部指标由 `score.mjs` 从快照机械派生，无手填数字。

## 语料说明

`corpus/` 内的合同研究报告为**自撰演示文本**：合同主体为泛称甲/乙方，不含任何真实交易方、企业登记信息或个人数据。三轮评审实录是该基准人工标注真值的原始来源（缺陷逐条登记于评审条款号），供独立核验金标准的构造口径。

## 已知边界

单标注者、样本量演示级、单执行体单次运行、原型≠生产部署——详见主文档 §5。

## 许可证（双许可）

- **代码与文档**（`scripts/`、`prompts/`、`skill_审核规则库/`、README 与主文档）：**MIT**，见 [LICENSE](LICENSE)。
- **数据**（`corpus/` 评审语料、`testset*.json` 标注集、`out/` 全部基准产物）：**CC BY-NC 4.0**（署名-非商业性使用），法律原文见 [LICENSE-DATA-CC-BY-NC-4.0.txt](LICENSE-DATA-CC-BY-NC-4.0.txt)（creativecommons.org 官方 legalcode）。

即：管线代码可自由复用（含商用）；基准数据与语料可署名用于研究/评测，**不得商用**（含打包转售、嵌入商用产品）。
