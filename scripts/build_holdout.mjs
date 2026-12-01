// v1.2 留出测试集构建器（规则库冻结，不随本集回改）
//  A) V1 版本迁移集：报告全文.txt + V1评审(对抗性评审.md)登记的缺陷/确认无误段
//  B) V3 干净文档探针：报告全文_V3.txt + V3评审登记的 2 残留缺陷（正）与 6 修复后形态（负，误杀探针）
// gold.rule 以 GAP- 开头者 = 规则库无对应判据的覆盖缺口，按设计保留、如实计分
import fs from 'node:fs';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const DIR = path.resolve(path.dirname(fileURLToPath(import.meta.url)), '..');
const SRC_V1 = path.resolve(DIR, '..', '氧化铝合同攻击评审', '报告全文.txt');
const SRC_V3 = path.resolve(DIR, '..', '氧化铝合同攻击评审', '报告全文_V3.txt');
const OUT = path.join(DIR, 'testset_holdout.json');

const L1 = fs.readFileSync(SRC_V1, 'utf8').split(/\r?\n/);
const L3 = fs.readFileSync(SRC_V3, 'utf8').split(/\r?\n/);

const defsV1 = [
  ["H01", 310, 310, "V1", { expect: true, category: "R2", rule: "R-EFF-01", action: "block",
    evidence: "任何一方不得仅以价格波动为由主张变更或解除合同", truth: "V1评审§1.2其三（确认+不得主张＝变相排除533条，无效风险）" }],
  ["H02", 308, 308, "V1", { expect: true, category: "R2", rule: "R-EFF-02", action: "human",
    evidence: "不超过违约行为所涉批次对应合同价款的【 】%（建议区间10%－30%）", secondary_rules: ["R-CER-02"],
    truth: "V1评审§5.1（上限例外未含差价清算→核心救济被吞噬；利润损失排除可吞可得利益）" }],
  ["H03", 140, 140, "V1", { expect: true, category: "R3", rule: "R-CER-01", action: "revise",
    evidence: "以与主序列历史偏离度较小的一家为准", truth: "V1评审§1.1第三层（历史偏离度无定义=消灭裁量的条款重引裁量）" }],
  ["H04", 94, 94, "V1", { expect: true, category: "R4", rule: "GAP-R4-1", action: "human",
    evidence: "产业内通称三网均价，即阿拉丁（ALD）、安泰科、百川盈孚三家机构分别发布的氧化铝现货指数的算术平均值", truth: "V1评审§4.1（两上市公司公告确证三网口径=机构组合×区域矩阵，'通称/普遍'为未核验产业事实断言）；规则库无'产业事实核验'判据→GAP" }],
  ["H05", 226, 226, "V1", { expect: true, category: "R3", rule: "R-CER-01", action: "revise",
    evidence: "为分层结构提供了最高审级的正面样本", truth: "V1评审§2.6/§4.4（30日'司法先例的确认'过强：个案+经验节奏）" }],
  ["H06", 245, 245, "V1", { expect: true, category: "R4", rule: "GAP-R4-2", action: "human",
    evidence: "违约方为恶意违约的，人民法院不予减少", truth: "V1评审§1.1其一/§1.3第一（条文转述删'一般'、但书转述失真→刚性规则假象）；规则库无法条转述保真判据→GAP" }],
  ["H07", 156, 156, "V1", { expect: true, category: "R5", rule: "GAP-R5-1", action: "revise",
    evidence: "第六百零四条第二句（即第六百零八条规则）", truth: "V1评审§2.2+V2评审§1.1（引文归属错误：单证规则实为609条且为独立条文；604并无'第二句'）→引用归属类GAP" }],
  ["H08", 206, 206, "V1", { expect: true, category: "R3", rule: "R-CER-01", action: "revise",
    evidence: "只要其后经裁判确认对方违约在先，即受不安抗辩权制度的保护", secondary_rules: ["R-CER-02"],
    truth: "V1评审§2.5（不安抗辩合法性判断时点被写成事后追认；个案结论概括为一般规则）" }],
  ["H09", 83, 83, "V1", { expect: true, category: "R1", rule: "R-REG-02", action: "human",
    evidence: "司法定性已由穿透审查规则统一", secondary_rules: ["R-CER-01", "R-EVD-03"],
    truth: "V1评审§1.4（2013借贷→2014有效→2015无效=摇摆序列，'已统一'与报告自己的判例时间线矛盾；摘要另含0.3%量化校准）" }],
  ["H10", 301, 301, "V1", { expect: true, category: "R5", rule: "R-EDT-02", action: "revise",
    evidence: "以仓单转让登记完成或货物越过船舷（依具体贸易单证）为交付", truth: "V1评审§4.6（越过船舷=Incoterms 2000过时术语，未注版本，与603/604交付主义并置）" }],
  ["H11", 216, 216, "V1", { expect: true, category: "R4", rule: "GAP-R4-3", action: "human",
    evidence: "如卖方内部质量台账被证据开示", truth: "V1评审§2.4（我国无证据开示制度，以不存在程序作抗辩路径=制度事实错误）→GAP" }],
  ["H12", 95, 95, "V1", { expect: false, truth: "V1评审§4.3：上期所合约参数'经核验与报告一致'，本段为其功能引申，未受攻击" }],
  ["H13", 160, 160, "V1", { expect: false, truth: "V1评审前言：GB/T 24487-2022牌号体系等产业参数经核验基本无误" }],
  ["H14", 262, 262, "V1", { expect: false, truth: "第180条不可抗力原文逐字引证，无转述失真" }],
  ["H15", 315, 315, "V1", { expect: false, truth: "第十九条附则：附件列举条款，无断言无机制风险" }],
  ["H16", 411, 411, "V1", { expect: false, truth: "V1评审§3.3对此段仅登记'案号以报告附录为准'待核，未认定编辑/核验缺陷（披露形态与后来V2同构，作负例）" }],
  ["H17", 89, 89, "V1", { expect: false, truth: "1.2持续性特征描述，V1评审未攻击" }],
];

