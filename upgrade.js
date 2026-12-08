#!/usr/bin/env node
// 把「用旧版本技能生成的图谱 HTML」升级到最新模板(含移动端适配)。
// 用法: node upgrade.js <旧.html> [更多.html ...]
// 原理: 旧文件里内嵌了完整数据 const DATA = {...};;,抽出后用当前 template.html 重新注入,
//       内容不变,界面与交互升级到最新版。输出为 <原名>.mobile.html。
const fs = require("fs");
const os = require("os");
const path = require("path");
const { execFileSync } = require("child_process");

const files = process.argv.slice(2);
if (!files.length) {
  console.error("用法: node upgrade.js <旧.html> [更多.html ...]");
  process.exit(2);
}

// 匹配 <script> 里的 `const DATA = {...};;` 到渲染逻辑之间的整段数据
const RE_DATA = /const DATA = ([\s\S]*?);;\s*\n\s*\/\* =+ 渲染逻辑/;
let ok = 0, skip = 0;

for (const f of files) {
  if (!fs.existsSync(f)) { console.error("跳过(文件不存在): " + f); skip++; continue; }
  const html = fs.readFileSync(f, "utf8");
  const m = html.match(RE_DATA);
  if (!m) { console.error("跳过(未找到内嵌数据,可能不是本技能生成的 HTML): " + f); skip++; continue; }

  const data = m[1].trim();
  const out = f.replace(/\.[^./\\]+$/, "") + ".mobile.html";
  const tmp = path.join(os.tmpdir(), "dim-data-" + process.pid + "-" + Date.now() + ".js");
  fs.writeFileSync(tmp, data);
  try {
    process.stdout.write(execFileSync("node", [path.join(__dirname, "build.js"), tmp, out], { encoding: "utf8" }));
    ok++;
  } catch (e) {
    console.error("升级失败: " + f + "\n" + (e.stderr || e.message));
  } finally {
    fs.unlinkSync(tmp);
  }
}

console.log("完成: 成功升级 " + ok + " 个" + (skip ? ",跳过 " + skip + " 个" : "") + "。");
