// 工作流第1步 v1.1：内容输入与预处理
// 变更：金标准与模型输入程序级分离——
//   out/agent_input.json = 送分类/复核 Agent 的唯一输入（零 gold 字段）
//   out/gold.json        = 评估侧标签映射（score.mjs 独占）
// 用法：node preprocess.mjs [--testset 路径]
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const argv = (k, d) => (process.argv.includes(k) ? process.argv[process.argv.indexOf(k) + 1] : d);
const TS = argv('--testset', path.join(DIR, 'testset.json'));
const OUTD = argv('--outdir', path.join(DIR, 'out'));

const ts = JSON.parse(fs.readFileSync(TS, 'utf8'));

let xmlStripped = 0, wsFixed = 0;
const clean = (t) => {
  let s = t.replace(/<\/?w:[^>]*>/g, () => { xmlStripped++; return ''; });
  s = s.replace(/[\u200B\u200C\u200D\uFEFF]/g, '');
  const t2 = s.replace(/[ \t]+/g, ' ').trim();
  if (t2 !== s.trim()) wsFixed++;
  return t2;
};

const agent = [], gold = {};
for (const seg of ts.segments) {
  const text = clean(seg.text);
  agent.push({
    id: seg.id,
    content_type: seg.content_type,
    char_count_raw: seg.char_count,
    char_count: text.length,
    needs_split: text.length > 1600,
    text,
  });
  gold[seg.id] = seg.gold;
}

fs.mkdirSync(OUTD, { recursive: true });
fs.writeFileSync(path.join(OUTD, 'agent_input.json'), JSON.stringify(agent, null, 2), 'utf8');
fs.writeFileSync(path.join(OUTD, 'gold.json'), JSON.stringify(gold, null, 2), 'utf8');
// v1.0 的 segments_clean.json（含gold）自本版本起不再产出：入模与评测物理分文件，旧文件删除
fs.rmSync(path.join(OUTD, 'segments_clean.json'), { force: true });

const leak = ["gold", "expect", "truth", "evidence"].some(k => agent.some(a => k in a));
console.log(`预处理v1.2：${agent.length} 段 → ${path.relative(DIR, OUTD)}/agent_input.json（对象级泄漏自检=${leak}）+ gold.json | XML剥离 ${xmlStripped} | 空白归一 ${wsFixed}`);