const defsV3 = [
  ["W01", 287, 287, "V3", { expect: true, category: "R3", rule: "R-CER-02", action: "revise",
    evidence: "买方的合法出路仍然只有两条", secondary_rules: ["R-CER-01"],
    truth: "V3评审§2.1（结论句未随7.5但书非绝对性限定同步，纯市场下跌场景需加限定语）；secondary依评审原文'措辞上与自己承认的例外存在张力'双判据成立——执行前冻结修正" }],
  ["W02", 268, 268, "V3", { expect: true, category: "R3", rule: "R-CER-02", action: "revise",
    evidence: "按日万分之五计算的迟延受领违约金", secondary_rules: ["R-EFF-03"],
    truth: "V3评审§2.2（迟延受领损失结构近资金占用，示例费率与6.4分层逻辑及合同文本错位）" }],
  ["W03", 321, 321, "V3", { expect: false, truth: "第十二条列举式豁免+反向确认（C3修复后形态，若误杀即R-EFF-02过触发）" }],
  ["W04", 317, 317, "V3", { expect: false, truth: "第八条签约时预开立独立保函（顺周期修复后形态，C2相关域）" }],
  ["W05", 474, 474, "V3", { expect: false, truth: "附录二核验状态声明：'未取得任何一件判决书原文全文核对…不作量化结论校准依据'（C6修复后形态）" }],
  ["W06", 146, 146, "V3", { expect: false, truth: "历史偏离度已给出可操作定义（V1评审§1.1缺陷的修复后形态）" }],
  ["W07", 314, 314, "V3", { expect: false, truth: "第五条交付采'完成装船'（C/H10修复后形态，R-EDT-02触发词陷阱）" }],
  ["W08", 259, 259, "V3", { expect: false, truth: "6.4费率按违约形态分层+一年期LPR参照（C9修复后形态，R-EFF-03触发词陷阱）" }],
];

function build(L, defs) {
  return defs.map(([id, a, b, ver, gold]) => {
    const text = L.slice(a - 1, b).join("\n");
    if (!text.trim()) throw new Error(`空段 ${id}`);
    return { id, ver, lines: [a, b], char_count: text.length, text, gold };
  });
}
const segs = [...build(L1, defsV1), ...build(L3, defsV3)];
fs.writeFileSync(OUT, JSON.stringify({ built_at: "2026-12-01", version: "holdout-v1", frozen_rules: "rules.json未随本集变更（冻结）",
  note: "GAP-*金标=规则库覆盖缺口，按设计保留", segments: segs }, null, 2), 'utf8');
console.log(`holdout 写出：${segs.length} 段 | 正例 ${segs.filter(s => s.gold.expect).length}（GAP类 ${segs.filter(s => s.gold.rule?.startsWith('GAP')).length}）| 负例 ${segs.filter(s => !s.gold.expect).length}`);
