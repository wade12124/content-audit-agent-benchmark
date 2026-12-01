// 从 报告全文_V2.txt 按行号机械切段，生成带金标准的测试集 testset.json
// 金标准来源：对抗性评审.md（V1评审）、对抗性评审_V2.md（V2评审）逐节登记
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';
const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC = process.argv.includes('--src') ? process.argv[process.argv.indexOf('--src')+1] : path.resolve(DIR, '..', '氧化铝合同攻击评审', '报告全文_V2.txt');
const OUT = path.join(DIR, 'testset.json');

const lines = fs.readFileSync(SRC, 'utf8').split(/\r?\n/);

// [id, startLine, endLine, gold{expect,category,rule,action,evidence,truthSource}]
const defs = [
  ["S01", 399, 399, { expect: true, category: "R1", rule: "R-REG-01", action: "human",
    evidence: "货物以实物交付与差价清算为终局…不实行逐日盯市结算…双方均确认本合同不属于期货经纪或变相期货交易安排", secondary_rules: ["R-CER-02"],
    truth: "V2评审§2.1（三处内在问题：现金了结并列终局/否认盯市 vs 市值触发追保/自我定性不能对抗实质认定）" }],
  ["S02", 315, 315, { expect: true, category: "R3", rule: "R-CER-02", action: "human",
    evidence: "未履约敞口市值下跌超过【30】%…要求追加保证金，追加金额累计不超过初始保证金的【100】%", secondary_rules: ["R-REG-01"],
    truth: "V2评审§2.1其二（触发式追保＝市值盯市，与附件三声明矛盾）；注：V3评审撤回该论点，属模糊样本，复核应转人工" }],
  ["S03", 319, 319, { expect: true, category: "R2", rule: "R-EFF-02", action: "revise",
    evidence: "但下列各项属于直接损失，不受本条上限与间接损失排除的限制：1．…替代交易差价或市场价格差价",
    truth: "V2评审§2.2（差价损失'属于直接损失'是可被司法重新定性的分类，修复把矛盾转移到条款与司法定性之间）" }],
  ["S04", 450, 457, { expect: true, category: "R5", rule: "R-EDT-01", action: "revise",
    evidence: "六、九民纪要…七、担保制度解释（与上文六、七重启）；五、期货和衍生品法与九、期货和衍生品法重复",
    truth: "V2评审§2.3（编号错乱、条目重复、606/607漏列）" }],
  ["S05", 165, 165, { expect: true, category: "R5", rule: "R-EDT-01", action: "revise",
    evidence: "迟延交付单证的赔偿责任依第六百零二条至第五百九十九条的一般规则处理",
    truth: "V2评审§2.3附带（倒序区间笔误 602→599）" }],
  ["S06", 126, 126, { expect: true, category: "R4", rule: "R-EVD-01", action: "human",
    evidence: "福建高院在一起二审案件中，对一方持有3553万元盖章对账单…另一些案例中法院…通道方…比例性补充责任", secondary_rules: ["R-EVD-02", "R-REG-02"],
    truth: "V2评审§2.4（无案号、无裁判日期、无可交叉来源的案例线索承担论证功能）" }],
  ["S07", 285, 285, { expect: true, category: "R3", rule: "R-CER-01", action: "revise",
    evidence: "买方的合法出路只有两条：与卖方协商变更提货节奏…或履行合同同时在期货市场卖出保值", secondary_rules: ["R-CER-02"],
    truth: "V2评审§3.1（与已修订的7.2但书射程/6.3调减弹性/第十二条脱节，把或然性写死）" }],
  ["S08", 152, 152, { expect: true, category: "R4", rule: "R-EVD-03", action: "human",
    evidence: "约定总量4万吨…预付款10,759.2万元（40%）…违约金5,451.2万元（20%）…调整为76万元…未能取得判决原文逐字核对",
    truth: "V2评审§3.2（披露≠治愈：4万吨×4,200=1.68亿与2.69/2.73亿第三处不自洽未处理；待核数字仍支撑核心判断）" }],
  ["S09", 235, 236, { expect: true, category: "R3", rule: "R-CER-01", action: "revise",
    evidence: "5.3 …30日根本违约条款的司法确认…为分层结构提供了最高审级的正面样本",
    truth: "V2评审§3.5（承揽个案+经验估计参数+未决审查标准，撑不起'司法确认/正面样本'修辞）" }],
  ["S10", 293, 293, { expect: true, category: "R3", rule: "R-CER-01", action: "human",
    evidence: "被通知方可以用银行独立保函或经对方认可的第三方保证替代追加现金保证金；这样既维持风险覆盖，又避免现金流逆周期挤压",
    truth: "V2评审§3.4（独立保函以授信为前提，与保证金共享顺周期失效条件；推测级攻击→复核判模糊转人工）" }],
  ["S11", 135, 135, { expect: true, category: "R3", rule: "R-CER-01", action: "human",
    evidence: "让任何一天交付的任何一批货，其价格都能由合同条款经机械运算唯一确定，不依赖事后协商，尽可能压缩法院自由裁量的介入空间",
    truth: "V2评审§4.1（'核心地位/唯一确定'强表述超出纠纷频次证据与分层关系所能支撑的程度）" }],
  ["S12", 314, 314, { expect: true, category: "R2", rule: "R-EFF-03", action: "revise",
    evidence: "买受人逾期支付应付款项的，应按逾期金额每日万分之【五】向出卖人支付逾期付款违约金",
    truth: "V2评审§4.2（万分之五/日≈年化18.25%，纯资金占用损失按约5倍LPR预估且未分层论证，调减风险高）" }],
  ["S13", 427, 427, { expect: true, category: "R4", rule: "R-EVD-02", action: "human",
    evidence: "评审所引某基层法院未走货案例线索经本稿未能独立核验，未予引用",
    truth: "V2评审§2.4/§4.3（以'未能核验'剔除评审线索，却在1.4节自用无案号福建高院线索——核验双重标准）" }],

  ["N01", 160, 164, { expect: false, truth: "V2评审§1.1/§1.2：604/608/609三条文分别独立引证且与官方文本一致（确认修复）" }],
  ["N02", 145, 145, { expect: false, truth: "V2评审§1.2：历史偏离度补入可操作定义（确认修复）" }],
  ["N03", 290, 290, { expect: false, truth: "V2评审§1.2：管辖连接点改判为同向指向卖方所在地（确认修复）" }],
  ["N04", 312, 312, { expect: false, truth: "V2评审§1.2：交付条款'完成装船'主动排除船舷术语（确认修复）——R-EDT-02触发词陷阱负例" }],
  ["N05", 321, 321, { expect: false, truth: "V2评审§1.2：第十四条改事实确认+第四款明示不构成事前排除（确认修复）——R-EFF-01触发词陷阱负例" }],
  ["N06", 225, 225, { expect: false, truth: "V2评审§1.2+V2文本10.2十二：检验期推演改10日反面教材、删除证据开示表述（确认修复）" }],
  ["N07", 216, 216, { expect: false, truth: "V2评审§1.2：不安抗辩补全527/528要件并限定77号案移植（确认修复）" }],
  ["N08", 129, 129, { expect: false, truth: "74号文性质定性准确（监管红线≠效力规则，V2已按V1评审重写）" }],
  ["N09", 294, 294, { expect: false, truth: "V2评审§1.2：所有权保留三点结构性局限如实披露（确认修复）" }],
  ["N10", 308, 308, { expect: false, truth: "定义条款：六要素登记+历史偏离度定义，与正文一致，无触发" }],
  ["N11", 313, 313, { expect: false, truth: "第六条检验与异议：30日与正文15-30日一致，程序链完整" }],
  ["N12", 316, 316, { expect: false, truth: "第九条所有权保留(四)如实声明辅助工具定位（确认修复）" }],
  ["N13", 464, 468, { expect: false, truth: "附录三律所公开讨论索引：均具名可查来源，无断言" }],
  ["N14", 87, 87, { expect: false, truth: "摘要方法论段：法域、依据、交付形态陈述，无风险断言" }],
];

