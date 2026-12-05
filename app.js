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

/* ============================================================
   以下为联网区工具：数据来自公开接口，需要网络
   ============================================================ */

/* ---------- 22. 天气 ---------- */
{
  id: 'weather', region: 'net', cat: '生活', name: '天气',
  desc: '实时天气和未来 5 天，Open-Meteo 公开接口，免密钥',
  kw: '天气 气温 下雨 预报 weather 城市 温度 穿衣 冷空气',
  html: `
    <div class="row tight">
      <input data-k="city" type="text" class="grow" placeholder="城市名，如 杭州、广州、成都">
      <button class="btn primary mini" data-a="go">查询</button>
    </div>
    <div class="msg" data-k="msg">输入城市名后点查询</div>
    <div data-k="now"></div>
    <div class="wx-days" data-k="days" style="display:none"></div>`,
  init(el) {
    const city = $('[data-k="city"]', el), msg = $('[data-k="msg"]', el),
      nowBox = $('[data-k="now"]', el), daysBox = $('[data-k="days"]', el);
    const WMO = {
      0: ['晴', '☀️'], 1: ['晴间少云', '🌤'], 2: ['多云', '⛅'], 3: ['阴', '☁️'],
      45: ['有雾', '🌫'], 48: ['雾凇', '🌫'],
      51: ['小毛毛雨', '🌦'], 53: ['毛毛雨', '🌦'], 55: ['大毛毛雨', '🌦'],
      56: ['冻毛毛雨', '🌧'], 57: ['强冻毛毛雨', '🌧'],
      61: ['小雨', '🌦'], 63: ['中雨', '🌧'], 65: ['大雨', '🌧'],
      66: ['冻雨', '🌧'], 67: ['强冻雨', '🌧'],
      71: ['小雪', '🌨'], 73: ['中雪', '🌨'], 75: ['大雪', '❄️'], 77: ['雪粒', '❄️'],
      80: ['小阵雨', '🌦'], 81: ['阵雨', '🌧'], 82: ['强阵雨', '⛈'],
      85: ['小阵雪', '🌨'], 86: ['大阵雪', '❄️'],
      95: ['雷阵雨', '⛈'], 96: ['雷阵雨伴冰雹', '⛈'], 99: ['强雷雨伴冰雹', '⛈']
    };
    async function go() {
      const q = city.value.trim();
      if (!q) { msg.className = 'msg'; msg.textContent = '先输入城市名'; return; }
      msg.className = 'msg'; msg.textContent = '查询中…';
      nowBox.innerHTML = ''; daysBox.style.display = 'none';
      try {
        const g = await getJSON('https://geocoding-api.open-meteo.com/v1/search?name=' +
          encodeURIComponent(q) + '&count=1&language=zh&format=json');
        if (!g.results || !g.results.length) throw new Error('没找到这个城市，换个写法试试');
        const p = g.results[0];
        const w = await getJSON('https://api.open-meteo.com/v1/forecast?latitude=' + p.latitude +
          '&longitude=' + p.longitude +
          '&current=temperature_2m,relative_humidity_2m,apparent_temperature,weather_code,wind_speed_10m' +
          '&daily=weather_code,temperature_2m_max,temperature_2m_min&timezone=auto&forecast_days=5');
        const cur = w.current;
        const code = WMO[cur.weather_code] || ['未知天气', '❓'];
        nowBox.innerHTML =
          '<div class="wx-now"><div class="wx-temp">' + Math.round(cur.temperature_2m) + '<small>°C</small></div>' +
          '<div class="wx-txt"><b>' + esc(p.name) + (p.admin1 ? ' · ' + esc(p.admin1) : '') + '</b>' +
          '<span>' + code[1] + ' ' + code[0] + '</span>' +
          '<span>体感 ' + Math.round(cur.apparent_temperature) + '° · 湿度 ' + cur.relative_humidity_2m +
          '% · 风 ' + Math.round(cur.wind_speed_10m) + ' km/h</span></div></div>';
        const WD = '日一二三四五六';
        daysBox.style.display = '';
        daysBox.innerHTML = w.daily.time.map((d, i) => {
          const c = WMO[w.daily.weather_code[i]] || ['', '❓'];
          const day = new Date(d + 'T00:00:00');
          const label = i === 0 ? '今天' : '周' + WD[day.getDay()];
          return '<div class="wx-day"><span>' + label + '</span><em>' + c[1] + '</em>' +
            '<b>' + Math.round(w.daily.temperature_2m_max[i]) + '°</b>' +
            '<span>' + Math.round(w.daily.temperature_2m_min[i]) + '°</span></div>';
        }).join('');
        msg.textContent = '';
      } catch (e) {
        msg.className = 'msg err';
        msg.textContent = '✗ ' + (e.message || '请求失败') + '　（这个工具需要联网）';
      }
    }
    $('[data-a="go"]', el).onclick = go;
    city.addEventListener('keydown', e => { if (e.key === 'Enter') go(); });
  }
},

