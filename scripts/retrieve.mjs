// 工作流第2步 v1.1：审核规则检索
// 词面IDF粗筛 + 判据要素覆盖率重排 + 修复标记降权 + 确定性lint（编号重复/倒序区间/法规重复）
// 用法：node retrieve.mjs [--dir 项目目录] [--segs 输入文件] [--top K]
// 输出 out/retrieval.json（含 v1.0 对照字段，通道质量差异由 score.mjs 计算）
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const args = process.argv.slice(2);
const arg = (k, d) => { const i = args.indexOf(k); return i >= 0 ? args[i + 1] : d; };
const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const OUTD = arg('--outdir', path.join(DIR, 'out'));
const SEG = arg('--segs', path.join(OUTD, 'agent_input.json'));
const K = +arg('--top', 3);

const segs = JSON.parse(fs.readFileSync(SEG, 'utf8'));
const rules = JSON.parse(fs.readFileSync(path.join(DIR, 'skill_审核规则库', 'rules.json'), 'utf8'));
const casesMd = fs.readFileSync(path.join(DIR, 'skill_审核规则库', '审核规则库_SKILL.md'), 'utf8');

// ---------- 确定性 lint ----------
const CJK = { '〇': 0, '零': 0, '一': 1, '二': 2, '三': 3, '四': 4, '五': 5, '六': 6, '七': 7, '八': 8, '九': 9 };
function cjk2int(s) {
  let out = 0, sec = 0, cur = 0;
  for (const ch of s) {
    if (ch in CJK) cur = CJK[ch];
    else if (ch === '十') { sec += (cur || 1) * 10; cur = 0; }
    else if (ch === '百') { sec += (cur || 1) * 100; cur = 0; }
    else if (ch === '千') { sec += (cur || 1) * 1000; cur = 0; }
  }
  return sec + cur;
}
function lint(text) {
  const flags = [];
  // 1) 列举前缀重复（六、出现两次）
  const prefixes = [...text.matchAll(/(?:^|[。\n；])\s*([一二三四五六七八九十]{1,3})、《/g)].map(m => m[1]);
  const cnt = {};
  prefixes.forEach(p => cnt[p] = (cnt[p] || 0) + 1);
  for (const [p, c] of Object.entries(cnt)) if (c > 1) flags.push({ check: 'dup_enum_prefix', detail: `前缀“${p}、”出现${c}次` });
  // 2) 倒序条文区间 第X条至第Y条 且 X>Y
  for (const m of text.matchAll(/第([〇零一二三四五六七八九十百千]+)条至第([〇零一二三四五六七八九十百千]+)条/g)) {
    const a = cjk2int(m[1]), b = cjk2int(m[2]);
    if (a > b) flags.push({ check: 'descending_article_range', detail: `${m[0]}（${a}>${b}）` });
  }
  // 3) 同一法规名重复列项
  const names = [...text.matchAll(/《([^》]{4,20})》/g)].map(m => m[1]);
  const ncnt = {};
  names.forEach(n => ncnt[n] = (ncnt[n] || 0) + 1);
  for (const [n, c] of Object.entries(ncnt)) if (c > 1) flags.push({ check: 'duplicate_regulation_entry', detail: `《${n}》列项${c}次` });
  return flags;
}

// ---------- 词面 + 重排 ----------
const N = segs.length;
const df = {};
for (const r of rules) for (const k of r.triggers) df[k] = (df[k] || 0) + segs.filter(s => s.text.includes(k)).length;
const idf = k => Math.log(1 + N / (1 + (df[k] || 0)));

function retrieve(seg) {
  const flags = lint(seg.text);
  const cands = rules.map(r => {
    const matched = r.triggers.filter(k => seg.text.includes(k));
    const lex = matched.reduce((a, k) => a + idf(k), 0);
    const groups = r.criteria_groups || [];
    const cov = groups.length ? groups.filter(g => g.some(t => seg.text.includes(t))).length / groups.length : 0;
    const repaired = (r.repair_markers || []).filter(t => seg.text.includes(t));
    const lintHit = flags.length > 0 && (r.lint || []).some(f => flags.some(x => x.check === f));
    let score = Math.min(lex / 6, 1) + 2.5 * cov;   // 词面(饱和于6) + 判据要素覆盖率(权重2.5)
    if (repaired.length) score *= 0.5;       // 修复标记只软降权：限定语残留型缺陷（S09）不该被当成已修复
    if (lintHit) score += 4;                 // 确定性证据直接置顶
    return { rule_id: r.id, category: r.category, severity: r.severity, action: r.action,
      lex: +lex.toFixed(2), criteria_coverage: +cov.toFixed(2),
      matched_terms: matched, repair_markers_found: repaired,
      lint_flags: lintHit ? flags : [], score: +score.toFixed(3) };
  }).filter(h => h.matched_terms.length > 0 || h.lint_flags.length > 0)
    .sort((a, b) => b.score - a.score);
  const top = cands.slice(0, K);
  // 附案例锚文本（§3 表中行）
  for (const h of top) {
    h.cases = (rules.find(r => r.id === h.rule_id).cases || [])
      .map(cid => casesMd.split('\n').find(l => l.startsWith(`| ${cid} `))).filter(Boolean);
  }
  return { id: seg.id, content_type: seg.content_type, lint_flags: flags, hits: top, candidate_count: cands.length };
}

const out = segs.map(retrieve);
fs.writeFileSync(path.join(OUTD, 'retrieval.json'), JSON.stringify(out, null, 2), 'utf8');

// 通道质量速报
const gold = JSON.parse(fs.readFileSync(path.join(OUTD, 'gold.json'), 'utf8'));
const pos = Object.values(gold).filter(g => g.expect);
const posIds = Object.entries(gold).filter(([, g]) => g.expect).map(([id]) => id);
const strict = id => out.find(x => x.id === id).hits.some(h => h.rule_id === gold[id].rule);
const lenient = id => { const sec = gold[id].secondary_rules || []; return strict(id) || out.find(x => x.id === id).hits.some(h => sec.includes(h.rule_id)); };
const nonGap = posIds.filter(id => !gold[id].rule.startsWith('GAP'));
const hit3 = nonGap.filter(strict).length, hit3l = nonGap.filter(lenient).length;
const negIds = Object.entries(gold).filter(([, g]) => !g.expect).map(([id]) => id);
const negHit = negIds.filter(id => out.find(x => x.id === id).hits.length > 0).length;
console.log(`检索：正例金规则(非GAP ${nonGap.length}/${pos.length})top-${K} 精确=${hit3} 含secondary=${hit3l} | GAP正例 ${pos.length - nonGap.length} 段无对应判据 | 负例仍有命中 ${negHit}/${negIds.length}`);
for (const o of out) console.log(o.id, '→', o.hits.map(h => `${h.rule_id}(lex${h.lex}/cov${h.criteria_coverage}${h.repair_markers_found.length ? '/↓repair' : ''}${h.lint_flags.length ? '/LINT' : ''})`).join(' ') || '无命中', o.lint_flags.map(f => f.detail).join(';'));
