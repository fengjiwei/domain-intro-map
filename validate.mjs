// 领域图谱数据校验（零依赖，Node 18+）
// 规则与「领域入门图谱生成器 Skill」main 分支 build.js 保持一致，
// 另加 JSON 版新字段：schemaVersion / slug / category / keywords。
//
// 用法：
//   node tools/validate.mjs data/domains/ai.json [更多文件...] [--lenient]
//   --lenient  分层组合规则只告警，不报错
// 作为模块：import { validateDomain } from "./tools/validate.mjs";

const isStr = (v) => typeof v === "string" && v.trim().length > 0;
const isArr = (v) => Array.isArray(v);
const between = (n, lo, hi) => n >= lo && n <= hi;

/**
 * 校验一份领域图谱数据。
 * @param {object} D 数据对象
 * @param {{lenient?: boolean}} [opts]
 * @returns {{errors: string[], warnings: string[], counts: object|null}}
 */
export function validateDomain(D, opts = {}) {
  const lenient = !!opts.lenient;
  const errs = [];
  const warns = [];
  const need = (c, m) => { if (!c) errs.push(m); };

  if (!D || typeof D !== "object" || Array.isArray(D)) {
    return { errors: ["数据不是一个 JSON 对象"], warnings: [], counts: null };
  }

  /* ---------- JSON 版新字段 ---------- */
  need(D.schemaVersion === 1, "schemaVersion 必须是 1，现在是 " + D.schemaVersion);
  need(isStr(D.slug) && /^[a-z0-9][a-z0-9-]*$/.test(D.slug), "slug 必须是小写字母/数字/连字符，现在是 " + D.slug);
  need(isStr(D.category), "缺少 category（分类）");
  need(isArr(D.keywords) && D.keywords.every(isStr), "keywords 必须是字符串数组");

  need(isStr(D.title), "缺少 title（页面标题）");
  need(isStr(D.scope), "缺少 scope（范围说明）");
  for (const k of ["meta", "terms", "categories", "apps", "rules", "confusions", "history", "quiz1", "quiz2"]) {
    need(isArr(D[k]), "缺少数组字段: " + k);
  }
  if (errs.length) return { errors: errs, warnings: warns, counts: null };

  const ids = new Set();
  const addId = (id, where) => {
    need(!!id, where + " 缺少 id");
    if (ids.has(id)) errs.push("id 重复: " + id);
    ids.add(id);
  };

  /* ---------- 元概念 ---------- */
  need(between(D.meta.length, 5, 12), "元概念应为 5-12 个，现在是 " + D.meta.length);
  D.meta.forEach((m) => {
    addId(m.id, "元概念");
    ["name", "plain", "metaphor"].forEach((k) => need(isStr(m[k]), "元概念 " + m.id + " 缺少 " + k));
  });
  const metaIds = new Set(D.meta.map((m) => m.id));

  /* ---------- 术语 ---------- */
  need(between(D.terms.length, 12, 20), "术语应为 12-20 个，现在是 " + D.terms.length);
  const lv = {};
  D.terms.forEach((t) => {
    addId(t.id, "术语");
    ["name", "brief", "metaphor", "weakness", "deeper"].forEach((k) => need(isStr(t[k]), "术语 " + t.id + " 缺少 " + k));
    need([1, 2, 3].includes(t.level), "术语 " + t.id + " 的 level 必须是 1、2、3");
    need(isArr(t.formula) && t.formula.length > 0, "术语 " + t.id + " 缺少 formula");
    need(isArr(t.examples) && between(t.examples.length, 1, 2), "术语 " + t.id + " 的例子应为 1-2 个");
    need(t.faq && isStr(t.faq.q) && isStr(t.faq.a), "术语 " + t.id + " 缺少常见疑问 faq{q,a}");
  });
  const termLv = (id) => { const t = D.terms.find((x) => x.id === id); return t ? t.level : 0; };
  const checkRefs = (list, where) =>
    (list || []).forEach((f) => need(!!f && ids.has(f.id), where + " 的公式引用了不存在的 id: " + (f && f.id)));
  D.terms.forEach((t) => {
    checkRefs(t.formula, "术语 " + t.id);
    const metas = t.formula.filter((f) => metaIds.has(f.id)).length;
    const l1 = t.formula.filter((f) => termLv(f.id) === 1).length;
    const l2 = t.formula.filter((f) => termLv(f.id) === 2).length;
    const msg = "术语 " + t.id + " 标为 L" + t.level + "，但公式是 ";
    if (t.level === 1 && !(metas >= 1 && metas <= 2 && metas === t.formula.length))
      (lenient ? warns : errs).push(msg + "“1-2 个元概念”才成立");
    if (t.level === 2 && l1 < 1) (lenient ? warns : errs).push(msg + "“至少 1 个 L1 术语 + 其他”才成立");
    if (t.level === 3 && l2 < 2) (lenient ? warns : errs).push(msg + "“至少 2 个 L2 术语”才成立");
    lv[t.level] = (lv[t.level] || 0) + 1;
  });
  [1, 2, 3].forEach((l) => need(lv[l] > 0, "没有 L" + l + " 术语，三层都要有"));

  /* ---------- 应用地图 ---------- */
  need(between(D.categories.length, 4, 6), "应用类别应为 4-6 类，现在是 " + D.categories.length);
  D.categories.forEach((c) => { addId(c.id, "应用类别"); need(isStr(c.name), "应用类别 " + c.id + " 缺少 name"); });
  need(between(D.apps.length, 20, 30), "应用应为 20-30 项，现在是 " + D.apps.length);
  const perCat = {};
  D.apps.forEach((a) => {
    need(!!a.id, "有应用缺少 id");
    ["name", "principle", "tip"].forEach((k) => need(isStr(a[k]), "应用 " + a.id + " 缺少 " + k));
    if (ids.has(a.id)) errs.push("id 重复: " + a.id);
    ids.add(a.id);
    need(D.categories.some((c) => c.id === a.cat), "应用 " + a.id + " 的 cat 不存在: " + a.cat);
    perCat[a.cat] = (perCat[a.cat] || 0) + 1;
    need(isArr(a.formula) && a.formula.length > 0, "应用 " + a.id + " 缺少 formula");
    checkRefs(a.formula, "应用 " + a.id);
  });
  D.categories.forEach((c) =>
    need(between(perCat[c.id] || 0, 5, 6), "类别 " + c.id + " 应有 5-6 项，现在是 " + (perCat[c.id] || 0)));

  /* ---------- 规则 / 辨析 / 演化 ---------- */
  need(between(D.rules.length, 6, 8), "组合规则应为 6-8 条，现在是 " + D.rules.length);
  D.rules.forEach((r, i) => ["a", "b"].forEach((k) => need(isStr(r[k]), "组合规则第 " + (i + 1) + " 条缺少 " + k)));
  need(between(D.confusions.length, 5, 8), "易混辨析应为 5-8 组，现在是 " + D.confusions.length);
  D.confusions.forEach((c, i) => {
    ["a", "b", "common", "one"].forEach((k) => need(isStr(c[k]), "易混辨析第 " + (i + 1) + " 组缺少 " + k));
    need(isArr(c.rows) && c.rows.length === 3 && c.rows.every((r) => isArr(r) && r.length === 3),
      "易混辨析第 " + (i + 1) + " 组需要 3 行逐项区别，每行 3 项");
  });
  need(between(D.history.length, 6, 10), "演化史应为 6-10 条，现在是 " + D.history.length);
  D.history.forEach((h, i) =>
    ["y", "ev", "meta", "terms", "solved"].forEach((k) => need(isStr(h[k]), "演化史第 " + (i + 1) + " 条缺少 " + k)));

  /* ---------- 练习 ---------- */
  need(D.quiz1.length === 5, "看公式猜术语应为 5 道，现在是 " + D.quiz1.length);
  D.quiz1.forEach((q, i) => {
    checkRefs(q.f, "单选第 " + (i + 1) + " 题");
    need(isArr(q.options) && q.options.length === 4, "单选第 " + (i + 1) + " 题需要 4 个选项");
    need(Number.isInteger(q.answer) && q.options[q.answer] !== undefined,
      "单选第 " + (i + 1) + " 题的 answer 不是有效的选项序号");
    need(isStr(q.explain), "单选第 " + (i + 1) + " 题缺少 explain");
  });
  need(D.quiz2.length === 5, "拆新词多选应为 5 道，现在是 " + D.quiz2.length);
  const names = new Set(D.terms.map((t) => t.name));
  D.quiz2.forEach((q, i) => {
    ["name", "desc", "explain"].forEach((k) => need(isStr(q[k]), "多选第 " + (i + 1) + " 题缺少 " + k));
    need(!names.has(q.name), "多选第 " + (i + 1) + " 题的词 “" + q.name + "” 已经在词谱里，请换一个新词");
    need(isArr(q.answer) && q.answer.length > 0 && q.answer.every((x) => metaIds.has(x)),
      "多选第 " + (i + 1) + " 题的 answer 必须全部是元概念的 id");
  });

  /* ---------- 名称不能重复（面板里的词靠名称变成可点） ---------- */
  const allNames = [];
  D.meta.forEach((m) => allNames.push(m.name));
  D.terms.forEach((t) => { allNames.push(t.name); if (t.alias) allNames.push(t.alias); });
  allNames.forEach((n, i) =>
    need(allNames.indexOf(n) === i, "名称重复: " + n + "（元概念名、术语名、别名都不能相同）"));

  return {
    errors: errs,
    warnings: warns,
    counts: {
      meta: D.meta.length,
      terms: D.terms.length,
      levels: { L1: lv[1] || 0, L2: lv[2] || 0, L3: lv[3] || 0 },
      categories: D.categories.length,
      apps: D.apps.length,
      rules: D.rules.length,
      confusions: D.confusions.length,
      history: D.history.length,
      quiz: D.quiz1.length + D.quiz2.length,
    },
  };
}