/* ---------- 23. 汇率换算 ---------- */
{
  id: 'fx', region: 'net', cat: '换算', name: '汇率换算',
  desc: '实时汇率，数据来自 currency-api（每日更新），支持 20 种常用币种',
  kw: '汇率 换算 美元 港币 日元 欧元 换汇 外币 currency',
  html: `
    <div class="row tight">
      <input data-k="amt" type="number" value="100" class="grow" title="金额">
      <select data-k="from" style="width:104px"></select>
      <button class="btn mini" data-a="swap">⇄</button>
      <select data-k="to" style="width:104px"></select>
    </div>
    <div class="out big" data-k="out" style="border:0;background:transparent;padding:0">—</div>
    <div class="row tight">
      <button class="btn primary mini" data-a="go">换算</button>
      <button class="btn mini" data-a="copy">复制</button>
      <span class="hint grow" data-k="date"></span>
    </div>`,
  init(el) {
    const CCY = [
      ['CNY', '人民币'], ['USD', '美元'], ['HKD', '港币'], ['EUR', '欧元'], ['JPY', '日元'],
      ['GBP', '英镑'], ['KRW', '韩元'], ['TWD', '新台币'], ['MOP', '澳门元'], ['SGD', '新加坡元'],
      ['THB', '泰铢'], ['MYR', '林吉特'], ['AUD', '澳元'], ['CAD', '加元'], ['RUB', '卢布'],
      ['VND', '越南盾'], ['PHP', '比索'], ['AED', '迪拉姆'], ['CHF', '瑞郎'], ['NZD', '新西兰元']
    ];
    const amt = $('[data-k="amt"]', el), fromSel = $('[data-k="from"]', el),
      toSel = $('[data-k="to"]', el), out = $('[data-k="out"]', el),
      dateEl = $('[data-k="date"]', el), msgEl = document.createElement('div');
    msgEl.className = 'msg';
    out.parentNode.insertBefore(msgEl, out);
    const opts = CCY.map(c => '<option value="' + c[0] + '">' + c[0] + ' ' + c[1] + '</option>').join('');
    fromSel.innerHTML = opts; toSel.innerHTML = opts;
    fromSel.value = 'CNY'; toSel.value = 'USD';
    let rates = null, rateDate = '';
    const fmt = v => {
      if (!isFinite(v)) return '—';
      const a = Math.abs(v);
      if (a !== 0 && a < 0.01) return v.toPrecision(4);
      if (a < 1) return v.toFixed(4);
      if (a < 1000) return v.toFixed(2);
      return v.toLocaleString('zh-CN', { maximumFractionDigits: 2 });
    };
    async function load() {
      msgEl.className = 'msg'; msgEl.textContent = '获取汇率…';
      try {
        const d = await getJSON('https://cdn.jsdelivr.net/npm/@fawazahmed0/currency-api@latest/v1/currencies/cny.json');
        rates = d.cny; rateDate = d.date;
        dateEl.textContent = '数据日期 ' + d.date;
        msgEl.textContent = '';
        calc();
      } catch (e) {
        msgEl.className = 'msg err';
        msgEl.textContent = '✗ ' + (e.message || '请求失败') + '　（需要联网，汇率来自 jsDelivr）';
      }
    }
    function calc() {
      if (!rates) return;
      const a = parseFloat(amt.value);
      if (!isFinite(a)) { out.textContent = '—'; return; }
      const f = fromSel.value, t = toSel.value;
      const rf = f === 'CNY' ? 1 : rates[f.toLowerCase()];
      const rt = t === 'CNY' ? 1 : rates[t.toLowerCase()];
      if (!rf || !rt) { out.textContent = '暂无该币种'; return; }
      out.textContent = fmt(a / rf * rt) + ' ' + t;
    }
    $('[data-a="go"]', el).onclick = () => { if (rates) calc(); else load(); };
    $('[data-a="swap"]', el).onclick = () => {
      const f = fromSel.value; fromSel.value = toSel.value; toSel.value = f;
      calc();
    };
    $('[data-a="copy"]', el).onclick = () => copyText(out.textContent);
    amt.addEventListener('input', calc);
    fromSel.addEventListener('change', calc);
    toSel.addEventListener('change', calc);
    load();
  }
},

