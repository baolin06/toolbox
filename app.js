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
}
];

/* ============================================================
   渲染
   ============================================================ */
const grid = $('#grid'), catsEl = $('#cats'), searchEl = $('#search');
let activeCat = '全部', query = '';

(function render() {
  grid.innerHTML = TOOLS.map(t => {
    const kw = (t.name + ' ' + t.desc + ' ' + t.cat + ' ' + (t.kw || '')).toLowerCase();
    return '<section class="card" data-cat="' + t.cat + '" data-kw="' + kw.replace(/"/g, '&quot;') + '">' +
      '<div class="card-hd"><h2>' + t.name + '</h2><span class="tag">' + t.cat + '</span></div>' +
      '<p class="desc">' + t.desc + '</p>' +
      '<div class="body">' + t.html + '</div>' +
      '</section>';
  }).join('');
  const cards = $$('.card', grid);
  TOOLS.forEach((t, i) => { try { t.init(cards[i]); } catch (e) { console.error(t.id, e); } });
  $('#count').textContent = TOOLS.length;
})();

function buildCats() {
  const cs = ['全部'].concat(Array.from(new Set(TOOLS.map(t => t.cat))));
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
}
buildCats();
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