/* ---------- CLI ---------- */
const isMain = (() => {
  try {
    return import.meta.url === new URL("file://" + process.argv[1]).href;
  } catch {
    return false;
  }
})();

if (isMain) {
  const fs = await import("node:fs");
  const args = process.argv.slice(2).filter((a) => a !== "--lenient");
  const lenient = process.argv.includes("--lenient");
  if (!args.length) {
    console.error("用法: node tools/validate.mjs <data/domains/xxx.json> [...] [--lenient]");
    process.exit(2);
  }
  let failed = 0;
  for (const file of args) {
    let D;
    try {
      D = JSON.parse(fs.readFileSync(file, "utf8"));
    } catch (e) {
      console.error(`✗ ${file} 不是合法 JSON: ${e.message}`);
      failed++;
      continue;
    }
    const { errors, warnings, counts } = validateDomain(D, { lenient });
    warnings.forEach((w) => console.error(`  告警: ${w}`));
    if (errors.length) {
      failed++;
      console.error(`✗ ${file} 共 ${errors.length} 个问题:`);
      errors.forEach((e) => console.error(`  错误: ${e}`));
    } else {
      console.log(
        `✓ ${file} 元概念 ${counts.meta} | 术语 ${counts.terms}(L1 ${counts.levels.L1} / L2 ${counts.levels.L2} / L3 ${counts.levels.L3}) | 应用 ${counts.apps}(${counts.categories} 类) | 规则 ${counts.rules} | 辨析 ${counts.confusions} | 演化 ${counts.history} | 练习 ${counts.quiz}`
      );
    }
  }
  process.exit(failed ? 1 : 0);
}
