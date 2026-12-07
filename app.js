/* ============================================================
   工具箱 — 纯前端本地工具集
   全部计算在本机完成，无网络请求，无依赖
   ============================================================ */
(function () {
'use strict';

/* ---------- helpers ---------- */
const $ = (s, r) => (r || document).querySelector(s);
const $$ = (s, r) => Array.from((r || document).querySelectorAll(s));
const toastEl = () => $('#toast');
let toastTimer = null;
function toast(msg) {
  const t = toastEl();
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 1600);
}
function copyText(text) {
  if (!text) { toast('没有内容可复制'); return; }
  const fallback = () => {
    const ta = document.createElement('textarea');
    ta.value = text;
    ta.setAttribute('readonly', '');
    ta.style.cssText = 'position:fixed;top:0;left:0;opacity:0;pointer-events:none';
    document.body.appendChild(ta);
    ta.select();
    ta.setSelectionRange(0, text.length);
    let ok = false;
    try { ok = document.execCommand('copy'); } catch (e) { ok = false; }
    document.body.removeChild(ta);
    toast(ok ? '已复制' : '复制失败，请手动选中');
  };
  if (navigator.clipboard && window.isSecureContext) {
    navigator.clipboard.writeText(text).then(() => toast('已复制'), fallback);
  } else fallback();
}
const esc = s => String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;');
const pad2 = n => (n < 10 ? '0' : '') + n;

/* ============================================================
   工具定义
   ============================================================ */
const TOOLS = [

/* -------------------- 1. 字数统计 -------------------- */
{
  id: 'wordcount', cat: '文本', name: '字数统计',
  desc: '汉字、字符、词数、段落、阅读时长，边输边算',
  kw: '字数 统计 word count 阅读时长',
  html: `
    <textarea data-k="t" rows="4" placeholder="粘贴文章或输入文字…"></textarea>
    <div class="stats" data-k="s"></div>
    <div class="hint">阅读时长按中文 400 字/分钟、英文 220 词/分钟估算</div>`,
  init(el) {
    const t = $('[data-k="t"]', el), s = $('[data-k="s"]', el);
    function run() {
      const v = t.value;
      const han = (v.match(/[\u3400-\u4dbf\u4e00-\u9fff]/g) || []).length;
      const en = (v.match(/[A-Za-z]+/g) || []).length;
      const digits = (v.match(/\d+/g) || []).length;
      const punct = (v.match(/[，。！？；：、“”‘’（）《》〈〉【】…—·,.!?;:'"()\[\]{}<>\/\\|@#$%^&*+=~_-]/g) || []).length;
      const all = v.length;
      const noSpace = v.replace(/\s/g, '').length;
      const lines = v ? v.split('\n').length : 0;
      const paras = v.split(/\n\s*\n/).filter(x => x.trim()).length;
      const mins = han / 400 + en / 220;
      const read = mins <= 0 ? '—' : mins < 1 ? '<1 分钟' : Math.round(mins) + ' 分钟';
      s.innerHTML =
        row(all, '字符 (含空格)') + row(noSpace, '字符 (不含空白)') + row(han, '汉字') +
        row(en, '英文词') + row(digits, '数字串') + row(punct, '标点') +
        row(lines, '行数') + row(paras, '段落') + row(read, '阅读时长');
    }
    function row(v, label) {
      const big = String(v).length > 5;
      return `<div class="stat"><b${big ? ' style="font-size:13.5px"' : ''}>${v}</b><span>${label}</span></div>`;
    }
    t.addEventListener('input', run);
    run();
  }
},

/* -------------------- 2. 命名格式转换 -------------------- */
{
  id: 'case', cat: '文本', name: '命名格式转换',
  desc: 'camelCase / snake_case / kebab-case 互转，写代码时顺手用',
  kw: 'camel snake kebab pascal 命名 变量 驼峰',
  html: `
    <input data-k="i" type="text" placeholder="user profile name 或 userProfileName">
    <div class="lines" data-k="o"></div>`,
  init(el) {
    const input = $('[data-k="i"]', el), out = $('[data-k="o"]', el);
    function splitWords(str) {
      return String(str)
        .replace(/([a-z0-9])([A-Z])/g, '$1 $2')
        .replace(/([A-Z]+)([A-Z][a-z])/g, '$1 $2')
        .replace(/[_\-.\s]+/g, ' ')
        .trim()
        .split(' ')
        .filter(Boolean)
        .map(w => w.toLowerCase());
    }
    const cap = s => s.charAt(0).toUpperCase() + s.slice(1);
    function run() {
      const w = splitWords(input.value);
      if (!w.length) { out.innerHTML = '<div class="hint">输入任意写法，自动拆词后给出 6 种格式</div>'; return; }
      const forms = [
        ['camelCase', w.map((x, i) => (i ? cap(x) : x)).join('')],
        ['PascalCase', w.map(cap).join('')],
        ['snake_case', w.join('_')],
        ['SCREAMING', w.join('_').toUpperCase()],
        ['kebab-case', w.join('-')],
        ['dot.case', w.join('.')]
      ];
      out.innerHTML = forms.map(([k, v], i) =>
        `<div class="line"><span class="k">${k}</span><span class="v" title="${esc(v)}">${esc(v)}</span>` +
        `<button class="btn mini" data-i="${i}">复制</button></div>`).join('');
      out.querySelectorAll('button').forEach((b, i) => {
        b.onclick = () => copyText(forms[i][1]);
      });
    }
    input.addEventListener('input', run);
    run();
  }
},

/* -------------------- 3. 行处理 -------------------- */
{
  id: 'lines', cat: '文本', name: '行处理',
  desc: '去空行、去重复、排序、加前后缀、批量编号',
  kw: '去重 排序 空行 批量 前缀 后缀 编号 清洗',
  html: `
    <textarea data-k="in" rows="5" placeholder="每行一条，粘贴后自动处理…"></textarea>
    <div class="row tight">
      <label><input type="checkbox" data-o="trim" checked>去首尾空格</label>
      <label><input type="checkbox" data-o="empty" checked>去空行</label>
      <label><input type="checkbox" data-o="uniq">去重复</label>
      <label><input type="checkbox" data-o="num">加序号</label>
    </div>
    <div class="row tight">
      <select data-o="sort" class="grow">
        <option value="">不排序</option>
        <option value="asc">升序 A→Z</option>
        <option value="desc">降序 Z→A</option>
        <option value="len">按长度</option>
        <option value="rev">反转顺序</option>
        <option value="shuffle">随机打乱</option>
      </select>
      <input data-o="pre" type="text" placeholder="前缀" style="flex:1;min-width:50px">
      <input data-o="suf" type="text" placeholder="后缀" style="flex:1;min-width:50px">
    </div>
    <textarea data-k="out" rows="5" readonly placeholder="结果"></textarea>
    <div class="row tight">
      <button class="btn mini" data-a="copy">复制结果</button>
      <button class="btn mini" data-a="back">回填到输入</button>
      <button class="btn mini" data-a="clear">清空</button>
      <span class="hint grow" data-k="cnt"></span>
    </div>`,
  init(el) {
    const inp = $('[data-k="in"]', el), out = $('[data-k="out"]', el), cnt = $('[data-k="cnt"]', el);
    const opt = k => $('[data-o="' + k + '"]', el);
    function run() {
      let arr = inp.value.split('\n');
      if (opt('trim').checked) arr = arr.map(l => l.trim());
      if (opt('empty').checked) arr = arr.filter(l => l.length);
      if (opt('uniq').checked) {
        const seen = new Set();
        arr = arr.filter(l => (seen.has(l) ? false : (seen.add(l), true)));
      }
      const mode = opt('sort').value;
      if (mode === 'asc') arr.sort((a, b) => a.localeCompare(b, 'zh-Hans-CN'));
      else if (mode === 'desc') arr.sort((a, b) => b.localeCompare(a, 'zh-Hans-CN'));
      else if (mode === 'len') arr.sort((a, b) => a.length - b.length);
      else if (mode === 'rev') arr.reverse();
      else if (mode === 'shuffle') {
        for (let i = arr.length - 1; i > 0; i--) {
          const j = Math.floor(Math.random() * (i + 1));
          [arr[i], arr[j]] = [arr[j], arr[i]];
        }
      }
      const pre = opt('pre').value, suf = opt('suf').value, num = opt('num').checked;
      arr = arr.map((l, i) => (num ? (i + 1) + '. ' : '') + pre + l + suf);
      out.value = arr.join('\n');
      cnt.textContent = inp.value.trim() ? '输入 ' + inp.value.split('\n').length + ' 行 → 输出 ' + arr.length + ' 行' : '';
    }
    el.addEventListener('input', run);
    el.addEventListener('change', run);
    $('[data-a="copy"]', el).onclick = () => copyText(out.value);
    $('[data-a="back"]', el).onclick = () => { inp.value = out.value; run(); };
    $('[data-a="clear"]', el).onclick = () => { inp.value = ''; run(); };
    run();
  }
},

/* -------------------- 4. JSON -------------------- */
{
  id: 'json', cat: '文本', name: 'JSON 格式化',
  desc: '美化、压缩、键名排序，顺带校验语法错误',
  kw: 'json format 格式化 压缩 校验 美化',
  html: `
    <textarea data-k="in" rows="6" placeholder='{"name":"张三","tags":["a","b"],"n":1}'></textarea>
    <div class="row tight">
      <button class="btn primary mini" data-a="fmt">格式化</button>
      <button class="btn mini" data-a="min">压缩</button>
      <button class="btn mini" data-a="sort">键排序</button>
      <button class="btn mini" data-a="copy">复制</button>
    </div>
    <div class="msg" data-k="msg"></div>
    <pre class="out" data-k="out"></pre>`,
  init(el) {
    const inp = $('[data-k="in"]', el), out = $('[data-k="out"]', el), msg = $('[data-k="msg"]', el);
    function msgSet(t, cls) { msg.textContent = t || ''; msg.className = 'msg' + (cls ? ' ' + cls : ''); }
    function sortKeys(v) {
      if (Array.isArray(v)) return v.map(sortKeys);
      if (v && typeof v === 'object') {
        const o = {};
        Object.keys(v).sort().forEach(k => { o[k] = sortKeys(v[k]); });
        return o;
      }
      return v;
    }
    function act(kind) {
      const src = inp.value.trim();
      if (!src) { msgSet('请输入 JSON', 'err'); return; }
      let obj;
      try { obj = JSON.parse(src); }
      catch (e) {
        let pos = '';
        const m = /position (\d+)/.exec(e.message);
        if (m) {
          const idx = +m[1];
          const before = src.slice(0, idx).split('\n');
          pos = '（第 ' + before.length + ' 行，第 ' + (before[before.length - 1].length + 1) + ' 列附近）';
        }
        msgSet('✗ ' + e.message.replace(/^JSON\.parse:\s*/, '') + pos, 'err');
        out.textContent = '';
        return;
      }
      if (kind === 'min') out.textContent = JSON.stringify(obj);
      else if (kind === 'sort') out.textContent = JSON.stringify(sortKeys(obj), null, 2);
      else out.textContent = JSON.stringify(obj, null, 2);
      const bytes = new Blob([out.textContent]).size;
      msgSet('✓ 合法 JSON · ' + bytes + ' 字节 · ' + out.textContent.split('\n').length + ' 行', 'ok');
    }
    el.querySelectorAll('[data-a]').forEach(b => {
      b.onclick = () => {
        const a = b.dataset.a;
        if (a === 'copy') copyText(out.textContent);
        else act(a);
      };
    });
    inp.addEventListener('input', () => msgSet(''));
  }
},

/* -------------------- 5. 正则测试 -------------------- */
{
  id: 'regex', cat: '文本', name: '正则测试',
  desc: '实时高亮匹配、列出捕获组，不用开浏览器控制台',
  kw: 'regex 正则 匹配 测试 表达式',
  html: `
    <div class="row tight">
      <input data-k="pat" type="text" class="grow" placeholder="\\d{3}-\\d{4}" style="font-family:var(--mono)">
      <input data-k="flg" type="text" value="g" style="width:64px;font-family:var(--mono)" title="标志：g i m s u">
    </div>
    <textarea data-k="txt" rows="5" placeholder="测试文本…"></textarea>
    <div class="msg" data-k="msg"></div>
    <div class="out" data-k="hi" style="font-family:inherit"></div>
    <div class="lines" data-k="list"></div>`,
  init(el) {
    const pat = $('[data-k="pat"]', el), flg = $('[data-k="flg"]', el),
      txt = $('[data-k="txt"]', el), msg = $('[data-k="msg"]', el),
      hi = $('[data-k="hi"]', el), list = $('[data-k="list"]', el);
    function run() {
      const p = pat.value, f = flg.value.replace(/[^gimsuy]/g, '');
      msg.className = 'msg'; msg.textContent = '';
      hi.innerHTML = ''; list.innerHTML = '';
      if (!p) { msg.textContent = '输入正则表达式'; return; }
      if (!txt.value) return;
      let re, all;
      try { re = new RegExp(p, f.includes('g') ? f : f + 'g'); }
      catch (e) { msg.className = 'msg err'; msg.textContent = '✗ ' + e.message; return; }
      all = Array.from(txt.value.matchAll(new RegExp(re.source, re.flags)));
      if (!all.length) { msg.textContent = '没有匹配'; return; }
      msg.className = 'msg ok';
      msg.textContent = '✓ ' + all.length + ' 处匹配';
      // 高亮
      let cursor = 0, htmlStr = '';
      all.forEach(m => {
        if (m.index > cursor) htmlStr += esc(txt.value.slice(cursor, m.index));
        htmlStr += '<mark>' + esc(m[0]) + '</mark>';
        cursor = m.index + m[0].length;
        if (m[0].length === 0) cursor = m.index + 1;
      });
      htmlStr += esc(txt.value.slice(cursor));
      hi.innerHTML = htmlStr;
      // 捕获组列表
      const show = all.slice(0, 40);
      list.innerHTML = show.map((m, i) => {
        const groups = m.slice(1).map((g, j) =>
          `<span class="hint">$${j + 1}=<code>${g === undefined ? 'undefined' : esc(g)}</code></span>`).join(' ');
        return `<div class="line"><span class="k">#${i + 1} @${m.index}</span>` +
          `<span class="v" title="${esc(m[0])}">${esc(m[0]) || '(空匹配)'}</span>${groups ? '<span>' + groups + '</span>' : ''}</div>`;
      }).join('') + (all.length > 40 ? '<div class="hint">… 仅显示前 40 条</div>' : '');
    }
    [pat, flg, txt].forEach(x => x.addEventListener('input', run));
    run();
  }
},

/* -------------------- 6. Base64 -------------------- */
{
  id: 'base64', cat: '编解码', name: 'Base64',
  desc: '中文不乱码，支持 URL 安全变体（- _ 无 =）',
  kw: 'base64 编码 解码 加密 b64',
  html: `
    <textarea data-k="a" rows="3" placeholder="原文"></textarea>
    <div class="row tight">
      <button class="btn primary mini" data-a="enc">↓ 编码</button>
      <button class="btn mini" data-a="dec">↑ 解码</button>
      <button class="btn mini" data-a="swap">交换</button>
      <label><input type="checkbox" data-k="urlsafe">URL 安全</label>
    </div>
    <textarea data-k="b" rows="3" placeholder="Base64"></textarea>
    <div class="msg" data-k="msg"></div>`,
  init(el) {
    const a = $('[data-k="a"]', el), b = $('[data-k="b"]', el),
      msg = $('[data-k="msg"]', el), safe = $('[data-k="urlsafe"]', el);
    function enc() {
      const bytes = new TextEncoder().encode(a.value);
      let bin = '';
      bytes.forEach(x => { bin += String.fromCharCode(x); });
      let s = btoa(bin);
      if (safe.checked) s = s.replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '');
      b.value = s;
      msg.className = 'msg ok'; msg.textContent = '✓ 编码完成 · ' + bytes.length + ' 字节';
    }
    function dec() {
      let s = b.value.trim();
      if (safe.checked) s = s.replace(/-/g, '+').replace(/_/g, '/');
      while (s.length % 4) s += '=';
      try {
        const bin = atob(s);
        const bytes = new Uint8Array(bin.length);
        for (let i = 0; i < bin.length; i++) bytes[i] = bin.charCodeAt(i);
        a.value = new TextDecoder('utf-8', { fatal: false }).decode(bytes);
        msg.className = 'msg ok'; msg.textContent = '✓ 解码完成';
      } catch (e) {
        msg.className = 'msg err'; msg.textContent = '✗ 不是合法的 Base64';
      }
    }
    $('[data-a="enc"]', el).onclick = enc;
    $('[data-a="dec"]', el).onclick = dec;
    $('[data-a="swap"]', el).onclick = () => {
      const t = a.value; a.value = b.value; b.value = t;
      msg.className = 'msg'; msg.textContent = '';
    };
    [a, b].forEach(x => x.addEventListener('input', () => { msg.className = 'msg'; msg.textContent = ''; }));
  }
},

/* -------------------- 7. URL 编解码 -------------------- */
{
  id: 'url', cat: '编解码', name: 'URL 编解码',
  desc: '处理参数里的中文、空格与特殊字符',
  kw: 'url 编码 解码 encode decode 转义 uri',
  html: `
    <textarea data-k="a" rows="3" placeholder="原文，例：搜索 关键词&type=all"></textarea>
    <div class="row tight">
      <button class="btn primary mini" data-a="enc">↓ 编码</button>
      <button class="btn mini" data-a="dec">↑ 解码</button>
      <label><input type="checkbox" data-k="whole">整段 URL 模式</label>
    </div>
    <textarea data-k="b" rows="3" placeholder="编码结果"></textarea>
    <div class="msg" data-k="msg"></div>
    <div class="hint">参数值用默认模式（encodeURIComponent）；整段网址勾选后保留 :// ? &amp; 等结构字符</div>`,
  init(el) {
    const a = $('[data-k="a"]', el), b = $('[data-k="b"]', el),
      msg = $('[data-k="msg"]', el), whole = $('[data-k="whole"]', el);
    const ok = t => { msg.className = 'msg ok'; msg.textContent = t; };
    const bad = t => { msg.className = 'msg err'; msg.textContent = t; };
    $('[data-a="enc"]', el).onclick = () => {
      if (!a.value) { bad('请输入内容'); return; }
      try {
        b.value = whole.checked ? encodeURI(a.value) : encodeURIComponent(a.value);
        ok('✓ 编码完成');
      } catch (e) { bad('✗ ' + e.message); }
    };
    $('[data-a="dec"]', el).onclick = () => {
      if (!b.value) { bad('请输入内容'); return; }
      try {
        a.value = whole.checked ? decodeURI(b.value) : decodeURIComponent(b.value);
        ok('✓ 解码完成');
      } catch (e) { bad('✗ 不是合法的编码串'); }
    };
    [a, b].forEach(x => x.addEventListener('input', () => { msg.className = 'msg'; msg.textContent = ''; }));
  }
},

/* -------------------- 8. 时间戳转换 -------------------- */
{
  id: 'ts', cat: '时间', name: '时间戳转换',
  desc: '秒 / 毫秒自动识别，同时给出本地、UTC、星期和相对时间',
  kw: '时间戳 unix timestamp 转换 日期 现在',
  html: `
    <div class="row">
      <div class="grow">
        <div class="out big" data-k="now" style="border:0;background:transparent;padding:0">—</div>
        <div class="hint" data-k="nownote"></div>
      </div>
      <button class="btn mini" data-a="copynow">复制</button>
    </div>
    <div class="sep"></div>
    <input data-k="ts" type="text" placeholder="粘贴时间戳，或日期 2026-12-05 21:30">
    <div data-k="res"></div>
    <div class="sep"></div>
    <div class="row tight">
      <input data-k="dt" type="datetime-local" class="grow">
      <button class="btn mini" data-a="fromdt">转时间戳</button>
    </div>
    <div data-k="dtres"></div>`,
  init(el) {
    const nowEl = $('[data-k="now"]', el), note = $('[data-k="nownote"]', el),
      tsIn = $('[data-k="ts"]', el), res = $('[data-k="res"]', el),
      dt = $('[data-k="dt"]', el), dtres = $('[data-k="dtres"]', el);
    const WD = ['日', '一', '二', '三', '四', '五', '六'];
    let lastSec = 0;
    function tick() {
      const d = new Date();
      if (d.getSeconds() === lastSec) return;
      lastSec = d.getSeconds();
      const sec = Math.floor(d.getTime() / 1000);
      nowEl.textContent = sec;
      note.textContent = '现在 · ' + fmt(d) + ' · 毫秒 ' + d.getTime();
    }
    function fmt(d) {
      return d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate()) +
        ' ' + pad2(d.getHours()) + ':' + pad2(d.getMinutes()) + ':' + pad2(d.getSeconds());
    }
    function rel(d) {
      let s = (Date.now() - d.getTime()) / 1000;
      const past = s >= 0; s = Math.abs(s);
      let v;
      if (s < 60) v = Math.round(s) + ' 秒';
      else if (s < 3600) v = Math.round(s / 60) + ' 分钟';
      else if (s < 86400) v = Math.round(s / 3600) + ' 小时';
      else if (s < 2592000) v = Math.round(s / 86400) + ' 天';
      else if (s < 31536000) v = (s / 2592000).toFixed(1) + ' 个月';
      else v = (s / 31536000).toFixed(1) + ' 年';
      return v + (past ? '前' : '后');
    }
    function kv(k, v) { return `<div class="kv"><span>${k}</span><span>${esc(v)}</span></div>`; }
    function parse(v) {
      v = v.trim();
      if (!v) return null;
      if (/^\d{8,13}$/.test(v)) {
        const n = +v;
        const d = new Date(v.length >= 12 ? n : n * 1000);
        return isNaN(d) ? null : d;
      }
      const d = new Date(v.replace(/-/g, '/'));
      return isNaN(d) ? null : d;
    }
    function run() {
      res.innerHTML = '';
      const d = parse(tsIn.value);
      if (!tsIn.value.trim()) return;
      if (!d) { res.innerHTML = '<div class="msg err">无法识别的输入</div>'; return; }
      const sec = Math.floor(d.getTime() / 1000);
      res.innerHTML =
        kv('秒', sec) +
        kv('毫秒', d.getTime()) +
        kv('本地', fmt(d) + ' 周' + WD[d.getDay()]) +
        kv('UTC', d.toISOString().replace('T', ' ').slice(0, 19)) +
        kv('ISO 8601', d.toISOString()) +
        kv('相对现在', rel(d));
    }
    $('[data-a="copynow"]', el).onclick = () => copyText(String(Math.floor(Date.now() / 1000)));
    $('[data-a="fromdt"]', el).onclick = () => {
      if (!dt.value) { dtres.innerHTML = '<div class="msg err">先选一个日期时间</div>'; return; }
      const d = new Date(dt.value);
      if (isNaN(d)) { dtres.innerHTML = '<div class="msg err">日期无效</div>'; return; }
      const sec = Math.floor(d.getTime() / 1000);
      dtres.innerHTML = kv('秒', sec) + kv('毫秒', d.getTime()) + kv('相对现在', rel(d));
    };
    tsIn.addEventListener('input', run);
    tick(); setInterval(tick, 500);
  }
},

/* -------------------- 9. 日期差 -------------------- */
{
  id: 'datediff', cat: '时间', name: '日期差计算',
  desc: '相差天数、完整月数、工作日数，倒计时用得上',
  kw: '日期差 天数 倒计时 工作日 相差',
  html: `
    <div class="row tight">
      <input data-k="a" type="date" class="grow">
      <input data-k="b" type="date" class="grow">
    </div>
    <div class="stats" data-k="s"></div>
    <div class="msg" data-k="msg"></div>
    <div class="hint">留空其中一格则按“今天”计算</div>`,
  init(el) {
    const a = $('[data-k="a"]', el), b = $('[data-k="b"]', el),
      s = $('[data-k="s"]', el), msg = $('[data-k="msg"]', el);
    const today = new Date();
    const iso = d => d.getFullYear() + '-' + pad2(d.getMonth() + 1) + '-' + pad2(d.getDate());
    a.value = iso(today);
    const later = new Date(today.getTime() + 30 * 86400000);
    b.value = iso(later);
    function sum(v, label) { return `<div class="stat"><b>${v}</b><span>${label}</span></div>`; }
    function fullMonths(x, y) {
      let m = (y.getFullYear() - x.getFullYear()) * 12 + (y.getMonth() - x.getMonth());
      if (y.getDate() < x.getDate()) m--;
      return Math.max(0, m);
    }
    function workdays(x, y) {
      const d0 = new Date(x.getFullYear(), x.getMonth(), x.getDate());
      const d1 = new Date(y.getFullYear(), y.getMonth(), y.getDate());
      const days = Math.round((d1 - d0) / 86400000);
      if (days > 20000) return Math.round(days / 7 * 5);
      let n = 0;
      const cur = new Date(d0);
      cur.setDate(cur.getDate() + 1);
      while (cur <= d1) {
        const w = cur.getDay();
        if (w !== 0 && w !== 6) n++;
        cur.setDate(cur.getDate() + 1);
      }
      return n;
    }
    function run() {
      if (!a.value && !b.value) { s.innerHTML = ''; msg.textContent = ''; return; }
      const da = a.value ? new Date(a.value + 'T00:00:00') : new Date();
      const db = b.value ? new Date(b.value + 'T00:00:00') : new Date();
      const from = da <= db ? da : db, to = da <= db ? db : da;
      const days = Math.round((to - from) / 86400000);
      const wk = Math.floor(days / 7), rd = days % 7;
      const wdays = workdays(from, to);
      s.innerHTML =
        sum(days, '相差天数') +
        sum(wk + '周' + (rd ? '+' + rd + '天' : ''), '周') +
        sum(wdays, '工作日') +
        sum(fullMonths(from, to), '完整月') +
        sum(days + 1, '含首尾') +
        sum(Math.round(days / 365.25 * 100) / 100, '年');
      msg.className = 'msg';
      msg.textContent = days === 0 ? '同一天' : (da < db ? '往后 ' + days + ' 天' : '往前 ' + days + ' 天');
    }
    [a, b].forEach(x => x.addEventListener('change', run));
    run();
  }
},

/* -------------------- 10. 单位换算 -------------------- */
{
  id: 'unit', cat: '换算', name: '单位换算',
  desc: '长度、重量、面积、体积、数据、速度、温度',
  kw: '单位 换算 长度 重量 面积 体积 数据 速度 温度 斤 亩',
  html: `
    <select data-k="cat"></select>
    <div class="row tight">
      <input data-k="v" type="number" value="1" class="grow">
      <button class="btn mini" data-a="swap">⇄</button>
      <input data-k="r" type="text" readonly class="grow">
    </div>
    <div class="row tight">
      <select data-k="from" class="grow"></select>
      <select data-k="to" class="grow"></select>
    </div>
    <div class="hint" data-k="hint"></div>`,
  init(el) {
    const UNITS = {
      '长度': { base: '米', map: { '毫米 mm': 0.001, '厘米 cm': 0.01, '米 m': 1, '千米 km': 1000, '英寸 in': 0.0254, '英尺 ft': 0.3048, '码 yd': 0.9144, '英里 mi': 1609.344, '市寸': 1 / 30, '市尺': 1 / 3, '里': 500 } },
      '重量': { base: '千克', map: { '毫克 mg': 1e-6, '克 g': 0.001, '千克 kg': 1, '吨 t': 1000, '市两': 0.05, '市斤': 0.5, '磅 lb': 0.45359237, '盎司 oz': 0.028349523125 } },
      '面积': { base: '平方米', map: { '平方厘米 cm²': 0.0001, '平方米 m²': 1, '平方千米 km²': 1e6, '公顷 ha': 10000, '亩': 666.6666666667, '平方英尺 ft²': 0.09290304 } },
      '体积': { base: '升', map: { '毫升 mL': 0.001, '升 L': 1, '立方米 m³': 1000, '加仑 gal': 3.785411784, '立方英尺 ft³': 28.316846592 } },
      '数据': { base: '字节', map: { '字节 B': 1, '千字节 KB': 1024, '兆字节 MB': 1048576, '吉字节 GB': 1073741824, '太字节 TB': 1099511627776 } },
      '速度': { base: '千米/小时', map: { '米/秒 m/s': 3.6, '千米/小时 km/h': 1, '英里/小时 mph': 1.609344, '节 kn': 1.852 } },
      '时间': { base: '秒', map: { '毫秒 ms': 0.001, '秒 s': 1, '分钟 min': 60, '小时 h': 3600, '天 d': 86400, '周 w': 604800 } }
    };
    const TEMP = ['摄氏度 °C', '华氏度 °F', '开尔文 K'];
    const catSel = $('[data-k="cat"]', el), vIn = $('[data-k="v"]', el), rOut = $('[data-k="r"]', el),
      fromSel = $('[data-k="from"]', el), toSel = $('[data-k="to"]', el), hint = $('[data-k="hint"]', el);
    const names = Object.keys(UNITS);
    function fmtNum(n) {
      if (!isFinite(n)) return '—';
      if (n === 0) return '0';
      const a = Math.abs(n);
      if (a < 1e-6 || a >= 1e13) return n.toExponential(6);
      return String(parseFloat(n.toPrecision(12)));
    }
    function tToC(v, i) { return i === 0 ? v : i === 1 ? (v - 32) * 5 / 9 : v - 273.15; }
    function cToT(c, i) { return i === 0 ? c : i === 1 ? c * 9 / 5 + 32 : c + 273.15; }
    names.concat(['温度']).forEach(k => catSel.insertAdjacentHTML('beforeend', '<option>' + k + '</option>'));
    function fill() {
      const c = catSel.value;
      const list = c === '温度' ? TEMP : Object.keys(UNITS[c].map);
      fromSel.innerHTML = list.map(n => '<option>' + n + '</option>').join('');
      toSel.innerHTML = list.map(n => '<option>' + n + '</option>').join('');
      toSel.selectedIndex = list.length > 1 ? 1 : 0;
      hint.textContent = c === '温度' ? '温度换算按精确公式，不做近似' : '基准单位：' + UNITS[c].base;
      run();
    }
    function run() {
      const x = parseFloat(vIn.value);
      if (isNaN(x)) { rOut.value = '—'; return; }
      const c = catSel.value;
      let y;
      if (c === '温度') {
        y = cToT(tToC(x, fromSel.selectedIndex), toSel.selectedIndex);
      } else {
        const map = UNITS[c].map;
        y = x * map[fromSel.value] / map[toSel.value];
      }
      rOut.value = fmtNum(y);
    }
    catSel.onchange = fill;
    vIn.addEventListener('input', run);
    fromSel.onchange = run;
    toSel.onchange = run;
    $('[data-a="swap"]', el).onclick = () => {
      const a = fromSel.selectedIndex, b = toSel.selectedIndex;
      fromSel.selectedIndex = b; toSel.selectedIndex = a;
      run();
    };
    fill();
  }
},

/* -------------------- 11. 颜色 -------------------- */
{
  id: 'color', cat: '设计', name: '颜色',
  desc: 'HEX / RGB / HSL 互转、明度梯度、WCAG 对比度检测',
  kw: '颜色 色值 hex rgb hsl 调色板 对比度 wcag 取色',
  html: `
    <div class="row tight">
      <input data-k="pick" type="color" value="#3f6b52">
      <input data-k="hex" type="text" value="#3f6b52" class="grow" style="font-family:var(--mono)">
      <button class="btn mini" data-a="copyhex">复制</button>
    </div>
    <div class="swatch" data-k="sw" style="background:#3f6b52"></div>
    <div data-k="vals"></div>
    <div class="hint">明度梯度 · 点击任一格复制色值</div>
    <div class="palette" data-k="pal"></div>
    <div class="sep"></div>
    <div class="hint">对比度检测</div>
    <div class="row tight">
      <input data-k="fg" type="color" value="#23211d">
      <input data-k="bgc" type="color" value="#ffffff">
      <span class="grow hint" data-k="cc"></span>
    </div>
    <div class="contrast-demo" data-k="demo">文字示例 The quick brown fox</div>`,
  init(el) {
    const pick = $('[data-k="pick"]', el), hexIn = $('[data-k="hex"]', el),
      sw = $('[data-k="sw"]', el), vals = $('[data-k="vals"]', el),
      pal = $('[data-k="pal"]', el), fg = $('[data-k="fg"]', el),
      bgc = $('[data-k="bgc"]', el), cc = $('[data-k="cc"]', el), demo = $('[data-k="demo"]', el);

    const hexToRgb = h => {
      h = String(h).replace('#', '').trim();
      if (h.length === 3) h = h.split('').map(c => c + c).join('');
      if (!/^[0-9a-f]{6}$/i.test(h)) return null;
      return { r: parseInt(h.slice(0, 2), 16), g: parseInt(h.slice(2, 4), 16), b: parseInt(h.slice(4, 6), 16) };
    };
    const rgbToHex = (r, g, b) => '#' + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
    const rgbToHsl = (r, g, b) => {
      r /= 255; g /= 255; b /= 255;
      const max = Math.max(r, g, b), min = Math.min(r, g, b);
      const l = (max + min) / 2;
      let h = 0, s = 0;
      if (max !== min) {
        const d = max - min;
        s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
        if (max === r) h = (g - b) / d + (g < b ? 6 : 0);
        else if (max === g) h = (b - r) / d + 2;
        else h = (r - g) / d + 4;
        h /= 6;
      }
      return { h: Math.round(h * 360), s: Math.round(s * 100), l: Math.round(l * 100) };
    };
    const hslToRgb = (h, s, l) => {
      h = ((h % 360) + 360) % 360 / 360; s /= 100; l /= 100;
      if (s === 0) { const v = Math.round(l * 255); return { r: v, g: v, b: v }; }
      const q = l < 0.5 ? l * (1 + s) : l + s - l * s;
      const p = 2 * l - q;
      const f = t => {
        if (t < 0) t += 1; if (t > 1) t -= 1;
        if (t < 1 / 6) return p + (q - p) * 6 * t;
        if (t < 1 / 2) return q;
        if (t < 2 / 3) return p + (q - p) * (2 / 3 - t) * 6;
        return p;
      };
      return { r: Math.round(f(h + 1 / 3) * 255), g: Math.round(f(h) * 255), b: Math.round(f(h - 1 / 3) * 255) };
    };
    const lum = rgb => {
      const f = c => { c /= 255; return c <= 0.04045 ? c / 12.92 : Math.pow((c + 0.055) / 1.055, 2.4); };
      return 0.2126 * f(rgb.r) + 0.7152 * f(rgb.g) + 0.0722 * f(rgb.b);
    };
    const ratio = (a, b) => {
      const L1 = lum(a), L2 = lum(b);
      return (Math.max(L1, L2) + 0.05) / (Math.min(L1, L2) + 0.05);
    };

    function show(hex) {
      const rgb = hexToRgb(hex);
      if (!rgb) return;
      const hsl = rgbToHsl(rgb.r, rgb.g, rgb.b);
      sw.style.background = hex;
      vals.innerHTML =
        '<div class="kv"><span>HEX</span><span>' + hex.toLowerCase() + '</span></div>' +
        '<div class="kv"><span>RGB</span><span>rgb(' + rgb.r + ', ' + rgb.g + ', ' + rgb.b + ')</span></div>' +
        '<div class="kv"><span>HSL</span><span>' + hsl.h + '°, ' + hsl.s + '%, ' + hsl.l + '%</span></div>';
      pal.innerHTML = [12, 22, 34, 46, 58, 70, 80, 89, 96].map(L => {
        const c = hslToRgb(hsl.h, hsl.s, L);
        const h = rgbToHex(c.r, c.g, c.b);
        return '<div data-h="' + h + '" style="background:' + h + '" data-hex="' + h + '"></div>';
      }).join('');
    }
    pick.addEventListener('input', () => { hexIn.value = pick.value; show(pick.value); });
    hexIn.addEventListener('input', () => {
      const v = hexIn.value.trim();
      const rgb = hexToRgb(v);
      if (rgb) { pick.value = rgbToHex(rgb.r, rgb.g, rgb.b); show(hexIn.value); }
    });
    pal.addEventListener('click', e => {
      const d = e.target.closest('[data-h]');
      if (d) copyText(d.dataset.h);
    });
    $('[data-a="copyhex"]', el).onclick = () => copyText(pick.value);

    function checkContrast() {
      const a = hexToRgb(fg.value), b = hexToRgb(bgc.value);
      if (!a || !b) return;
      const r = ratio(a, b);
      const txt = r >= 7 ? 'AAA 优秀' : r >= 4.5 ? 'AA 合格' : r >= 3 ? '仅大字可用' : '不合格';
      const cls = r >= 4.5 ? '' : ' bad';
      cc.innerHTML = '对比度 ' + r.toFixed(2) + ' : 1　<span class="badge' + cls + '">' + txt + '</span>';
      demo.style.background = bgc.value;
      demo.style.color = fg.value;
    }
    fg.addEventListener('input', checkContrast);
    bgc.addEventListener('input', checkContrast);
    show('#3f6b52');
    checkContrast();
  }
},

/* -------------------- 12. 密码生成 -------------------- */
{
  id: 'pw', cat: '生成', name: '密码生成',
  desc: '本地熵源生成，可排除易混字符，不联网',
  kw: '密码 生成 随机 password 强度 安全',
  html: `
    <div class="row tight">
      <input data-k="len" type="range" min="6" max="64" value="20" class="grow">
      <span class="badge" data-k="lenv">20</span>
    </div>
    <div class="row tight">
      <label><input type="checkbox" data-o="up" checked>大写</label>
      <label><input type="checkbox" data-o="low" checked>小写</label>
      <label><input type="checkbox" data-o="num" checked>数字</label>
      <label><input type="checkbox" data-o="sym" checked>符号</label>
      <label><input type="checkbox" data-o="clean">排除易混</label>
    </div>
    <div class="out pw-out" data-k="out"></div>
    <div class="row tight">
      <button class="btn primary mini" data-a="gen">生成</button>
      <button class="btn mini" data-a="copy">复制</button>
      <span class="hint grow" data-k="str"></span>
    </div>`,
  init(el) {
    const len = $('[data-k="len"]', el), lenv = $('[data-k="lenv"]', el),
      out = $('[data-k="out"]', el), str = $('[data-k="str"]', el);
    const o = k => $('[data-o="' + k + '"]', el);
    const U = 'ABCDEFGHIJKLMNOPQRSTUVWXYZ', L = 'abcdefghijklmnopqrstuvwxyz',
      N = '0123456789', S = '!@#$%^&*()-_=+[]{};:,.?/~';
    const CONFUSE = /[0O1lI|`'"{}[\]()\/\\]/g;
    function rnd(n) {
      const a = new Uint32Array(1);
      crypto.getRandomValues(a);
      return Math.floor(a[0] / 4294967296 * n);
    }
    function gen() {
      const L0 = +len.value;
      lenv.textContent = L0;
      let pools = [];
      if (o('up').checked) pools.push(U);
      if (o('low').checked) pools.push(L);
      if (o('num').checked) pools.push(N);
      if (o('sym').checked) pools.push(S);
      if (!pools.length) { out.textContent = '至少选一类字符'; str.textContent = ''; return; }
      if (o('clean').checked) pools = pools.map(p => p.replace(CONFUSE, '')).filter(Boolean);
      const chars = pools.join('');
      const res = [];
      pools.forEach(p => res.push(p[rnd(p.length)]));
      while (res.length < L0) res.push(chars[rnd(chars.length)]);
      for (let i = res.length - 1; i > 0; i--) {
        const j = rnd(i + 1);
        const t = res[i]; res[i] = res[j]; res[j] = t;
      }
      const pw = res.slice(0, L0).join('');
      out.textContent = pw;
      const bits = Math.round(L0 * Math.log2(chars.length));
      const lv = bits < 48 ? '弱' : bits < 72 ? '中' : bits < 112 ? '强' : '很强';
      str.textContent = '约 ' + bits + ' 位熵 · ' + lv + ' · ' + chars.length + ' 字符集';
    }
    len.addEventListener('input', gen);
    el.addEventListener('change', gen);
    $('[data-a="gen"]', el).onclick = gen;
    $('[data-a="copy"]', el).onclick = () => copyText(out.textContent);
    gen();
  }
},

/* -------------------- 13. UUID -------------------- */
{
  id: 'uuid', cat: '生成', name: 'UUID',
  desc: '批量生成 v4 唯一标识，复制即用',
  kw: 'uuid guid 唯一 标识 生成 guid',
  html: `
    <div class="row tight">
      <select data-k="n" class="grow">
        <option value="1">生成 1 个</option>
        <option value="5" selected>生成 5 个</option>
        <option value="10">生成 10 个</option>
        <option value="50">生成 50 个</option>
      </select>
      <button class="btn primary mini" data-a="gen">生成</button>
      <button class="btn mini" data-a="copy">复制全部</button>
    </div>
    <pre class="out" data-k="out"></pre>
    <div class="hint" data-k="hint"></div>`,
  init(el) {
    const nSel = $('[data-k="n"]', el), out = $('[data-k="out"]', el), hint = $('[data-k="hint"]', el);
    function uuid() {
      if (window.crypto && crypto.randomUUID) return crypto.randomUUID();
      const b = new Uint8Array(16);
      crypto.getRandomValues(b);
      b[6] = (b[6] & 0x0f) | 0x40;
      b[8] = (b[8] & 0x3f) | 0x80;
      const h = Array.from(b).map(x => x.toString(16).padStart(2, '0'));
      return h.slice(0, 4).join('') + '-' + h.slice(4, 6).join('') + '-' +
        h.slice(6, 8).join('') + '-' + h.slice(8, 10).join('') + '-' + h.slice(10).join('');
    }
    function gen() {
      const n = +nSel.value;
      const arr = Array.from({ length: n }, uuid);
      out.textContent = arr.join('\n');
      hint.textContent = 'v4 随机版本 · 共 ' + n + ' 个';
    }
    $('[data-a="gen"]', el).onclick = gen;
    $('[data-a="copy"]', el).onclick = () => copyText(out.textContent);
    gen();
  }
},

/* -------------------- 14. 百分比与折扣 -------------------- */
{
  id: 'pct', cat: '计算', name: '百分比与折扣',
  desc: '算比例、算涨幅、算打几折，购物和报表都够用',
  kw: '百分比 折扣 打折 涨价 降幅 计算 比例',
  html: `
    <div class="hint">求百分比</div>
    <div class="row tight">
      <input data-k="a" type="number" placeholder="数值" class="grow">
      <span class="hint">的</span>
      <input data-k="b" type="number" placeholder="%" style="width:72px">
      <span class="hint">=</span>
      <output class="out" data-k="r1" style="width:104px;padding:6px 8px;text-align:center"></output>
    </div>
    <div class="hint">占整体比例</div>
    <div class="row tight">
      <input data-k="p" type="number" placeholder="部分" class="grow">
      <span class="hint">/</span>
      <input data-k="t" type="number" placeholder="整体" class="grow">
      <span class="hint">=</span>
      <output class="out" data-k="r2" style="width:104px;padding:6px 8px;text-align:center"></output>
    </div>
    <div class="hint">打折</div>
    <div class="row tight">
      <input data-k="price" type="number" placeholder="原价" class="grow">
      <span class="hint">打</span>
      <input data-k="disc" type="number" placeholder="8.5" style="width:66px" step="0.1">
      <span class="hint">折</span>
      <output class="out" data-k="r3" style="width:104px;padding:6px 8px;text-align:center"></output>
    </div>
    <div class="msg" data-k="msg"></div>`,
  init(el) {
    const g = k => $('[data-k="' + k + '"]', el);
    const nums = ['a', 'b', 'p', 't', 'price', 'disc'].map(g);
    const num = (v, d) => {
      const n = parseFloat(v);
      return isFinite(n) ? n : d;
    };
    function run() {
      const a = num(g('a').value, NaN), b = num(g('b').value, NaN);
      g('r1').textContent = isFinite(a) && isFinite(b) ? String(parseFloat((a * b / 100).toPrecision(10))) : '—';

      const p = num(g('p').value, NaN), t = num(g('t').value, NaN);
      g('r2').textContent = isFinite(p) && isFinite(t) && t !== 0
        ? parseFloat((p / t * 100).toPrecision(6)) + '%' : '—';

      const pr = num(g('price').value, NaN), dc = num(g('disc').value, NaN);
      const msg = g('msg');
      if (isFinite(pr) && isFinite(dc)) {
        const pay = pr * dc / 10;
        g('r3').textContent = parseFloat(pay.toPrecision(10)).toString();
        msg.className = 'msg ok';
        msg.textContent = '实付 ' + parseFloat(pay.toPrecision(10)) + '，省 ' +
          parseFloat((pr - pay).toPrecision(10)) + '（相当于 ' + (dc * 10).toFixed(0) + '%）';
      } else {
        g('r3').textContent = '—';
        msg.className = 'msg'; msg.textContent = '';
      }
    }
    nums.forEach(x => x.addEventListener('input', run));
    run();
  }
},

/* -------------------- 15. 图片压缩 -------------------- */
{
  id: 'img', cat: '图片', name: '图片压缩',
  desc: '本地缩放 + 重编码，图片不会离开这台电脑',
  kw: '图片 压缩 缩小 尺寸 体积 jpg webp png',
  html: `
    <input data-k="file" type="file" accept="image/*">
    <div class="row tight">
      <label>最长边 <input data-k="max" type="number" value="1600" min="100" step="100" style="width:76px"></label>
      <select data-k="fmt" class="grow">
        <option value="auto">自动格式</option>
        <option value="image/jpeg">JPEG</option>
        <option value="image/webp">WebP</option>
        <option value="image/png">PNG</option>
      </select>
    </div>
    <div class="row tight">
      <label style="width:100%">质量 <input data-k="q" type="range" min="0.1" max="0.95" step="0.05" value="0.82" class="grow"></label>
      <span class="badge" data-k="qv">0.82</span>
    </div>
    <button class="btn primary mini" data-a="run" disabled>压缩</button>
    <div class="msg" data-k="msg"></div>
    <div data-k="info"></div>
    <img data-k="prev" alt="" style="max-width:100%;border-radius:9px;display:none">
    <button class="btn mini" data-a="dl" disabled>下载结果</button>`,
  init(el) {
    const fileIn = $('[data-k="file"]', el), maxIn = $('[data-k="max"]', el),
      fmtSel = $('[data-k="fmt"]', el), qIn = $('[data-k="q"]', el), qv = $('[data-k="qv"]', el),
      msg = $('[data-k="msg"]', el), info = $('[data-k="info"]', el),
      prev = $('[data-k="prev"]', el);
    const runBtn = $('[data-a="run"]', el), dlBtn = $('[data-a="dl"]', el);
    let curFile = null, curBlob = null, outName = '', outSize = 0;

    const fmtBytes = n => n < 1024 ? n + ' B' : n < 1048576 ? (n / 1024).toFixed(1) + ' KB' : (n / 1048576).toFixed(2) + ' MB';
    const kv = (k, v) => '<div class="kv"><span>' + k + '</span><span>' + esc(v) + '</span></div>';
    const setMsg = (t, cls) => { msg.className = 'msg' + (cls ? ' ' + cls : ''); msg.textContent = t; };

    fileIn.onchange = () => {
      const f = fileIn.files && fileIn.files[0];
      if (!f) return;
      curFile = f; curBlob = null; outSize = 0;
      runBtn.disabled = false; dlBtn.disabled = true;
      setMsg('');
      if (!/^image\//.test(f.type)) { setMsg('✗ 请选择图片文件', 'err'); runBtn.disabled = true; return; }
      info.innerHTML = kv('原图', f.name) + kv('原大小', fmtBytes(f.size));
      prev.src = URL.createObjectURL(f);
      prev.style.display = 'block';
    };
    qIn.addEventListener('input', () => { qv.textContent = (+qIn.value).toFixed(2); });

    runBtn.onclick = () => {
      if (!curFile) return;
      setMsg('处理中…');
      const img = new Image();
      img.onload = () => {
        const maxDim = Math.max(100, +maxIn.value || 1600);
        const scale = Math.min(1, maxDim / Math.max(img.width, img.height));
        const w = Math.max(1, Math.round(img.width * scale));
        const h = Math.max(1, Math.round(img.height * scale));
        const cv = document.createElement('canvas');
        cv.width = w; cv.height = h;
        const ctx = cv.getContext('2d');
        ctx.imageSmoothingEnabled = true;
        ctx.imageSmoothingQuality = 'high';
        let type = fmtSel.value;
        if (type === 'auto') type = curFile.type === 'image/png' ? 'image/png' : 'image/jpeg';
        if (type === 'image/jpeg') {
          ctx.fillStyle = '#ffffff';
          ctx.fillRect(0, 0, w, h);
        }
        ctx.drawImage(img, 0, 0, w, h);
        cv.toBlob(blob => {
          if (!blob) { setMsg('✗ 压缩失败，试试换一种格式', 'err'); return; }
          curBlob = blob; outSize = blob.size;
          const ext = type === 'image/png' ? 'png' : type === 'image/webp' ? 'webp' : 'jpg';
          const base = curFile.name.replace(/\.[^.]+$/, '');
          outName = base + '-min.' + ext;
          const saved = 1 - blob.size / curFile.size;
          info.innerHTML =
            kv('原图', curFile.name) +
            kv('原大小', fmtBytes(curFile.size) + '（' + img.width + '×' + img.height + '）') +
            kv('压缩后', fmtBytes(blob.size) + '（' + w + '×' + h + '）') +
            kv('变化', (saved > 0 ? '↓ ' + (saved * 100).toFixed(0) + '%' : '↑ 反而更大，建议调低质量或缩小尺寸'));
          prev.src = URL.createObjectURL(blob);
          dlBtn.disabled = false;
          setMsg('✓ 完成，可下载', 'ok');
        }, type, type === 'image/png' ? undefined : +qIn.value);
      };
      img.onerror = () => setMsg('✗ 图片读取失败', 'err');
      img.src = URL.createObjectURL(curFile);
    };
    dlBtn.onclick = () => {
      if (!curBlob) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(curBlob);
      a.download = outName;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(a.href); }, 1000);
      toast('已保存 ' + fmtBytes(outSize));
    };
  }
},

/* ---------- 16. 中英混排 ---------- */
{
  id: 'typeset', cat: '文本', name: '中英混排',
  desc: '中文和英文、数字之间自动补空格，引号规范化，写文案用',
  kw: '排版 中英文 空格 引号 全角 半角 文案 公众号 间隔',
  html: `
    <textarea data-k="in" rows="4" placeholder="粘贴混杂中英文的段落，如：用ChatGPT写一份2026年的计划"></textarea>
    <div class="row tight">
      <label><input type="checkbox" data-o="space" checked>中英文间加空格</label>
      <label><input type="checkbox" data-o="quote" checked>引号规范化</label>
      <label><input type="checkbox" data-o="full">全角转半角</label>
    </div>
    <textarea data-k="out" rows="4" readonly placeholder="排版结果"></textarea>
    <div class="row tight">
      <button class="btn mini" data-a="copy">复制结果</button>
      <button class="btn mini" data-a="back">回填</button>
      <span class="hint grow" data-k="h"></span>
    </div>`,
  init(el) {
    const inp = $('[data-k="in"]', el), out = $('[data-k="out"]', el), h = $('[data-k="h"]', el);
    const o = k => $('[data-o="' + k + '"]', el);
    const HAN = '\u4e00-\u9fa5';
    function run() {
      let t = inp.value;
      if (!t) { out.value = ''; h.textContent = ''; return; }
      if (o('full').checked) {
        t = t.replace(/[\uff01-\uff5e]/g, c => String.fromCharCode(c.charCodeAt(0) - 0xfee0));
      }
      if (o('space').checked) {
        const hz = new RegExp('([' + HAN + '])([A-Za-z0-9])', 'g');
        const zh = new RegExp('([A-Za-z0-9])([' + HAN + '])', 'g');
        t = t.replace(hz, '$1 $2').replace(zh, '$1 $2');
        t = t.replace(/ {2,}/g, ' ');
      }
      if (o('quote').checked) {
        let open = true;
        t = t.replace(/"/g, () => { const r = open ? '“' : '”'; open = !open; return r; });
      }
      out.value = t;
      h.textContent = '共 ' + (t.match(/[\u4e00-\u9fa5]/g) || []).length + ' 汉字 · ' + t.length + ' 字符';
    }
    el.addEventListener('input', run);
    el.addEventListener('change', run);
    $('[data-a="copy"]', el).onclick = () => copyText(out.value);
    $('[data-a="back"]', el).onclick = () => { inp.value = out.value; run(); };
    run();
  }
},

/* ---------- 17. 文本对比 ---------- */
{
  id: 'diff', cat: '文本', name: '文本对比',
  desc: '改稿前后逐行对比，改动的行一眼看出来',
  kw: '对比 diff 差异 比较 改稿 版本 校对',
  html: `
    <textarea data-k="a" rows="3" placeholder="旧版本"></textarea>
    <textarea data-k="b" rows="3" placeholder="新版本"></textarea>
    <div class="row tight">
      <button class="btn primary mini" data-a="run">对比</button>
      <button class="btn mini" data-a="clear">清空</button>
      <span class="hint grow" data-k="stat"></span>
    </div>
    <div class="diff" data-k="out"></div>`,
  init(el) {
    const A = $('[data-k="a"]', el), B = $('[data-k="b"]', el),
      out = $('[data-k="out"]', el), stat = $('[data-k="stat"]', el);
    function run() {
      if (!A.value && !B.value) { out.innerHTML = ''; stat.textContent = ''; return; }
      const a = A.value.split('\n'), b = B.value.split('\n');
      const m = a.length, n = b.length;
      if (m * n > 1000000) {
        out.innerHTML = '<div class="same" style="padding:6px 10px">文本太长，请分段对比</div>';
        return;
      }
      const dp = Array.from({ length: m + 1 }, () => new Uint32Array(n + 1));
      for (let i = m - 1; i >= 0; i--) {
        for (let j = n - 1; j >= 0; j--) {
          dp[i][j] = a[i] === b[j] ? dp[i + 1][j + 1] + 1 : Math.max(dp[i + 1][j], dp[i][j + 1]);
        }
      }
      const rows = [];
      let i = 0, j = 0, nAdd = 0, nDel = 0;
      while (i < m && j < n) {
        if (a[i] === b[j]) { rows.push(['same', a[i]]); i++; j++; }
        else if (dp[i + 1][j] >= dp[i][j + 1]) { rows.push(['del', a[i]]); i++; nDel++; }
        else { rows.push(['add', b[j]]); j++; nAdd++; }
      }
      while (i < m) { rows.push(['del', a[i++]]); nDel++; }
      while (j < n) { rows.push(['add', b[j++]]); nAdd++; }
      out.innerHTML = rows.map(r => {
        const sign = r[0] === 'add' ? '+ ' : r[0] === 'del' ? '- ' : '  ';
        return '<div class="' + r[0] + '">' + esc(sign + (r[1] === '' ? ' ' : r[1])) + '</div>';
      }).join('');
      stat.textContent = '+' + nAdd + ' 行 / -' + nDel + ' 行';
    }
    $('[data-a="run"]', el).onclick = run;
    $('[data-a="clear"]', el).onclick = () => { A.value = ''; B.value = ''; run(); };
    run();
  }
},

/* ---------- 18. 金额大写 ---------- */
{
  id: 'rmb', cat: '计算', name: '金额大写',
  desc: '数字转人民币中文大写，合同、报销、转账填单用',
  kw: '金额 大写 人民币 财务 发票 合同 转账 报销 支票',
  html: `
    <input data-k="v" type="number" step="0.01" placeholder="输入金额，如 1234.56">
    <div class="out money" data-k="out"></div>
    <div class="row tight">
      <button class="btn mini" data-a="copy">复制大写</button>
      <span class="hint grow" data-k="h">支持到 9999 亿，精确到分</span>
    </div>`,
  init(el) {
    const v = $('[data-k="v"]', el), out = $('[data-k="out"]', el), h = $('[data-k="h"]', el);
    const D = '零壹贰叁肆伍陆柒捌玖';
    const U = ['', '拾', '佰', '仟'];
    const BIG = ['', '万', '亿'];
    function four(n) {
      let s = '', zero = false;
      for (let i = 3; i >= 0; i--) {
        const d = Math.floor(n / Math.pow(10, i)) % 10;
        if (d === 0) zero = true;
        else {
          if (zero && s) s += '零';
          s += D[d] + U[i];
          zero = false;
        }
      }
      return s;
    }
    function conv(x) {
      const neg = x < 0;
      x = Math.abs(x);
      if (x >= 1e12) return '超出范围';
      const cents = Math.round(x * 100);
      let intPart = Math.floor(cents / 100);
      const dec = cents % 100;
      let intStr = '';
      if (intPart === 0) intStr = '零';
      else {
        const groups = [];
        while (intPart > 0) { groups.push(intPart % 10000); intPart = Math.floor(intPart / 10000); }
        for (let i = groups.length - 1; i >= 0; i--) {
          const g = groups[i];
          if (g === 0) { if (intStr && !/零$/.test(intStr)) intStr += '零'; continue; }
          if (intStr && g < 1000 && !/零$/.test(intStr)) intStr += '零';
          intStr += four(g) + BIG[i];
        }
        intStr = intStr.replace(/零+$/, '');
      }
      let s = intStr + '元';
      if (dec === 0) s += '整';
      else {
        const jiao = Math.floor(dec / 10), fen = dec % 10;
        if (jiao) s += D[jiao] + '角';
        else if (fen) s += '零';
        if (fen) s += D[fen] + '分';
        else s += '整';
      }
      return (neg ? '负' : '') + s;
    }
    function run() {
      if (v.value === '') { out.textContent = ''; h.textContent = '支持到 9999 亿，精确到分'; return; }
      const x = parseFloat(v.value);
      if (!isFinite(x)) { out.textContent = ''; return; }
      out.textContent = conv(x);
      h.textContent = x === 0 ? '零元' : (x > 0 ? '' : '负数金额，已加“负”字');
    }
    v.addEventListener('input', run);
    $('[data-a="copy"]', el).onclick = () => copyText(out.textContent);
    run();
  }
},

/* ---------- 19. 房贷计算 ---------- */
{
  id: 'loan', cat: '计算', name: '房贷计算',
  desc: '等额本息 / 等额本金，月供、总利息一目了然',
  kw: '房贷 贷款 月供 利息 等额本息 等额本金 还款 按揭',
  html: `
    <div class="row tight">
      <input data-k="p" type="number" value="100" class="grow" placeholder="金额（万元）">
      <input data-k="r" type="number" value="3.1" style="width:78px" placeholder="年利率%">
      <input data-k="n" type="number" value="30" style="width:64px" placeholder="年限">
    </div>
    <select data-k="mode">
      <option value="eq">等额本息 · 每月还款一样</option>
      <option value="pr">等额本金 · 每月递减</option>
    </select>
    <div data-k="res"></div>
    <div class="hint">输入：金额单位万元，利率填年化百分比（如 3.1）。未含浮动利率、提前还款、公积金组合贷</div>`,
  init(el) {
    const p = $('[data-k="p"]', el), r = $('[data-k="r"]', el), n = $('[data-k="n"]', el),
      mode = $('[data-k="mode"]', el), res = $('[data-k="res"]', el);
    const money = x => x.toLocaleString('zh-CN', { minimumFractionDigits: 2, maximumFractionDigits: 2 });
    const kv = (k, v, cls) => '<div class="kv"><span>' + k + '</span><span' + (cls ? ' style="color:var(--accent);font-weight:600"' : '') + '>' + v + '</span></div>';
    function run() {
      const P = parseFloat(p.value) * 10000;
      const yr = parseFloat(r.value) / 100;
      const years = parseFloat(n.value);
      if (!isFinite(P) || !isFinite(yr) || !isFinite(years) || P <= 0 || years <= 0) {
        res.innerHTML = '<div class="msg">填入金额、利率、年限后自动计算</div>';
        return;
      }
      const months = Math.round(years * 12);
      const mr = yr / 12;
      if (mode.value === 'eq') {
        const pay = mr === 0 ? P / months : P * mr * Math.pow(1 + mr, months) / (Math.pow(1 + mr, months) - 1);
        const total = pay * months;
        const interest = total - P;
        res.innerHTML =
          kv('每月月供', '¥ ' + money(pay) + ' 元', true) +
          kv('还款总额', '¥ ' + money(total) + ' 元') +
          kv('支付利息', '¥ ' + money(interest) + ' 元') +
          kv('利息占比', (interest / total * 100).toFixed(1) + '%') +
          kv('还款期数', months + ' 期');
      } else {
        const principal = P / months;
        const first = principal + P * mr;
        const last = principal + principal * mr;
        const interest = mr === 0 ? 0 : P * mr * (months + 1) / 2;
        const total = P + interest;
        res.innerHTML =
          kv('首月月供', '¥ ' + money(first) + ' 元', true) +
          kv('每月递减', '¥ ' + money(principal * mr) + ' 元') +
          kv('末月月供', '¥ ' + money(last) + ' 元') +
          kv('还款总额', '¥ ' + money(total) + ' 元') +
          kv('支付利息', '¥ ' + money(interest) + ' 元') +
          kv('还款期数', months + ' 期');
      }
    }
    el.addEventListener('input', run);
    el.addEventListener('change', run);
    run();
  }
},

/* ---------- 20. 图片取色 ---------- */
{
  id: 'picker', cat: '图片', name: '图片取色',
  desc: '从照片里提取主色调，做海报配色参考用',
  kw: '取色 配色 主色 色板 图片 palette 设计',
  html: `
    <input data-k="file" type="file" accept="image/*">
    <div class="row tight">
      <input data-k="cnt" type="number" value="6" min="3" max="12" style="width:58px" title="提取数量">
      <button class="btn primary mini" data-a="run" disabled>提取主色</button>
      <span class="hint grow" data-k="msg"></span>
    </div>
    <div class="sw-grid" data-k="sw"></div>
    <img data-k="prev" alt="" style="max-width:100%;border-radius:9px;display:none">`,
  init(el) {
    const file = $('[data-k="file"]', el), cnt = $('[data-k="cnt"]', el),
      runBtn = $('[data-a="run"]', el), msg = $('[data-k="msg"]', el),
      sw = $('[data-k="sw"]', el), prev = $('[data-k="prev"]', el);
    let imgEl = null;
    const hex = (r, g, b) => '#' + [r, g, b].map(x => Math.round(x).toString(16).padStart(2, '0')).join('');
    file.onchange = () => {
      const f = file.files && file.files[0];
      if (!f) return;
      const fr = new FileReader();
      fr.onload = () => {
        const im = new Image();
        im.onload = () => {
          imgEl = im;
          prev.src = fr.result;
          prev.style.display = 'block';
          runBtn.disabled = false;
          msg.textContent = im.width + ' × ' + im.height;
        };
        im.onerror = () => { msg.textContent = '图片读取失败'; };
        im.src = fr.result;
      };
      fr.readAsDataURL(f);
    };
    runBtn.onclick = () => {
      if (!imgEl) return;
      const want = Math.max(3, Math.min(12, +cnt.value || 6));
      const cv = document.createElement('canvas');
      const S = 140;
      const scale = Math.min(1, S / Math.max(imgEl.width, imgEl.height));
      cv.width = Math.max(1, Math.round(imgEl.width * scale));
      cv.height = Math.max(1, Math.round(imgEl.height * scale));
      const ctx = cv.getContext('2d', { willReadFrequently: true });
      ctx.drawImage(imgEl, 0, 0, cv.width, cv.height);
      let data;
      try { data = ctx.getImageData(0, 0, cv.width, cv.height).data; }
      catch (e) { msg.textContent = '这个浏览器不允许读取像素'; return; }
      const buckets = new Map();
      for (let i = 0; i < data.length; i += 4) {
        if (data[i + 3] < 128) continue;
        const r0 = data[i], g0 = data[i + 1], b0 = data[i + 2];
        const key = ((r0 >> 4) << 8) | ((g0 >> 4) << 4) | (b0 >> 4);
        const e = buckets.get(key);
        if (e) { e.n++; e.r += r0; e.g += g0; e.b += b0; }
        else buckets.set(key, { n: 1, r: r0, g: g0, b: b0 });
      }
      const list = Array.from(buckets.values())
        .map(e => ({ n: e.n, r: e.r / e.n, g: e.g / e.n, b: e.b / e.n }))
        .sort((a, b) => b.n - a.n);
      const picked = [];
      for (const c of list) {
        if (picked.every(q => Math.hypot(q.r - c.r, q.g - c.g, q.b - c.b) > 34)) picked.push(c);
        if (picked.length >= want) break;
      }
      const total = list.reduce((s, x) => s + x.n, 0) || 1;
      sw.innerHTML = picked.map(c => {
        const h = hex(c.r, c.g, c.b);
        return '<div class="sw-item" data-h="' + h + '" title="点击复制 ' + h + '">' +
          '<i style="background:' + h + '"></i><b>' + h + '</b></div>';
      }).join('');
      msg.textContent = '提取 ' + picked.length + ' 色 · 覆盖 ' +
        (picked.reduce((s, x) => s + x.n, 0) / total * 100).toFixed(0) + '% 画面';
    };
    sw.addEventListener('click', e => {
      const d = e.target.closest('[data-h]');
      if (d) copyText(d.dataset.h);
    });
  }
},

/* ---------- 21. 随机分组 ---------- */
{
  id: 'shuffle', cat: '生成', name: '随机分组',
  desc: '名单随机分组、抽人、排序，开会和活动用',
  kw: '随机 分组 抽签 抽奖 点名 名单 打乱 排序',
  html: `
    <textarea data-k="list" rows="4" placeholder="每行一个名字，也支持逗号、顿号分隔"></textarea>
    <div class="row tight">
      <select data-k="mode" class="grow">
        <option value="groups">分成 N 组</option>
        <option value="size">每组 N 人</option>
        <option value="pick">抽 N 个人</option>
      </select>
      <input data-k="num" type="number" value="4" min="1" style="width:58px">
      <button class="btn primary mini" data-a="run">开始</button>
    </div>
    <div class="grp" data-k="out"></div>
    <div class="row tight">
      <button class="btn mini" data-a="copy">复制结果</button>
      <button class="btn mini" data-a="again">再随机一次</button>
      <span class="hint grow" data-k="h"></span>
    </div>`,
  init(el) {
    const listEl = $('[data-k="list"]', el), mode = $('[data-k="mode"]', el),
      num = $('[data-k="num"]', el), out = $('[data-k="out"]', el), h = $('[data-k="h"]', el);
    let last = '';
    function shuffle(a) {
      const buf = new Uint32Array(1);
      for (let i = a.length - 1; i > 0; i--) {
        crypto.getRandomValues(buf);
        const j = Math.floor(buf[0] / 4294967296 * (i + 1));
        const t = a[i]; a[i] = a[j]; a[j] = t;
      }
      return a;
    }
    function run() {
      const names = listEl.value.split(/[\n,，、;；]+/).map(s => s.trim()).filter(Boolean);
      if (names.length < 2) { out.innerHTML = ''; h.textContent = '至少需要 2 个名字'; return; }
      const k = Math.max(1, Math.round(+num.value || 1));
      const pool = shuffle(names.slice());
      const groups = [];
      if (mode.value === 'groups') {
        const g = Math.min(k, pool.length);
        for (let i = 0; i < g; i++) groups.push([]);
        pool.forEach((name, i) => groups[i % g].push(name));
        h.textContent = pool.length + ' 人分成 ' + g + ' 组';
      } else if (mode.value === 'size') {
        const size = Math.min(k, pool.length);
        for (let i = 0; i < pool.length; i += size) groups.push(pool.slice(i, i + size));
        h.textContent = '每组 ' + size + ' 人，共 ' + groups.length + ' 组';
      } else {
        groups.push(pool.slice(0, Math.min(k, pool.length)));
        h.textContent = '从 ' + pool.length + ' 人中抽出 ' + groups[0].length + ' 人';
      }
      out.innerHTML = groups.map((g, i) => {
        const label = mode.value === 'pick' ? '抽中' : '第 ' + (i + 1) + ' 组';
        return '<div><strong>' + label + '</strong>（' + g.length + ' 人）' + esc(g.join('、')) + '</div>';
      }).join('');
      last = groups.map((g, i) =>
        (mode.value === 'pick' ? '抽中：' : '第 ' + (i + 1) + ' 组：') + g.join('、')).join('\n');
    }
    $('[data-a="run"]', el).onclick = run;
    $('[data-a="again"]', el).onclick = run;
    $('[data-a="copy"]', el).onclick = () => copyText(last);
    el.addEventListener('change', () => { if (listEl.value.trim()) run(); });
    run();
  }
},

/* ---------- 22. 图片加水印 ---------- */
{
  id: 'watermark', cat: '图片', name: '图片加水印',
  desc: '批量给图片加文字水印，报价单、样品图发出去不怕被盗用',
  kw: '水印 加水印 防盗 版权 样品 报价 批量 watermark 照片',
  html: `
    <input data-k="file" type="file" accept="image/*" multiple>
    <input data-k="text" type="text" value="仅供样品参考 · 请勿盗用" placeholder="水印文字">
    <div class="row tight">
      <select data-k="pos" class="grow">
        <option value="br">水印位置：右下角</option>
        <option value="bc">水印位置：底部居中</option>
        <option value="cc">水印位置：正中</option>
        <option value="tl">水印位置：左上角</option>
        <option value="tile">水印位置：平铺满图（最难去掉）</option>
      </select>
    </div>
    <div class="row tight">
      <label class="fld">字号 <input data-k="size" type="number" value="4" min="1" max="20"></label>
      <label class="fld">透明 <input data-k="alpha" type="number" value="45" min="5" max="100" step="5"></label>
      <label class="fld">颜色 <input data-k="color" type="color" value="#ffffff"></label>
    </div>
    <div class="row tight">
      <button class="btn primary mini" data-a="run" disabled>加水印</button>
      <button class="btn mini" data-a="all" disabled>全部保存</button>
      <span class="hint grow" data-k="msg">可以一次选多张</span>
    </div>
    <div data-k="out" style="display:flex;flex-direction:column;gap:6px;max-height:250px;overflow:auto"></div>`,
  init(el) {
    const fileIn = $('[data-k="file"]', el), textIn = $('[data-k="text"]', el),
      pos = $('[data-k="pos"]', el), sizeIn = $('[data-k="size"]', el),
      alphaIn = $('[data-k="alpha"]', el), colorIn = $('[data-k="color"]', el),
      runBtn = $('[data-a="run"]', el), allBtn = $('[data-a="all"]', el),
      msg = $('[data-k="msg"]', el), out = $('[data-k="out"]', el);
    let files = [];
    const readImg = f => new Promise((ok, no) => {
      const im = new Image(), u = URL.createObjectURL(f);
      im.onload = () => { URL.revokeObjectURL(u); ok(im); };
      im.onerror = () => { URL.revokeObjectURL(u); no(new Error(f.name + ' 读取失败')); };
      im.src = u;
    });
    const kb = n => n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(1) + ' MB';

    function stamp(ctx, w, h, text, p, fs, alpha) {
      ctx.font = '600 ' + fs + 'px "PingFang SC","Microsoft YaHei",system-ui,sans-serif';
      ctx.globalAlpha = alpha;
      ctx.textBaseline = 'middle';
      const tw = ctx.measureText(text).width;
      if (p === 'tile') {
        ctx.save();
        ctx.translate(w / 2, h / 2);
        ctx.rotate(-Math.PI / 7);
        const dx = tw + fs * 2.4, dy = fs * 3.6;
        const rx = Math.ceil(Math.hypot(w, h) / dx), ry = Math.ceil(Math.hypot(w, h) / dy);
        for (let i = -rx; i <= rx; i++) {
          for (let j = -ry; j <= ry; j++) ctx.fillText(text, i * dx, j * dy);
        }
        ctx.restore();
      } else {
        const pad = Math.round(fs * 0.9);
        let x = pad, y = pad + fs / 2;
        if (p === 'br') { x = w - tw - pad; y = h - pad - fs / 2; }
        else if (p === 'bc') { x = (w - tw) / 2; y = h - pad - fs / 2; }
        else if (p === 'cc') { x = (w - tw) / 2; y = h / 2; }
        ctx.fillText(text, x, y);
      }
      ctx.globalAlpha = 1;
    }

    fileIn.onchange = () => {
      files = Array.from(fileIn.files || []).filter(f => /^image\//.test(f.type));
      runBtn.disabled = !files.length;
      allBtn.disabled = true;
      out.innerHTML = '';
      msg.textContent = files.length ? '已选 ' + files.length + ' 张，点「加水印」开始' : '没选到图片';
    };

    runBtn.onclick = async () => {
      if (!files.length) return;
      const text = textIn.value.trim() || '仅供样品参考';
      const p = pos.value, color = colorIn.value || '#ffffff';
      const pct = Math.min(20, Math.max(1, +sizeIn.value || 4));
      const alpha = Math.min(1, Math.max(0.05, (+alphaIn.value || 45) / 100));
      runBtn.disabled = true; allBtn.disabled = true;
      out.innerHTML = '';
      let ok = 0;
      for (let i = 0; i < files.length; i++) {
        msg.textContent = '处理中… ' + (i + 1) + ' / ' + files.length;
        try {
          const img = await readImg(files[i]);
          const cv = document.createElement('canvas');
          cv.width = img.width; cv.height = img.height;
          const ctx = cv.getContext('2d');
          ctx.drawImage(img, 0, 0);
          ctx.fillStyle = color;
          stamp(ctx, img.width, img.height, text, p,
            Math.max(10, Math.round(img.width * pct / 100)), alpha);
          const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.92));
          if (!blob) throw new Error('导出失败');
          const name = files[i].name.replace(/\.[^.]+$/, '') + '-水印.jpg';
          const url = URL.createObjectURL(blob);
          const row = document.createElement('div');
          row.style.cssText = 'display:flex;align-items:center;gap:8px';
          const th = document.createElement('img');
          th.src = url;
          th.style.cssText = 'width:44px;height:44px;object-fit:cover;border-radius:8px;flex:none;background:var(--md-surface-container-high)';
          const nm = document.createElement('span');
          nm.className = 'hint grow';
          nm.style.cssText = 'overflow:hidden;text-overflow:ellipsis;white-space:nowrap';
          nm.textContent = name + ' · ' + kb(blob.size);
          const a = document.createElement('a');
          a.className = 'btn mini';
          a.href = url; a.download = name; a.textContent = '保存';
          row.append(th, nm, a);
          out.appendChild(row);
          ok++;
        } catch (e) { /* 单张失败不影响整批 */ }
      }
      msg.textContent = ok ? '✓ ' + ok + ' 张完成，点右侧「保存」' : '✗ 全部失败，检查图片格式';
      allBtn.disabled = !ok;
      runBtn.disabled = false;
    };

    allBtn.onclick = async () => {
      const as = $$('a[download]', out);
      if (!as.length) return;
      for (const a of as) { a.click(); await new Promise(r => setTimeout(r, 260)); }
      toast('已触发 ' + as.length + ' 个下载，浏览器可能询问是否允许多文件下载');
    };
  }
},

/* ---------- 23. 图片去水印 ---------- */
{
  id: 'dewatermark', cat: '图片', name: '图片去水印',
  desc: '把水印涂掉，用周围像素补上；水印在边上的话直接裁掉更干净',
  kw: '去水印 水印 消除 修复 涂抹 修补 裁剪 抠图 watermark inpaint 抹掉',
  html: `
    <input data-k="file" type="file" accept="image/*">
    <div class="row tight">
      <select data-k="mode" class="grow">
        <option value="brush">涂抹修复 · 把水印涂掉，自动补背景</option>
        <option value="crop">矩形裁剪 · 把带水印的边直接裁掉</option>
      </select>
    </div>
    <div data-k="brushbar" class="row tight">
      <label class="fld">笔刷 <input data-k="size" type="range" min="8" max="120" value="34" style="width:96px"></label>
      <button class="btn mini" data-a="erase">改擦除</button>
      <button class="btn mini" data-a="undo" disabled>撤销</button>
      <button class="btn mini" data-a="clear" disabled>清空</button>
    </div>
    <div data-k="cropbar" class="row tight" style="display:none">
      <span class="hint grow">在图上按住拖一个框，框外会被裁掉</span>
      <button class="btn mini" data-a="redraw" disabled>重画</button>
    </div>
    <div style="background:var(--md-surface-container-highest);border-radius:12px;overflow:hidden;line-height:0">
      <canvas data-k="cv" style="display:none;width:auto;height:auto;max-width:100%;max-height:440px;margin:0 auto;cursor:crosshair;touch-action:none"></canvas>
    </div>
    <div class="row tight">
      <button class="btn primary mini" data-a="run" disabled>开始修复</button>
      <button class="btn mini" data-a="cmp" disabled>对比</button>
      <button class="btn mini" data-a="save" disabled>保存</button>
      <span class="hint grow" data-k="msg">先选一张图片</span>
    </div>`,
  init(el) {
    const fileIn = $('[data-k="file"]', el), modeSel = $('[data-k="mode"]', el),
      brushBar = $('[data-k="brushbar"]', el), cropBar = $('[data-k="cropbar"]', el),
      sizeIn = $('[data-k="size"]', el), cv = $('[data-k="cv"]', el),
      runBtn = $('[data-a="run"]', el), cmpBtn = $('[data-a="cmp"]', el),
      saveBtn = $('[data-a="save"]', el), msg = $('[data-k="msg"]', el),
      eraseBtn = $('[data-a="erase"]', el), undoBtn = $('[data-a="undo"]', el),
      clearBtn = $('[data-a="clear"]', el), redrawBtn = $('[data-a="redraw"]', el);
    const ctx = cv.getContext('2d');
    const maskCv = document.createElement('canvas');
    const mctx = maskCv.getContext('2d');
    const MAXDIM = 3600;
    let src = null, out = null, strokes = [], cur = null;
    let eraseMode = false, cropRect = null, comparing = false, dragFrom = null;
    let baseName = 'image';

    function paint() {
      if (!src) return;
      const w = cv.width, h = cv.height;
      ctx.clearRect(0, 0, w, h);
      ctx.drawImage(comparing && out ? src : (out || src), 0, 0);
      if (!out) {
        ctx.globalAlpha = 0.45;
        ctx.drawImage(maskCv, 0, 0);
        ctx.globalAlpha = 1;
      }
      if (cropRect) {
        const r = cropRect;
        ctx.fillStyle = 'rgba(0,0,0,.5)';
        ctx.fillRect(0, 0, w, r.y);
        ctx.fillRect(0, r.y + r.h, w, h - r.y - r.h);
        ctx.fillRect(0, r.y, r.x, r.h);
        ctx.fillRect(r.x + r.w, r.y, w - r.x - r.w, r.h);
        ctx.strokeStyle = '#ffffff';
        ctx.lineWidth = Math.max(2, w / 360);
        ctx.setLineDash([9, 7]);
        ctx.strokeRect(r.x, r.y, r.w, r.h);
        ctx.setLineDash([]);
      }
    }

    function strokeOn(c, st) {
      c.globalCompositeOperation = st.erase ? 'destination-out' : 'source-over';
      c.lineCap = 'round'; c.lineJoin = 'round';
      c.lineWidth = st.w;
      c.strokeStyle = '#ff4040'; c.fillStyle = '#ff4040';
      const p = st.pts;
      if (p.length === 1) {
        c.beginPath(); c.arc(p[0].x, p[0].y, st.w / 2, 0, Math.PI * 2); c.fill();
      } else {
        c.beginPath(); c.moveTo(p[0].x, p[0].y);
        for (let i = 1; i < p.length; i++) c.lineTo(p[i].x, p[i].y);
        c.stroke();
      }
      c.globalCompositeOperation = 'source-over';
    }
    function redrawMask() {
      mctx.clearRect(0, 0, maskCv.width, maskCv.height);
      strokes.forEach(st => strokeOn(mctx, st));
    }
    function resetResult() {
      out = null; comparing = false;
      cmpBtn.disabled = true; saveBtn.disabled = true;
      cmpBtn.textContent = '对比';
    }

    function toImg(e) {
      const r = cv.getBoundingClientRect();
      return {
        x: (e.clientX - r.left) * cv.width / r.width,
        y: (e.clientY - r.top) * cv.height / r.height
      };
    }

    fileIn.onchange = () => {
      const f = fileIn.files && fileIn.files[0];
      if (!f) return;
      if (!/^image\//.test(f.type)) { msg.textContent = '请选择图片文件'; return; }
      const im = new Image();
      const u = URL.createObjectURL(f);
      im.onload = () => {
        URL.revokeObjectURL(u);
        const s = Math.min(1, MAXDIM / Math.max(im.width, im.height));
        const w = Math.max(1, Math.round(im.width * s));
        const h = Math.max(1, Math.round(im.height * s));
        src = document.createElement('canvas');
        src.width = w; src.height = h;
        src.getContext('2d').drawImage(im, 0, 0, w, h);
        maskCv.width = w; maskCv.height = h;
        cv.width = w; cv.height = h;
        cv.style.display = 'block';
        out = null; strokes = []; cur = null; cropRect = null;
        comparing = false; dragFrom = null; eraseMode = false;
        eraseBtn.textContent = '改擦除';
        baseName = f.name.replace(/\.[^.]+$/, '');
        runBtn.disabled = true; cmpBtn.disabled = true; saveBtn.disabled = true;
        undoBtn.disabled = true; clearBtn.disabled = true; redrawBtn.disabled = true;
        cmpBtn.textContent = '对比';
        runBtn.textContent = modeSel.value === 'crop' ? '应用裁剪' : '开始修复';
        paint();
        msg.textContent = w + ' × ' + h + (s < 1 ? '（大图已缩到 ' + MAXDIM + 'px 内）' : '') +
          (modeSel.value === 'crop' ? ' · 拖一个框' : ' · 涂掉水印后点开始修复');
      };
      im.onerror = () => { msg.textContent = '图片读取失败'; };
      im.src = u;
    };

    modeSel.onchange = () => {
      const crop = modeSel.value === 'crop';
      brushBar.style.display = crop ? 'none' : '';
      cropBar.style.display = crop ? '' : 'none';
      runBtn.textContent = crop ? '应用裁剪' : '开始修复';
      cropRect = null; dragFrom = null;
      if (src) paint();
      runBtn.disabled = crop ? true : !strokes.length;
      redrawBtn.disabled = true;
      msg.textContent = crop ? '拖一个框把水印圈在外面' : '涂掉水印，再点开始修复';
    };

    cv.addEventListener('pointerdown', e => {
      if (!src || e.button !== 0) return;
      try { cv.setPointerCapture(e.pointerId); } catch (err) {}
      const p = toImg(e);
      if (modeSel.value === 'crop') {
        dragFrom = p;
        cropRect = { x: p.x, y: p.y, w: 0, h: 0 };
        paint();
        return;
      }
      const scale = cv.width / cv.getBoundingClientRect().width;
      resetResult();
      cur = {
        w: Math.max(2, (+sizeIn.value || 34) * scale),
        erase: eraseMode,
        pts: [p]
      };
      strokeOn(mctx, cur);
      paint();
    });

    cv.addEventListener('pointermove', e => {
      if (!src) return;
      if (modeSel.value === 'crop') {
        if (!dragFrom) return;
        const p = toImg(e);
        cropRect = {
          x: Math.min(dragFrom.x, p.x), y: Math.min(dragFrom.y, p.y),
          w: Math.abs(p.x - dragFrom.x), h: Math.abs(p.y - dragFrom.y)
        };
        paint();
        return;
      }
      if (!cur) return;
      const p = toImg(e);
      const last = cur.pts[cur.pts.length - 1];
      if (Math.abs(p.x - last.x) + Math.abs(p.y - last.y) < 1.6) return;
      cur.pts.push(p);
      strokeOn(mctx, { w: cur.w, erase: cur.erase, pts: [last, p] });
      paint();
    });

    const endStroke = () => {
      if (!src) return;
      if (modeSel.value === 'crop') {
        const ok = cropRect && cropRect.w >= 8 && cropRect.h >= 8;
        if (!ok) cropRect = null;
        runBtn.disabled = !ok;
        redrawBtn.disabled = !ok;
        dragFrom = null;
        paint();
        return;
      }
      if (!cur) return;
      strokes.push(cur);
      cur = null;
      undoBtn.disabled = false; clearBtn.disabled = false; runBtn.disabled = false;
      msg.textContent = '涂好就点「开始修复」，不满意可继续涂';
    };
    cv.addEventListener('pointerup', endStroke);
    cv.addEventListener('pointercancel', endStroke);

    eraseBtn.onclick = () => {
      eraseMode = !eraseMode;
      eraseBtn.textContent = eraseMode ? '改涂抹' : '改擦除';
    };
    undoBtn.onclick = () => {
      strokes.pop();
      redrawMask();
      resetResult();
      const has = strokes.length > 0;
      undoBtn.disabled = !has; clearBtn.disabled = !has; runBtn.disabled = !has;
      paint();
    };
    clearBtn.onclick = () => {
      strokes = []; cur = null;
      redrawMask();
      resetResult();
      undoBtn.disabled = true; clearBtn.disabled = true; runBtn.disabled = true;
      paint();
      msg.textContent = '涂抹已清空';
    };
    redrawBtn.onclick = () => {
      cropRect = null; dragFrom = null;
      runBtn.disabled = true; redrawBtn.disabled = true;
      paint();
    };
    cmpBtn.onclick = () => {
      if (!out) return;
      comparing = !comparing;
      cmpBtn.textContent = comparing ? '看结果' : '对比';
      paint();
    };

    runBtn.onclick = async () => {
      if (!src) return;
      if (modeSel.value === 'crop') { doCrop(); return; }
      await doInpaint();
    };

    function doCrop() {
      if (!cropRect || cropRect.w < 8 || cropRect.h < 8) {
        msg.textContent = '先拖一个足够大的框';
        return;
      }
      const x = Math.round(cropRect.x), y = Math.round(cropRect.y);
      const w = Math.max(1, Math.round(cropRect.w)), h = Math.max(1, Math.round(cropRect.h));
      const c = document.createElement('canvas');
      c.width = w; c.height = h;
      c.getContext('2d').drawImage(src, x, y, w, h, 0, 0, w, h);
      src = c;
      maskCv.width = w; maskCv.height = h;
      cv.width = w; cv.height = h;
      out = src; strokes = []; cur = null; cropRect = null; comparing = false; dragFrom = null;
      undoBtn.disabled = true; clearBtn.disabled = true; redrawBtn.disabled = true;
      runBtn.disabled = true; cmpBtn.disabled = true; saveBtn.disabled = false;
      paint();
      msg.textContent = '已裁成 ' + w + ' × ' + h + ' · 可以直接保存，也可以切到涂抹继续修';
    }

    /* 边界扩散初始化 + 高斯-赛德尔平滑：用已知像素往里推，把涂抹区填平 */
    async function doInpaint() {
      if (!strokes.length) { msg.textContent = '先在图上把水印涂掉'; return; }
      runBtn.disabled = true; saveBtn.disabled = true; cmpBtn.disabled = true;
      msg.textContent = '修复中… 0%';
      await new Promise(r => setTimeout(r, 16));

      const w = src.width, h = src.height;
      if (w < 3 || h < 3) { msg.textContent = '图片太小'; runBtn.disabled = false; return; }

      const o = document.createElement('canvas');
      o.width = w; o.height = h;
      const octx = o.getContext('2d');
      octx.drawImage(src, 0, 0);

      const md = mctx.getImageData(0, 0, w, h).data;
      const mk = new Uint8Array(w * h);
      let x0 = w, y0 = h, x1 = -1, y1 = -1, cnt = 0;
      for (let i = 0, n = w * h; i < n; i++) {
        if (md[i * 4 + 3] > 8) {
          mk[i] = 1; cnt++;
          const x = i % w, y = (i / w) | 0;
          if (x < x0) x0 = x;
          if (x > x1) x1 = x;
          if (y < y0) y0 = y;
          if (y > y1) y1 = y;
        }
      }
      if (!cnt) { msg.textContent = '没检测到涂抹区域'; runBtn.disabled = false; return; }

      /* 膨胀 2px，盖住水印抗锯齿的柔边 */
      for (let k = 0; k < 2; k++) {
        const cp = mk.slice();
        for (let y = Math.max(1, y0 - 1); y <= Math.min(h - 2, y1 + 1); y++) {
          for (let x = Math.max(1, x0 - 1); x <= Math.min(w - 2, x1 + 1); x++) {
            const i = y * w + x;
            if (!cp[i] && (cp[i - 1] || cp[i + 1] || cp[i - w] || cp[i + w])) mk[i] = 1;
          }
        }
      }

      const img = octx.getImageData(0, 0, w, h);
      const d = img.data;

      /* 膨胀后重算边界：保证四个方向扫描的起点一定落在遮罩之外 */
      {
        let nx0 = w, ny0 = h, nx1 = -1, ny1 = -1;
        for (let y = Math.max(0, y0 - 2); y <= Math.min(h - 1, y1 + 2); y++) {
          for (let x = Math.max(0, x0 - 2); x <= Math.min(w - 1, x1 + 2); x++) {
            if (!mk[y * w + x]) continue;
            if (x < nx0) nx0 = x;
            if (x > nx1) nx1 = x;
            if (y < ny0) ny0 = y;
            if (y > ny1) ny1 = y;
          }
        }
        if (nx1 >= 0) { x0 = nx0; y0 = ny0; x1 = nx1; y1 = ny1; }
      }

      /* 四方向按距离加权插值：上下优先保住渐变，左右负责横向连续 */
      const bw = x1 - x0 + 1, bh = y1 - y0 + 1;
      const accR = new Float32Array(bw * bh), accG = new Float32Array(bw * bh);
      const accB = new Float32Array(bw * bh), accW = new Float32Array(bw * bh);
      const ax0 = Math.max(0, x0 - 1), ax1 = Math.min(w - 1, x1 + 1);
      const ay0 = Math.max(0, y0 - 1), ay1 = Math.min(h - 1, y1 + 1);
      const NONE = 1 << 28;
      const addAcc = (x, y, rr, gg, bb, dist) => {
        const t = (y - y0) * bw + (x - x0);
        const wt = 1 / (dist * dist + 1);
        accR[t] += rr * wt; accG[t] += gg * wt; accB[t] += bb * wt; accW[t] += wt;
      };
      let lr = 0, lg = 0, lb = 0, lp = 0;
      for (let x = ax0; x <= ax1; x++) {
        lp = -NONE;
        for (let y = ay0; y <= ay1; y++) {
          const i = y * w + x;
          if (!mk[i]) { lr = d[i * 4]; lg = d[i * 4 + 1]; lb = d[i * 4 + 2]; lp = y; }
          else if (lp > -NONE) addAcc(x, y, lr, lg, lb, y - lp);
        }
        lp = NONE;
        for (let y = ay1; y >= ay0; y--) {
          const i = y * w + x;
          if (!mk[i]) { lr = d[i * 4]; lg = d[i * 4 + 1]; lb = d[i * 4 + 2]; lp = y; }
          else if (lp < NONE) addAcc(x, y, lr, lg, lb, lp - y);
        }
      }
      lr = 0; lg = 0; lb = 0;
      for (let y = ay0; y <= ay1; y++) {
        lp = -NONE;
        for (let x = ax0; x <= ax1; x++) {
          const i = y * w + x;
          if (!mk[i]) { lr = d[i * 4]; lg = d[i * 4 + 1]; lb = d[i * 4 + 2]; lp = x; }
          else if (lp > -NONE) addAcc(x, y, lr, lg, lb, x - lp);
        }
        lp = NONE;
        for (let x = ax1; x >= ax0; x--) {
          const i = y * w + x;
          if (!mk[i]) { lr = d[i * 4]; lg = d[i * 4 + 1]; lb = d[i * 4 + 2]; lp = x; }
          else if (lp < NONE) addAcc(x, y, lr, lg, lb, lp - x);
        }
      }

      for (let y = y0; y <= y1; y++) {
        for (let x = x0; x <= x1; x++) {
          const i = y * w + x;
          if (!mk[i]) continue;
          const t = (y - y0) * bw + (x - x0);
          const s = accW[t];
          if (s > 0) {
            d[i * 4] = accR[t] / s;
            d[i * 4 + 1] = accG[t] / s;
            d[i * 4 + 2] = accB[t] / s;
          }
        }
      }
      msg.textContent = '修复中… 平滑过渡';

      /* 少量平滑，抹掉 8bit 取整带来的色带；只动涂抹区，不影响周围 */
      const bx0 = Math.max(1, x0), bx1 = Math.min(w - 2, x1);
      const by0 = Math.max(1, y0), by1 = Math.min(h - 2, y1);
      if (bx1 >= bx0 && by1 >= by0) {
        const inBox = [];
        for (let y = by0; y <= by1; y++) {
          for (let x = bx0; x <= bx1; x++) {
            const i = y * w + x;
            if (mk[i]) inBox.push(i);
          }
        }
        for (let it = 0; it < 3; it++) {
          for (let k = 0; k < inBox.length; k++) {
            const i = inBox[k];
            const a = (i - 1) * 4, b2 = (i + 1) * 4, c2 = (i - w) * 4, e2 = (i + w) * 4;
            d[i * 4] = (d[a] + d[b2] + d[c2] + d[e2]) / 4;
            d[i * 4 + 1] = (d[a + 1] + d[b2 + 1] + d[c2 + 1] + d[e2 + 1]) / 4;
            d[i * 4 + 2] = (d[a + 2] + d[b2 + 2] + d[c2 + 2] + d[e2 + 2]) / 4;
          }
          await new Promise(r => setTimeout(r, 0));
        }
      }

      octx.putImageData(img, 0, 0);
      out = o; comparing = false;
      cmpBtn.textContent = '对比'; cmpBtn.disabled = false; saveBtn.disabled = false;
      runBtn.disabled = false;
      paint();
      msg.textContent = '✓ 修复完成 · 还有痕迹就再涂一遍，会重新从原图算';
    }

    saveBtn.onclick = () => {
      if (!out) return;
      out.toBlob(b => {
        if (!b) { msg.textContent = '导出失败'; return; }
        const a = document.createElement('a');
        a.href = URL.createObjectURL(b);
        a.download = baseName + '-去水印.jpg';
        document.body.appendChild(a);
        a.click();
        setTimeout(() => { document.body.removeChild(a); URL.revokeObjectURL(a.href); }, 1200);
        toast('已保存 ' + (b.size / 1024).toFixed(0) + ' KB');
      }, 'image/jpeg', 0.92);
    };
  }
},

/* ---------- 24. 图片转 PDF ---------- */
{
  id: 'topdf', cat: '图片', name: '图片转 PDF',
  desc: '手机拍的照片、扫描件合成一个 PDF，一图一页，直接发客户',
  kw: 'pdf 图片转pdf 合并 扫描件 合同 报销 发票 简历 附件',
  html: `
    <input data-k="file" type="file" accept="image/*" multiple>
    <div class="row tight">
      <select data-k="size" class="grow">
        <option value="fit">页面跟图片一样大（无白边）</option>
        <option value="a4">统一 A4 竖版（图片居中留白）</option>
      </select>
    </div>
    <div class="row tight">
      <label class="fld">画质 <input data-k="q" type="number" value="85" min="50" max="100" step="5"></label>
      <span class="hint grow">数字越小，文件越小</span>
    </div>
    <div class="row tight">
      <button class="btn primary mini" data-a="run" disabled>生成 PDF</button>
      <button class="btn mini" data-a="dl" disabled>保存 PDF</button>
      <span class="hint grow" data-k="msg">按选择顺序合成，一图一页</span>
    </div>`,
  init(el) {
    const fileIn = $('[data-k="file"]', el), sizeSel = $('[data-k="size"]', el),
      qIn = $('[data-k="q"]', el), runBtn = $('[data-a="run"]', el),
      dlBtn = $('[data-a="dl"]', el), msg = $('[data-k="msg"]', el);
    let files = [], cur = null;
    const kb = n => n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
    const readImg = f => new Promise((ok, no) => {
      const im = new Image(), u = URL.createObjectURL(f);
      im.onload = () => { URL.revokeObjectURL(u); ok(im); };
      im.onerror = () => { URL.revokeObjectURL(u); no(new Error(f.name + ' 读取失败')); };
      im.src = u;
    });
    const toBytes = b => new Promise((ok, no) => {
      const fr = new FileReader();
      fr.onload = () => ok(new Uint8Array(fr.result));
      fr.onerror = () => no(new Error('读取压缩结果失败'));
      fr.readAsArrayBuffer(b);
    });

    /* 把 canvas 编成 JPEG，长边不超过 1800，控制体积 */
    function toJPEG(img, q) {
      const s = Math.min(1, 1800 / Math.max(img.width, img.height));
      const w = Math.max(1, Math.round(img.width * s));
      const h = Math.max(1, Math.round(img.height * s));
      const cv = document.createElement('canvas');
      cv.width = w; cv.height = h;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = '#ffffff';
      ctx.fillRect(0, 0, w, h);
      ctx.drawImage(img, 0, 0, w, h);
      return new Promise((ok, no) => {
        cv.toBlob(b => b ? ok({ blob: b, w, h }) : no(new Error('图片编码失败')), 'image/jpeg', q);
      });
    }

    /* 手写 PDF：Catalog / Pages / (Image + Content + Page) × n / xref / trailer */
    function makePDF(items, mode) {
      const TE = new TextEncoder();
      const parts = [];
      let pos = 0;
      const put = s => {
        const b = typeof s === 'string' ? TE.encode(s) : s;
        parts.push(b); pos += b.length;
      };
      const off = [];
      const obj = (n, head, stream) => {
        off[n] = pos;
        put(n + ' 0 obj\n' + head + '\n');
        if (stream) { put('stream\n'); put(stream); put('\nendstream\n'); }
        put('endobj\n');
      };
      const n = items.length, total = 2 + n * 3;

      put('%PDF-1.4\n');
      obj(1, '<< /Type /Catalog /Pages 2 0 R >>');
      obj(2, '<< /Type /Pages /Count ' + n + ' /Kids [' +
        items.map((_, i) => (5 + i * 3) + ' 0 R').join(' ') + '] >>');

      items.forEach((it, i) => {
        const imgN = 3 + i * 3, cntN = 4 + i * 3, pgN = 5 + i * 3;
        let pw, ph, w, h, x, y;
        if (mode === 'a4') {
          pw = 595.28; ph = 841.89;
          const m = 16;
          const s = Math.min((pw - m * 2) / it.w, (ph - m * 2) / it.h);
          w = it.w * s; h = it.h * s;
          x = (pw - w) / 2; y = (ph - h) / 2;
        } else {
          pw = it.w * 0.75; ph = it.h * 0.75;
          w = pw; h = ph; x = 0; y = 0;
        }
        obj(imgN,
          '<< /Type /XObject /Subtype /Image /Width ' + it.w + ' /Height ' + it.h +
          ' /ColorSpace /DeviceRGB /BitsPerComponent 8 /Filter /DCTDecode /Length ' +
          it.jpeg.length + ' >>', it.jpeg);
        const content = 'q\n' + w.toFixed(2) + ' 0 0 ' + h.toFixed(2) + ' ' +
          x.toFixed(2) + ' ' + y.toFixed(2) + ' cm\n/Im0 Do\nQ\n';
        obj(cntN, '<< /Length ' + TE.encode(content).length + ' >>', content);
        obj(pgN, '<< /Type /Page /Parent 2 0 R /MediaBox [0 0 ' + pw.toFixed(2) + ' ' +
          ph.toFixed(2) + '] /Resources << /XObject << /Im0 ' + imgN +
          ' 0 R >> /ProcSet [/PDF /ImageC] >> /Contents ' + cntN + ' 0 R >>');
      });

      const xrefPos = pos;
      let xref = 'xref\n0 ' + (total + 1) + '\n0000000000 65535 f \n';
      for (let i = 1; i <= total; i++) {
        xref += String(off[i] || 0).padStart(10, '0') + ' 00000 n \n';
      }
      put(xref);
      put('trailer\n<< /Size ' + (total + 1) + ' /Root 1 0 R >>\nstartxref\n' +
        xrefPos + '\n%%EOF\n');
      return new Blob(parts, { type: 'application/pdf' });
    }

    fileIn.onchange = () => {
      files = Array.from(fileIn.files || []).filter(f => /^image\//.test(f.type));
      runBtn.disabled = !files.length;
      dlBtn.disabled = true;
      cur = null;
      msg.textContent = files.length ? '已选 ' + files.length + ' 张，点「生成 PDF」' : '没选到图片';
    };

    runBtn.onclick = async () => {
      if (!files.length) return;
      const q = Math.min(1, Math.max(0.5, (+qIn.value || 85) / 100));
      runBtn.disabled = true; dlBtn.disabled = true; cur = null;
      const items = [];
      let fail = 0;
      for (let i = 0; i < files.length; i++) {
        msg.textContent = '转换中… ' + (i + 1) + ' / ' + files.length;
        try {
          const img = await readImg(files[i]);
          const enc = await toJPEG(img, q);
          items.push({ jpeg: await toBytes(enc.blob), w: enc.w, h: enc.h });
        } catch (e) { fail++; }
      }
      if (!items.length) {
        msg.textContent = '✗ 全部失败，检查图片格式';
        runBtn.disabled = false;
        return;
      }
      try {
        const pdf = makePDF(items, sizeSel.value);
        const d = new Date();
        const stamp2 = d.getFullYear() + pad2(d.getMonth() + 1) + pad2(d.getDate());
        cur = { blob: pdf, name: '图片合集-' + stamp2 + '.pdf' };
        dlBtn.disabled = false;
        msg.textContent = '✓ ' + items.length + ' 页' + (fail ? '（' + fail + ' 张跳过）' : '') +
          ' · ' + kb(pdf.size);
      } catch (e) {
        msg.textContent = '✗ 生成失败：' + e.message;
      }
      runBtn.disabled = false;
    };

    dlBtn.onclick = () => {
      if (!cur) return;
      const a = document.createElement('a');
      a.href = URL.createObjectURL(cur.blob);
      a.download = cur.name;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => {
        document.body.removeChild(a);
        URL.revokeObjectURL(a.href);
      }, 1000);
      toast('已保存 ' + cur.name);
    };
  }
},

/* ---------- 25. 长图拼接 ---------- */
{
  id: 'stitch', cat: '图片', name: '长图拼接',
  desc: '多张截图纵向拼成一张长图，做流程说明、聊天记录汇总',
  kw: '长图 拼接 合并 截图 竖拼 stitch 流程 记录 汇总',
  html: `
    <input data-k="file" type="file" accept="image/*" multiple>
    <div class="row tight">
      <label class="fld">宽度 <input data-k="w" type="number" value="1080" min="200" max="3000"></label>
      <label class="fld">间距 <input data-k="gap" type="number" value="0" min="0" max="100"></label>
      <label class="fld">底色 <input data-k="bg" type="color" value="#ffffff"></label>
    </div>
    <div class="row tight">
      <button class="btn primary mini" data-a="run" disabled>拼接</button>
      <button class="btn mini" data-a="dl" disabled>保存</button>
      <span class="hint grow" data-k="msg">按选择顺序自上而下拼接</span>
    </div>
    <img data-k="prev" alt="" style="max-width:100%;border-radius:9px;display:none">`,
  init(el) {
    const fileIn = $('[data-k="file"]', el), wIn = $('[data-k="w"]', el),
      gapIn = $('[data-k="gap"]', el), bgIn = $('[data-k="bg"]', el),
      runBtn = $('[data-a="run"]', el), dlBtn = $('[data-a="dl"]', el),
      msg = $('[data-k="msg"]', el), prev = $('[data-k="prev"]', el);
    let files = [], cur = null;
    const kb = n => n < 1048576 ? (n / 1024).toFixed(0) + ' KB' : (n / 1048576).toFixed(1) + ' MB';
    const readImg = f => new Promise((ok, no) => {
      const im = new Image(), u = URL.createObjectURL(f);
      im.onload = () => { URL.revokeObjectURL(u); ok(im); };
      im.onerror = () => { URL.revokeObjectURL(u); no(new Error(f.name + ' 读取失败')); };
      im.src = u;
    });

    fileIn.onchange = () => {
      files = Array.from(fileIn.files || []).filter(f => /^image\//.test(f.type));
      runBtn.disabled = !files.length;
      dlBtn.disabled = true;
      cur = null;
      prev.style.display = 'none';
      msg.textContent = files.length ? '已选 ' + files.length + ' 张，点「拼接」' : '没选到图片';
    };

    runBtn.onclick = async () => {
      if (!files.length) return;
      const W = Math.max(200, Math.min(3000, Math.round(+wIn.value || 1080)));
      const gap = Math.max(0, Math.min(100, Math.round(+gapIn.value || 0)));
      runBtn.disabled = true; dlBtn.disabled = true; cur = null;
      const imgs = [];
      let fail = 0;
      for (let i = 0; i < files.length; i++) {
        msg.textContent = '读取中… ' + (i + 1) + ' / ' + files.length;
        try { imgs.push(await readImg(files[i])); } catch (e) { fail++; }
      }
      if (!imgs.length) {
        msg.textContent = '✗ 全部读取失败';
        runBtn.disabled = false;
        return;
      }
      const hs = imgs.map(im => Math.max(1, Math.round(im.height * W / im.width)));
      const H = hs.reduce((a, b) => a + b, 0) + gap * (imgs.length - 1);
      if (H > 32000) {
        msg.textContent = '✗ 拼起来高 ' + H + 'px，超出浏览器上限 32000px，把宽度调小或分两批';
        runBtn.disabled = false;
        return;
      }
      const cv = document.createElement('canvas');
      cv.width = W; cv.height = H;
      const ctx = cv.getContext('2d');
      ctx.fillStyle = bgIn.value || '#ffffff';
      ctx.fillRect(0, 0, W, H);
      let y = 0;
      imgs.forEach((im, i) => {
        ctx.drawImage(im, 0, y, W, hs[i]);
        y += hs[i] + gap;
      });
      msg.textContent = '编码中…';
      const blob = await new Promise(r => cv.toBlob(r, 'image/jpeg', 0.92));
      if (!blob) {
        msg.textContent = '✗ 导出失败，试试把宽度调小';
        runBtn.disabled = false;
        return;
      }
      const url = URL.createObjectURL(blob);
      cur = { url, blob, name: '长图-' + W + 'x' + H + '.jpg' };
      prev.src = url;
      prev.style.display = 'block';
      dlBtn.disabled = false;
      msg.textContent = '✓ ' + imgs.length + ' 张 → ' + W + ' × ' + H +
        ' · ' + kb(blob.size) + (fail ? '（' + fail + ' 张跳过）' : '');
      runBtn.disabled = false;
    };

    dlBtn.onclick = () => {
      if (!cur) return;
      const a = document.createElement('a');
      a.href = cur.url;
      a.download = cur.name;
      document.body.appendChild(a);
      a.click();
      setTimeout(() => { document.body.removeChild(a); }, 1000);
      toast('已保存 ' + cur.name);
    };
  }
}

];

/* ============================================================
   渲染
   ============================================================ */
const grid = $('#grid'), catsEl = $('#cats'), searchEl = $('#search');
let activeCat = '全部', query = '';

/* 面向任务重排分类：客户和普通人先看到能用的东西 */
const CAT_ORDER = ['图片', '文字', '计算', '效率', '进阶'];
const CAT_MAP = {
  img: '图片', picker: '图片', watermark: '图片', topdf: '图片', stitch: '图片',
  dewatermark: '图片',
  wordcount: '文字', typeset: '文字', diff: '文字', rmb: '文字',
  loan: '计算', pct: '计算', datediff: '计算', unit: '计算',
  uuid: '效率', pw: '效率', ts: '效率', shuffle: '效率',
  json: '进阶', regex: '进阶', base64: '进阶', url: '进阶',
  case: '进阶', lines: '进阶', color: '进阶'
};
TOOLS.forEach(t => { if (CAT_MAP[t.id]) t.cat = CAT_MAP[t.id]; });
TOOLS.sort((a, b) => CAT_ORDER.indexOf(a.cat) - CAT_ORDER.indexOf(b.cat));

(function render() {
  grid.innerHTML = TOOLS.map(t => {
    const kw = (t.name + ' ' + t.desc + ' ' + t.cat + ' ' + (t.kw || '')).toLowerCase();
    return '<section class="card" data-cat="' + t.cat +
      '" data-kw="' + kw.replace(/"/g, '&quot;') + '">' +
      '<div class="card-hd"><h2>' + t.name + '</h2><span class="tag">' + t.cat + '</span></div>' +
      '<p class="desc">' + t.desc + '</p>' +
      '<div class="body">' + t.html + '</div>' +
      '</section>';
  }).join('');
  const cards = $$('.card', grid);
  TOOLS.forEach((t, i) => { try { t.init(cards[i]); } catch (e) { console.error(t.id, e); } });
})();

function buildCats() {
  const cs = ['全部'].concat(CAT_ORDER.filter(c => TOOLS.some(t => t.cat === c)));
  if (cs.indexOf(activeCat) < 0) activeCat = '全部';
  catsEl.innerHTML = cs.map(c =>
    '<button class="chip' + (c === activeCat ? ' on' : '') + '" data-cat="' + c + '">' + c + '</button>'
  ).join('');
}
function filter() {
  let n = 0;
  $$('.card', grid).forEach(c => {
    const okCat = activeCat === '全部' || c.dataset.cat === activeCat;
    const okQ = !query || c.dataset.kw.indexOf(query) > -1;
    const show = okCat && okQ;
    c.style.display = show ? '' : 'none';
    if (show) n++;
  });
  let empty = $('#empty');
  if (n === 0) {
    if (!empty) {
      const d = document.createElement('div');
      d.id = 'empty';
      d.style.cssText = 'grid-column:1/-1;text-align:center;padding:60px 0;color:var(--muted);font-size:13px';
      grid.appendChild(d);
    }
    $('#empty').textContent = '没找到匹配的工具，换个关键词试试';
  } else if (empty) empty.remove();
  $('#count').textContent = '共 ' + TOOLS.length +
    ' 个工具 · 全部在你的浏览器里本地完成，文件不上传、不保存';
}
buildCats();
filter();
catsEl.addEventListener('click', e => {
  const b = e.target.closest('.chip');
  if (!b) return;
  activeCat = b.dataset.cat;
  buildCats();
  filter();
});
searchEl.addEventListener('input', () => {
  query = searchEl.value.trim().toLowerCase();
  filter();
});

/* ---------- 主题 ---------- */
const root = document.documentElement;
try {
  const saved = localStorage.getItem('tb-theme');
  if (saved) root.setAttribute('data-theme', saved);
} catch (e) {}
$('#themeBtn').onclick = () => {
  const cur = root.getAttribute('data-theme') ||
    (window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');
  const next = cur === 'dark' ? 'light' : 'dark';
  root.setAttribute('data-theme', next);
  try { localStorage.setItem('tb-theme', next); } catch (e) {}
};

/* ---------- 快捷键 ---------- */
document.addEventListener('keydown', e => {
  const tag = (e.target.tagName || '').toLowerCase();
  const typing = tag === 'input' || tag === 'textarea' || tag === 'select';
  if (e.key === '/' && !typing) {
    e.preventDefault();
    searchEl.focus();
    searchEl.select();
  }
  if (e.key === 'Escape' && document.activeElement === searchEl) {
    searchEl.value = '';
    query = '';
    filter();
    searchEl.blur();
  }
});

})();
