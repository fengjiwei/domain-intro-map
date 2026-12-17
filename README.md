# 领域入门图谱生成器 · domain-intro-map

把一个陌生领域拆成几个「元概念」，再用它们一层层拼出术语和应用。
核心理念：**元概念 + 三层词谱**，检验标准是「能用元概念把术语拼出来」。
生成的图谱有七个标签页：组合图谱、应用地图、元概念、组合规则、
易混辨析、演化史、练习。

> 🌐 **在线预览**：[领域扫盲 · 入门图谱馆](https://37ohmfbzfwszklohi9i.traesite.cn/#/) —— 用本 Skill 生成的图谱都收在这里，AI、摄影、自媒体三册可直接打开看。

## 两个分支，两种产物

| 分支 | 产物 | 适合场景 |
|---|---|---|
| `main` | 单文件 HTML（数据注入 `template.html`） | 双击离线打开、单册分享、不依赖任何站点 |
| `json-only`（本分支） | 只生成 `data/domains/<slug>.json` | 批量扩领域、收进「领域扫盲 · 入门图谱馆」统一模板渲染 |

`json-only` 分支不生成 HTML，也不改模板：AI 只写一份 JSON 并跑校验，
图谱馆站点用同一套模板按 `?d=<slug>` 请求 JSON 渲染；需要单册离线文件时，
在图谱馆仓库执行 `node build.mjs --export <slug>` 即可导出。
这样批量生成时不必反复输出模板，改一个概念也只改 JSON 里的几行。

## json-only 分支文件

```
├── SKILL.md              Skill 说明与写作规范（只生成 JSON 的流程）
├── validate.mjs          数据校验（与图谱馆站点 tools/validate.mjs 规则一致）
└── references/
    └── schema.md         字段说明与瘦身示例（每字段一两个例子）
```

`main` 分支的 `template.html`、`build.js`、`references/ai-example.js`、
`docs/` 在本分支保持原样未动，单文件模式随时可切回 `main` 使用。

## 使用（json-only）

把本分支目录放到 TRAE 的 Skills 目录下，加载后直接说：

> 帮我入门「XX 领域」，生成图谱 JSON。

Skill 会定范围与 slug、选元概念、写 `data/domains/<slug>.json`，
然后运行校验：

```bash
node validate.mjs data/domains/<slug>.json
```

校验检查：数量范围（元概念 5-12、术语 12-20、应用 20-30 且每类 5-6 等）、
id 唯一、公式引用存在、L1/L2/L3 分层、名称不重复、练习答案合法，
以及 JSON 版新字段 `schemaVersion` / `slug` / `category` / `keywords`。
报错时只改对应几行再跑，不要整份重写。

生成后把 JSON 放进图谱馆仓库的 `data/domains/`，执行 `node build.mjs`
即可收进馆藏，地址为 `index.html?d=<slug>`。

## 数据字段

见 `references/schema.md`。顶层字段：
`schemaVersion`、`slug`、`title`、`scope`、`category`、`desc`、`keywords`、
`meta`、`terms`、`categories`、`apps`、`rules`、`confusions`、`history`、
`quiz1`、`quiz2`。`formula` 是数组，每项 `{"id": "...", "note": "可选"}`，
指向元概念或术语。

## 作者与致谢

- 作者：jiemos
- 邮箱：ajiemos@163.com
- 本技能的思路参考大佬「特科 viktor」的提示词。

## 许可

MIT License