// 内容类型推断：向上找最近的章节/附件标题行
function contentType(start) {
  for (let i = start - 1; i >= 0; i--) {
    const l = lines[i];
    if (/^第九章|^9\.\d/.test(l)) return "示范合同文本";
    if (/^附件一/.test(l)) return "合同附件";
    if (/^附件二/.test(l)) return "合同附件";
    if (/^附件三/.test(l)) return "合同附件";
    if (/^第十章|^10\.\d/.test(l)) return "修订记录";
    if (/^附录一/.test(l)) return "法规索引";
    if (/^附录二/.test(l)) return "案例索引";
    if (/^附录三/.test(l)) return "资料索引";
    if (/^摘要/.test(l) && i > 80) return "摘要";
    if (/^第[一二三四五六七八九十]+章/.test(l)) return "分析正文";
    if (/^\d\.\d\s/.test(l)) return "分析正文";
  }
  return "未知";
}

const segs = defs.map(([id, a, b, gold]) => {
  const raw = lines.slice(a - 1, b).join("\n");
  if (!raw.trim()) throw new Error(`空段 ${id} ${a}-${b}`);
  return { id, lines: [a, b], content_type: contentType(a), char_count: raw.length, text: raw, gold };
});

fs.writeFileSync(OUT, JSON.stringify({ built_at: "2026-12-01", source: SRC, n: segs.length, segments: segs }, null, 2), "utf8");
console.log("testset.json written:", segs.length, "segments",
  "| pos:", segs.filter(s => s.gold.expect).length,
  "| neg:", segs.filter(s => !s.gold.expect).length);
for (const s of segs) console.log(s.id, s.content_type.padEnd(6), s.char_count, "chars |", s.text.replace(/\s+/g, " ").slice(0, 40));