/* ---------- 24. 翻译 ---------- */
{
  id: 'translate', region: 'net', cat: '文本', name: '翻译',
  desc: '中英日韩互译，走 MyMemory 公共接口，长文自动分段',
  kw: '翻译 中英 英文 日文 韩文 translate 外文 论文',
  html: `
    <textarea data-k="src" rows="3" placeholder="输入要翻译的内容"></textarea>
    <div class="row tight">
      <select data-k="dir" class="grow">
        <option value="zh-CN|en">中文 → 英文</option>
        <option value="en|zh-CN">英文 → 中文</option>
        <option value="zh-CN|ja">中文 → 日文</option>
        <option value="zh-CN|ko">中文 → 韩文</option>
        <option value="en|ja">英文 → 日文</option>
      </select>
      <button class="btn primary mini" data-a="go">翻译</button>
      <button class="btn mini" data-a="copy">复制</button>
    </div>
    <textarea data-k="dst" rows="3" readonly placeholder="译文"></textarea>
    <div class="msg" data-k="msg">MyMemory 每天有免费额度，超了要等第二天</div>`,
  init(el) {
    const src = $('[data-k="src"]', el), dst = $('[data-k="dst"]', el),
      dir = $('[data-k="dir"]', el), msg = $('[data-k="msg"]', el);
    function split(t, max) {
      const segs = [];
      let cur = '';
      for (const ch of t) {
        cur += ch;
        if (/[。！？!?；;\n]/.test(ch) && cur.length >= max * 0.5) { segs.push(cur); cur = ''; }
        else if (cur.length >= max) { segs.push(cur); cur = ''; }
      }
      if (cur) segs.push(cur);
      return segs;
    }
    function unesc(s) {
      const d = document.createElement('textarea');
      d.innerHTML = s;
      return d.value;
    }
    async function go() {
      const text = src.value.trim();
      if (!text) { msg.className = 'msg'; msg.textContent = '先输入要翻译的内容'; return; }
      if (text.length > 2000) { msg.className = 'msg err'; msg.textContent = '内容太长，请控制在 2000 字符以内'; return; }
      msg.className = 'msg'; msg.textContent = '翻译中…';
      dst.value = '';
      try {
        const segs = split(text, 120);
        const res = [];
        for (const s of segs) {
          const d = await getJSON('https://api.mymemory.translated.net/get?q=' +
            encodeURIComponent(s) + '&langpair=' + encodeURIComponent(dir.value));
          if (d.responseStatus !== 200) throw new Error(d.responseDetails || '接口返回异常');
          res.push(unesc(d.responseData.translatedText));
        }
        dst.value = res.join('');
        msg.className = 'msg ok';
        msg.textContent = '✓ 完成 · 分 ' + segs.length + ' 段发送';
      } catch (e) {
        msg.className = 'msg err';
        msg.textContent = '✗ ' + (e.message || '请求失败') + '　（需要联网，或今日免费额度已用完）';
      }
    }
    $('[data-a="go"]', el).onclick = go;
    $('[data-a="copy"]', el).onclick = () => copyText(dst.value);
    src.addEventListener('keydown', e => {
      if (e.key === 'Enter' && (e.ctrlKey || e.metaKey)) { e.preventDefault(); go(); }
    });
  }
},

