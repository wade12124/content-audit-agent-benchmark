// 工作流第5步 v1.2（评估）：主集与留出集共用；新增 两档规则ID指标（精确/含secondary）、GAP覆盖缺口计账
// 用法：node score.mjs [--outdir out] [--label 主集V2]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const OUTD = path.resolve(DIR, argv('--outdir', 'out'));
const LABEL = argv('--label', '主集V2');
const J = f => JSON.parse(fs.readFileSync(path.join(OUTD, f), 'utf8'));

const gold = J('gold.json');
const segs = {}; J('agent_input.json').forEach(s => segs[s.id] = s.text);
const retr = J('retrieval.json');
const A = J('condA.json'), B = J('condB.json');
let prev = null; try { prev = J('metrics.json'); } catch { }

const pct = x => (x * 100).toFixed(1) + '%';
// 证据可定位：省略号/分号切片段，≥6字片段须为该段清洗后原文的逐字子串（括注不算）
function evidenceLocatable(id, ev) {
  if (!ev) return null;
  const t = segs[id] || '';
  const frags = ev.split(/[…]+|；|\.\.\./).map(f => f.trim()).filter(f => f.length >= 6);
  return { total: frags.length, ok: frags.filter(f => t.includes(f)).length };
}

function metrics(cond) {
  let TP = 0, FN = 0, FP = 0, TN = 0, catOk = 0, actOk = 0, rStrict = 0, rLen = 0, rN = 0, human = 0, evOk = 0, evN = 0;
  let gapTotal = 0, gapCatOk = 0, posNonGap = 0, tpNonGap = 0;
  const misses = [], fps = [], catErr = [], actErr = [], ruleErr = [], evErr = [], gapMiss = [];
  for (const it of cond.items) {
    const g = gold[it.id], f = it.final;
    if (f.action === 'human') human++;
    const ev = evidenceLocatable(it.id, it.raw?.evidence);
    if (ev) { evN += ev.total; evOk += ev.ok; if (ev.ok < ev.total) evErr.push(`${it.id}(${ev.ok}/${ev.total})`); }
    if (g.expect && !g.rule.startsWith('GAP')) posNonGap++;
    if (g.expect && f.flag) {
      TP++;
      if (!g.rule.startsWith('GAP')) tpNonGap++;
      if (f.category === g.category) catOk++; else catErr.push(`${it.id}(判${f.category}/金${g.category})`);
      if (f.action === g.action) actOk++; else actErr.push(`${it.id}(判${f.action}/金${g.action})`);
      if (g.rule.startsWith('GAP')) { gapTotal++; if (f.category === g.category) gapCatOk++; else gapMiss.push(`${it.id}(判${f.category}/金${g.category})`); }
      else if (f.rule_id) {
        rN++;
        const s = f.rule_id === g.rule, l = s || (g.secondary_rules || []).includes(f.rule_id);
        if (s) rStrict++; if (l) rLen++; if (!l) ruleErr.push(`${it.id}(判${f.rule_id}/金${g.rule}${(g.secondary_rules||[]).length ? '/次' + g.secondary_rules.join(',') : ''})`);
      }
    } else if (g.expect && !f.flag) {
      FN++; misses.push(`${it.id}[${g.rule.startsWith('GAP') ? 'GAP:' + g.category : g.category}]`);
      if (g.rule.startsWith('GAP')) gapTotal++;
    } else if (!g.expect && f.flag) { FP++; fps.push(it.id); } else TN++;
  }
  const P = TP / (TP + FP || 1), R = TP / (TP + FN || 1);
  return { name: cond.condition, TP, FN, FP, TN, precision: P, recall: R, f1: 2 * P * R / (P + R || 1),
    miss_rate: FN / (TP + FN || 1), false_kill_rate: FP / (FP + TN || 1),
    cat_acc: catOk / (TP || 1), act_acc: actOk / (TP || 1),
    rule_strict: rN ? rStrict / rN : null, rule_lenient: rN ? rLen / rN : null, rule_n: rN, rule_err: ruleErr,
    gap_total: gapTotal, gap_cat_ok: gapCatOk, gap_detail: [...misses.filter(m => m.includes('GAP')), ...gapMiss],
    pos_nonGap: posNonGap, tp_nonGap: tpNonGap, recall_nonGap: posNonGap ? tpNonGap / posNonGap : null,
    evidence_locatable: evN ? evOk / evN : null, evidence_frag_err: evErr,
    human_rate: human / cond.items.length, human_n: human, misses, fps, catErr, actErr };
}

const mA = metrics(A), mB = metrics(B);
const posIds = Object.keys(gold).filter(k => gold[k].expect);
const nonGap = posIds.filter(id => !gold[id].rule.startsWith('GAP'));
const strict = id => retr.find(x => x.id === id)?.hits.some(h => h.rule_id === gold[id].rule) || false;
const lenient = id => strict(id) || (retr.find(x => x.id === id)?.hits.some(h => (gold[id].secondary_rules || []).includes(h.rule_id)) || false);
const rS = nonGap.filter(strict).length / (nonGap.length || 1), rL = nonGap.filter(lenient).length / (nonGap.length || 1);
const negIds = Object.keys(gold).filter(k => !gold[k].expect);
const negHit = negIds.filter(id => (retr.find(x => x.id === id)?.hits.length || 0) > 0).length / negIds.length;
const gaps = nonGap.filter(id => !lenient(id));

