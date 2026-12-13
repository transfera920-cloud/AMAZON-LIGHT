import fs from 'fs';import path from 'path';
const p=path.resolve('dist/chapter25/index.html');let html=fs.readFileSync(p,'utf-8');
const extra=`<section><h1>登山時間與光線風險管理教案</h1><h2>領隊現場</h2><p>不為了搶時間刻意提早起登，盡量不摸早黑，不犧牲睡眠。摸早黑不一定比摸晚黑安全，優先避免兩者。睡眠不足看精神反應步態。夜間行進前導壓隊通訊清點。頭燈備獨立備援，電池低溫保護。</p><h2>常見問題</h2><h3>登山一定要凌晨起登嗎？</h3><p>不一定，依路線地形日照與隊伍能力決定。</p><h3>摸早黑與摸晚黑哪個危險？</h3><p>各有風險，優先避免兩者，複雜地形白天通過。</p><h3>最晚幾點折返？</h3><p>出發前設定折返時間，不因接近目標延誤撤退。</p><h2>作者</h2><p>林裕彥，亞馬遜國家山岳協會領隊，超過 10 年帶隊經驗，持山域嚮導專業人員證書（編號 114TG040046）、紅十字會 BLS、WAFA（編號 WAFA115026）。</p></section>`;
html=html.replace('<div id="root">','<div id="root">'+extra);fs.writeFileSync(p,html);console.log('prerendered');