/* ---------- 25. 我的 IP ---------- */
{
  id: 'myip', region: 'net', cat: '网络', name: '我的 IP',
  desc: '查公网 IP、归属地和运营商，排查网络问题用',
  kw: 'ip 公网 地址 归属地 运营商 网络 出口 ipip',
  html: `
    <div class="row tight">
      <button class="btn primary mini" data-a="go">查询我的 IP</button>
      <button class="btn mini" data-a="copy">复制 IP</button>
      <span class="hint grow" data-k="msg">数据来自 ipip.net</span>
    </div>
    <div data-k="res"></div>`,
  init(el) {
    const res = $('[data-k="res"]', el), msg = $('[data-k="msg"]', el);
    let ip = '';
    const kv = (k, v) => '<div class="kv"><span>' + k + '</span><span>' + esc(v) + '</span></div>';
    async function go() {
      msg.className = 'hint'; msg.textContent = '查询中…';
      try {
        const d = await getJSON('https://myip.ipip.net/json');
        if (d.ret !== 'ok') throw new Error('接口返回异常');
        const loc = (d.data.location || []).filter(x => x);
        ip = d.data.ip;
        res.innerHTML = kv('公网 IP', ip) + kv('归属地', loc.join(' / '));
        msg.textContent = '';
      } catch (e) {
        msg.className = 'hint';
        msg.textContent = '✗ ' + (e.message || '请求失败') + '（需要联网）';
        res.innerHTML = '';
      }
    }
    $('[data-a="go"]', el).onclick = go;
    $('[data-a="copy"]', el).onclick = () => copyText(ip);
  }
},

/* ---------- 26. 节假日 ---------- */
{
  id: 'holiday', region: 'net', cat: '生活', name: '节假日查询',
  desc: '查某天是工作日、周末还是法定节假日，含调休与加班工资倍数',
  kw: '节假日 放假 调休 工作日 周末 加班 中秋 国庆 春节 元旦',
  html: `
    <div class="row tight">
      <input data-k="d" type="date" class="grow">
      <button class="btn primary mini" data-a="go">查询</button>
    </div>
    <div data-k="res"></div>
    <div class="hint">数据来自 timor.tech，支持 2018 年以后的日期</div>`,
  init(el) {
    const dEl = $('[data-k="d"]', el), res = $('[data-k="res"]', el);
    const now = new Date();
    dEl.value = now.getFullYear() + '-' + pad2(now.getMonth() + 1) + '-' + pad2(now.getDate());
    const WD = '日一二三四五六';
    const kv = (k, v, hi) => '<div class="kv"><span>' + k + '</span><span' +
      (hi ? ' style="color:var(--accent);font-weight:600"' : '') + '>' + esc(v) + '</span></div>';
    async function go() {
      const v = dEl.value;
      if (!v) { res.innerHTML = '<div class="msg err">先选一个日期</div>'; return; }
      res.innerHTML = '<div class="msg">查询中…</div>';
      try {
        const d = await getJSON('https://timor.tech/api/holiday/info/' + v);
        if (d.code !== 0) throw new Error(d.msg || '没有这一天的数据');
        const t = d.type || {}, h = d.holiday;
        const day = new Date(v + 'T00:00:00');
        let kind, note = '';
        if (t.type === 2) { kind = '法定节假日'; note = (h && h.name) || t.name || ''; }
        else if (t.type === 3) { kind = '调休上班'; note = '周末要补班'; }
        else if (t.type === 1) { kind = '周末休息'; }
        else { kind = '工作日'; }
        let html = kv('日期', v + ' 周' + WD[day.getDay()]) + kv('性质', kind + (note ? ' · ' + note : ''), true);
        if (h && h.wage) {
          html += kv('加班工资', h.wage === 3 ? '3 倍（法定节假日）' : h.wage === 2 ? '2 倍（休息日）' : '1 倍');
        }
        res.innerHTML = html;
      } catch (e) {
        res.innerHTML = '<div class="msg err">✗ ' + esc(e.message || '请求失败') + '（需要联网）</div>';
      }
    }
    $('[data-a="go"]', el).onclick = go;
    dEl.addEventListener('change', go);
    go();
  }
}
];