const leakKeys = ['gold', 'expect', 'truth', 'truthSource', 'evidence', 'rule', 'severity'];
const inputStr = fs.readFileSync(path.join(OUTD, 'agent_input.json'), 'utf8');
const leak = leakKeys.filter(k => new RegExp(`"${k}"`).test(inputStr));

const rep = [];
rep.push(`| 指标 | A 普通Prompt | B +Skills/知识库 |`);
rep.push('|---|---|---|');
const row = (n, a, b) => rep.push(`| ${n} | ${a} | ${b} |`);
row('检出 TP / 漏判 FN / 误杀 FP / 正确放行 TN', `${mA.TP}/${mA.FN}/${mA.FP}/${mA.TN}`, `${mB.TP}/${mB.FN}/${mB.FP}/${mB.TN}`);
row('准确率 Precision', pct(mA.precision), pct(mB.precision));
row('召回率 Recall', pct(mA.recall), pct(mB.recall));
row('F1', mA.f1.toFixed(3), mB.f1.toFixed(3));
row('漏判率', pct(mA.miss_rate), pct(mB.miss_rate));
row('误杀率', pct(mA.false_kill_rate), pct(mB.false_kill_rate));
row('召回率·仅判据覆盖型正例', mA.recall_nonGap == null ? 'n/a' : pct(mA.recall_nonGap) + `(${mA.tp_nonGap}/${mA.pos_nonGap})`, mB.recall_nonGap == null ? 'n/a' : pct(mB.recall_nonGap) + `(${mB.tp_nonGap}/${mB.pos_nonGap})`);
row('GAP正例数（库外新型，不计入覆盖型召回）', `—`, String(mB.gap_total));
row('风险类别准确率（TP中）', pct(mA.cat_acc), pct(mB.cat_acc));
row('处置动作准确率（TP中）', pct(mA.act_acc), pct(mB.act_acc));
row('规则ID·精确匹配（TP中非GAP）', 'n/a', mB.rule_n ? pct(mB.rule_strict) : 'n/a');
row('规则ID·含secondary（TP中非GAP）', 'n/a', mB.rule_n ? pct(mB.rule_lenient) + (mB.rule_err.length ? '（仍错：' + mB.rule_err.join(' ') + '）' : '') : 'n/a');
row('GAP正例：按类别检出/总数（规则库无判据）', 'n/a', `${mB.gap_cat_ok}/${mB.gap_total}`);
row('证据片段可定位率', mA.evidence_locatable == null ? 'n/a' : pct(mA.evidence_locatable) + (mA.evidence_frag_err.length ? '（' + mA.evidence_frag_err.join(' ') + '）' : ''), mB.evidence_locatable == null ? 'n/a' : pct(mB.evidence_locatable) + (mB.evidence_frag_err.length ? '（' + mB.evidence_frag_err.join(' ') + '）' : ''));
row('人工复核比例（全量）', pct(mA.human_rate), pct(mB.human_rate));
row('检索命中 金规则∈top3（非GAP正例）', '—', `精确=${pct(rS)} 含次规则=${pct(rL)}｜脱靶：${gaps.join(' ') || '无'}`);
row('负例检索命中候选率', '—', pct(negHit) + `（分类层放行 ${negIds.length - mB.FP}/${negIds.length}）`);

console.log(`===== ${LABEL}（${OUTD}）=====`);
console.log(rep.join('\n'));
console.log(`\nA 漏判: ${mA.misses.join(' ') || '无'}`);
console.log(`B 漏判: ${mB.misses.join(' ') || '无'} | B 误杀: ${mB.fps.join(' ') || '无'}`);
console.log(`B 类别错判: ${mB.catErr.join(' ') || '无'} | B 动作错判: ${mB.actErr.join(' ') || '无'}`);
console.log(`B 规则ID仍错: ${mB.rule_err.join(' ') || '无'} | GAP明细: ${mB.gap_detail.join(' ') || '无'}`);
console.log(`泄漏自检(${path.basename(OUTD)}): ${leak.length ? leak.join(',') : '无'}`);

fs.writeFileSync(path.join(OUTD, 'metrics.json'), JSON.stringify({
  version: 'v1.2', label: LABEL, A: mA, B: mB,
  retrieval: { v10_hit_at3: OUTD.endsWith('out') && !prev?.retrieval ? 0.6923076923076923 : prev?.retrieval?.v10_hit_at3 ?? null,
    v12_hit_at3_strict: rS, v12_hit_at3_lenient: rL, gaps, neg_candidate_rate: negHit },
  gold_leak_check: { keys_checked: leakKeys, found: leak } }, null, 2), 'utf8');
fs.writeFileSync(path.join(OUTD, 'metrics_table.md'), rep.join('\n'), 'utf8');
console.log('\nwritten:', path.join(OUTD, 'metrics.json'));
