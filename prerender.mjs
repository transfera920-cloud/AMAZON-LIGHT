import fs from 'node:fs';
import { build } from 'esbuild';

const faqs = JSON.parse(fs.readFileSync('src/data/faqs.json', 'utf-8'));

const KEY_SENTENCES = [
  '登山摸黑要注意什麼',
  '夜間登山安全嗎',
  '登山頭燈怎麼選',
  '攻頂幾點出發',
  '日落前下山',
  '日落前下山來不及怎麼辦',
  '不為了搶時間刻意提早起登',
  '盡量不摸早黑',
  '不犧牲睡眠',
  '摸早黑不一定比摸晚黑安全',
  '頭燈備獨立備援',
  '電池低溫保護',
  '戴手套可操作',
  '依路線、日照與隊伍反推',
  '設定折返時間',
  '沒有固定時間',
];

function fail(message) {
  throw new Error(`[prerender guard] ${message}`);
}

if (!Array.isArray(faqs) || faqs.length !== 11) {
  fail(`FAQ 必須恰為 11 題，目前 ${Array.isArray(faqs) ? faqs.length : '非陣列'}`);
}
const questions = faqs.map((f) => f.question);
if (new Set(questions).size !== questions.length) fail('FAQ 題目重複');
for (const faq of faqs) {
  if (!faq.question || !faq.answer) fail('FAQ 有空題目或空答案');
}

const out = './.prerender/server.mjs';
await build({
  entryPoints: ['src/entry-server.tsx'],
  bundle: true, platform: 'node', format: 'esm', jsx: 'automatic', outfile: out,
  define: { 'import.meta.env.BASE_URL': '"/chapter25/"', 'process.env.NODE_ENV': '"production"' },
  banner: { js: "import { createRequire } from 'node:module'; const require = createRequire(import.meta.url);" },
});
const { render } = await import(out);
const file = 'dist/chapter25/index.html';
let html = fs.readFileSync(file, 'utf-8');
const marker = '<div id="root"></div>';
if (!html.includes(marker)) fail('#root not found');
const rendered = render();
html = html.replace(marker, () => `<div id="root">${rendered}</div>`);

// FAQPage schema 從同一份 faqs.json 產生注入（index.html 不再硬寫）
if (html.includes('FAQPage')) fail('注入前已存在 FAQPage（index.html 硬寫未移除？）');
const faqSchema = {
  '@context': 'https://schema.org',
  '@type': 'FAQPage',
  '@id': 'https://amazon-hike.com/chapter25/#faq',
  mainEntity: faqs.map((faq) => ({
    '@type': 'Question',
    name: faq.question,
    acceptedAnswer: { '@type': 'Answer', text: faq.answer },
  })),
};
const faqScript = `<script type="application/ld+json">\n${JSON.stringify(faqSchema, null, 2)}\n</script>\n  </head>`;
if (!html.includes('</head>')) fail('</head> not found');
html = html.replace('</head>', () => faqScript);

// ---- 防呆驗證（任一不過，建置失敗）----
for (const sentence of KEY_SENTENCES) {
  if (!rendered.includes(sentence)) fail(`可見內文缺關鍵句：${sentence}`);
}
const faqPageCount = (html.match(/"@type":\s*"FAQPage"/g) || []).length;
if (faqPageCount !== 1) fail(`FAQPage 必須恰 1 處，目前 ${faqPageCount}`);
const schemaText = JSON.stringify(faqSchema);
for (const faq of faqs) {
  if (!rendered.includes(faq.question)) fail(`可見 FAQ 缺題目：${faq.question}`);
  if (!rendered.includes(faq.answer)) fail(`可見 FAQ 缺答案：${faq.question}`);
  if (!schemaText.includes(faq.question)) fail(`schema 缺題目：${faq.question}`);
  if (!schemaText.includes(faq.answer)) fail(`schema 缺答案：${faq.question}`);
}
const faqHeadingCount = (rendered.match(/常見問題/g) || []).length;
if (faqHeadingCount !== 1) fail(`常見問題必須恰 1 處，目前 ${faqHeadingCount}`);
if (/(?:src|href)="\/(?!chapter25\/)assets\//.test(html) || html.includes('"/assets/') || html.includes("'/assets/")) {
  fail('發現根目錄 /assets/ 引用，必須為 /chapter25/assets/');
}
const assetRefs = [...html.matchAll(/(?:src|href)="([^"]*assets\/[^"]*)"/g)].map((m) => m[1]);
if (assetRefs.length === 0) fail('找不到任何 assets 引用');
for (const ref of assetRefs) {
  if (!ref.startsWith('/chapter25/assets/')) fail(`assets 引用不在 /chapter25/assets/：${ref}`);
  const assetPath = `dist/chapter25/assets/${ref.slice('/chapter25/assets/'.length)}`;
  if (!fs.existsSync(assetPath)) fail(`assets 檔案不存在：${assetPath}`);
}
if (!html.includes('<title>登山時間與光線風險管理教案｜')) fail('title 未以第一名詞打頭');
if (!html.includes('"dateModified": "2026-12-25"')) fail('dateModified 不是 2026-12-25');
if (!rendered.includes('2026-12-25')) fail('可見更新日期不是 2026-12-25');

fs.writeFileSync(file, html);
fs.rmSync('./.prerender', { recursive: true, force: true });
console.log('prerendered', file, `| FAQ ${faqs.length} 題 | FAQPage ${faqPageCount} 處 | assets ${assetRefs.join(', ')}`);
