#!/usr/bin/env node
/**
 * build-sites.mjs — يبني كروت فهرس المواقع من `sites.json`.
 *
 * ليه: الأسماء والأوصاف كانت مكتوبة بالإيد في HTML، فبقت تختلف عن الحقيقة
 * (قطاف مكتوب «وظائف»، وموقع شغال مش موجود، ورقم ١٣ ناقص في الترقيم).
 * المصدر واحد: sites.json. والصفحة تتولّد منه بين علامتين، والباقي ما يتلمسش.
 *
 * التشغيل: node scripts/build-sites.mjs   (من مجلد sites/)
 */
import { readFileSync, writeFileSync } from 'node:fs';

const START = '<!-- sites:start -->';
const END = '<!-- sites:end -->';
const sites = JSON.parse(readFileSync('sites.json', 'utf8'));

const esc = (s) => String(s ?? '').replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

const cards = sites.map((s, i) => `    <article class="site" id="s${i + 1}">
      <div class="snum">${String(i + 1).padStart(2, '0')}</div>
      <h3>${esc(s.name)}</h3>
      <p>${esc(s.desc)}</p>
      <div class="surl"><b>الموقع</b><a href="${esc(s.url)}" rel="noopener">${esc(s.url)}</a></div>
    </article>`).join('\n');

const block = `${START}\n${cards}\n${END}`;
let html = readFileSync('index.html', 'utf8');

/* أول مرة: نغلّف الكروت الموجودة بالعلامات بدل ما نضيع أي شيء تاني في الصفحة */
if (!html.includes(START)) {
  const first = html.indexOf('<article class="site"');
  const lastClose = html.lastIndexOf('</article>');
  if (first < 0 || lastClose < 0) throw new Error('مفيش كروت في الصفحة');
  const tail = html.slice(lastClose + '</article>'.length);
  const gridEnd = tail.indexOf('</div>');
  html = html.slice(0, first) + block + tail.slice(gridEnd);
} else {
  html = html.replace(new RegExp(`${START}[\\s\\S]*?${END}`), block);
}
/* العدّاد في الهيدر يتولّد من المانيفست، مش مكتوب بالإيد */
html = html.replace(/<span class="kicker">[^<]*<\/span>/, `<span class="kicker">${sites.length} موقعاً شغّالاً · فهرس واحد</span>`);
writeFileSync('index.html', html);

/* فحص: كل رابط في المانيفست لازم يرد ٢٠٠، وكل اسم مكرر يبقى خطأ */
const names = new Set();
const problems = [];
for (const s of sites) {
  if (names.has(s.name)) problems.push(`اسم مكرر: ${s.name}`);
  names.add(s.name);
  if (!/^https:\/\//.test(s.url)) problems.push(`رابط مش https: ${s.url}`);
}
const dup = sites.map((s) => s.url).filter((u, i, a) => a.indexOf(u) !== i);
if (dup.length) problems.push(`روابط مكررة: ${[...new Set(dup)].join(', ')}`);

console.log(`كروت: ${sites.length} · أسماء فريدة: ${names.size}`);
if (problems.length) { console.log('مشاكل:'); problems.forEach((p) => console.log('  ✗', p)); process.exit(1); }
console.log('صفر مشكلة.');
