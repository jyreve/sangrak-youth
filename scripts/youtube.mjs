// 교회 유튜브 채널의 공개 피드를 읽어 videos.json을 새로 쓴다. 바뀐 것이 없으면 그대로 둔다.
import { readFile, writeFile } from 'node:fs/promises';
const FEED = process.env.FEED || 'https://www.youtube.com/feeds/videos.xml?channel_id=UCDQU0LtPfwc3V0E5SW__w6Q';
const un = s => s.replace(/&(lt|gt|quot|apos|#39);/g, (_, k) => ({ lt: '<', gt: '>', quot: '"', apos: "'", '#39': "'" })[k]).replace(/&amp;/g, '&');
let xml = '';
for (let i = 0; i < 4 && !xml; i++) {
  try { const r = await fetch(FEED); if (r.ok) xml = await r.text(); else console.log('피드 응답', r.status); } catch (e) { console.log(e.message); }
  if (!xml) await new Promise(r => setTimeout(r, 5000 * (i + 1)));
}
const videos = [...xml.matchAll(/<entry>([\s\S]*?)<\/entry>/g)].map(([, e]) => ({
  vid: e.match(/<yt:videoId>([\w-]{11})</)?.[1], title: un(e.match(/<title>([\s\S]*?)<\/title>/)?.[1] || ''), at: Date.parse(e.match(/<published>([^<]+)</)?.[1])
})).filter(v => v.vid && v.title && v.at).sort((a, b) => b.at - a.at);
if (!videos.length) { console.log('새 목록을 읽지 못해 예전 목록을 그대로 둡니다.'); process.exit(0); }
const old = JSON.parse(await readFile('videos.json', 'utf8').catch(() => '{"videos":[]}')).videos;
const next = [...videos, ...old.filter(o => o.at < videos.at(-1).at)].slice(0, 40);
const out = '{"videos":[\n' + next.map(v => JSON.stringify(v)).join(',\n') + '\n]}\n';
if (out === await readFile('videos.json', 'utf8').catch(() => '')) console.log('바뀐 영상이 없습니다.');
else { await writeFile('videos.json', out); console.log('최신 영상:', next[0].title); }