/* ---------- 联网请求（联网区工具共用） ---------- */
function getJSON(url, timeout) {
  const ctl = new AbortController();
  const timer = setTimeout(() => ctl.abort(), timeout || 9000);
  return fetch(url, { signal: ctl.signal, cache: 'no-store' })
    .then(r => {
      if (!r.ok) throw new Error('接口返回 ' + r.status);
      return r.json();
    })
    .then(d => { clearTimeout(timer); return d; })
    .catch(e => {
      clearTimeout(timer);
      if (e.name === 'AbortError') throw new Error('请求超时');
      if (/Failed to fetch|NetworkError|load failed/i.test(e.message)) throw new Error('网络不通');
      throw e;
    });
}

/* ============================================================
   渲染
   ============================================================ */
const grid = $('#grid'), catsEl = $('#cats'), searchEl = $('#search');
let activeCat = '全部', query = '', region = 'local';

(function render() {
  grid.innerHTML = TOOLS.map(t => {
    const kw = (t.name + ' ' + t.desc + ' ' + t.cat + ' ' + (t.kw || '')).toLowerCase();
    return '<section class="card" data-cat="' + t.cat + '" data-region="' + (t.region || 'local') +
      '" data-kw="' + kw.replace(/"/g, '&quot;') + '">' +
      '<div class="card-hd"><h2>' + t.name + '</h2><span class="tag">' + t.cat + '</span></div>' +
      '<p class="desc">' + t.desc + '</p>' +
      '<div class="body">' + t.html + '</div>' +
      '</section>';
  }).join('');
  const cards = $$('.card', grid);
  TOOLS.forEach((t, i) => { try { t.init(cards[i]); } catch (e) { console.error(t.id, e); } });
})();

function buildTabs() {
  const counts = { local: 0, net: 0 };
  TOOLS.forEach(t => { counts[t.region || 'local']++; });
  const defs = [['local', '离线工具'], ['net', '联网工具']];
  $('#tabs').innerHTML = defs.map(d =>
    '<button class="tab' + (d[0] === region ? ' on' : '') + '" data-region="' + d[0] + '">' +
    '<b>' + d[1] + '</b><span>' + counts[d[0]] + '</span></button>'
  ).join('');
}

function buildCats() {
  const pool = TOOLS.filter(t => (t.region || 'local') === region);
  const cs = ['全部'].concat(Array.from(new Set(pool.map(t => t.cat))));
  if (cs.indexOf(activeCat) < 0) activeCat = '全部';
  catsEl.innerHTML = cs.map(c =>
    '<button class="chip' + (c === activeCat ? ' on' : '') + '" data-cat="' + c + '">' + c + '</button>'
  ).join('');
}
function filter() {
  let n = 0;
  $$('.card', grid).forEach(c => {
    const okReg = (c.dataset.region || 'local') === region;
    const okCat = activeCat === '全部' || c.dataset.cat === activeCat;
    const okQ = !query || c.dataset.kw.indexOf(query) > -1;
    const show = okReg && okCat && okQ;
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
    $('#empty').textContent = region === 'net'
      ? '联网区没有匹配的工具。这批工具需要联网，断网时只能查看界面'
      : '没找到匹配的工具，换个关键词试试';
  } else if (empty) empty.remove();
  $('#count').textContent = region === 'net'
    ? '联网工具 · 数据来自公开接口，结果仅供参考'
    : '共 ' + TOOLS.filter(t => (t.region || 'local') === 'local').length +
      ' 个离线工具 · 所有计算只在本机完成，不上传任何数据';
}
buildTabs();
buildCats();
filter();
$('#tabs').addEventListener('click', e => {
  const b = e.target.closest('.tab');
  if (!b) return;
  region = b.dataset.region;
  activeCat = '全部';
  buildTabs();
  buildCats();
  filter();
  window.scrollTo({ top: 0, behavior: 'smooth' });
});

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
