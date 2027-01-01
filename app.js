{
const $ = s => document.querySelector(s), C = SITE.church;
const esc = s => String(s ?? '').replace(/[&<>"']/g, c => '&#' + c.charCodeAt(0) + ';');
const pad = n => String(n).padStart(2, '0'), ymd = d => d.getFullYear() + '-' + pad(d.getMonth() + 1) + '-' + pad(d.getDate());
const today = () => ymd(new Date()), day = s => { const [y, m, d] = s.split('-').map(Number); return new Date(y, m - 1, d); };
const WD = '일월화수목금토', md = s => { const d = day(s); return `${d.getMonth() + 1}월 ${d.getDate()}일`; }, mdw = s => md(s) + ` (${WD[day(s).getDay()]})`;
const ago = t => { const d = new Date(t), h = d.getHours(); return t < 1e6 ? '예시' : (ymd(d) === today() ? '' : md(ymd(d)) + ' ') + (h < 12 ? '오전 ' : '오후 ') + (h % 12 || 12) + ':' + pad(d.getMinutes()); };
const ls = { get: (k, d) => { try { return JSON.parse(localStorage.getItem(k)) ?? d; } catch (e) { return d; } }, set: (k, v) => { try { localStorage.setItem(k, JSON.stringify(v)); } catch (e) {} } };
let tt; const toast = m => { const t = $('#toast'); t.textContent = m; t.hidden = false; clearTimeout(tt); tt = setTimeout(() => t.hidden = true, 3000); };
const sunday = () => { const d = new Date(); if (d.getDay() === 0 && d.getHours() >= 13) d.setDate(d.getDate() + 1); d.setDate(d.getDate() + (7 - d.getDay()) % 7); return d; };
const isA = () => S.me?.role === 'admin', isT = () => isA() || S.me?.role === 'teacher';

const NAV = [['home', '처음'], ['worship', '예배'], ['word', '말씀'], ['sermon', '설교'], ['tube', '유튜브'], ['photos', '사진'], ['talk', '톡'], ['tree', '신앙나무'], ['give', '헌금'], ['pray', '기도'], ['calendar', '일정'], ['news', '공지']];
let S, view = '', offs = [], D = { feed: [], videos: [], members: [], mine: [], mineOk: false, notices: [], sermons: [], events: [], settings: {}, verse: null };
const live = (c, o, f) => offs.push(S.on(c, o, f));

/* ── 공통 조각 ── */
const head = (t, p) => `<section class="head"><div class="in"><h1>${t}</h1><p>${p}</p></div></section>`;
const gate = t => `<div class="gate"><h2>${t}</h2><p>${S.pend ? `${esc(S.pend)}님, 선생님이 승인하면 바로 열려요.` : '처음 한 번만 이름으로 가입을 신청해 주세요. 선생님이 승인하면 볼 수 있어요.'}</p>${S.pend ? '' : '<button class="btn" data-login>가입 신청</button>'}</div>`;
const sermons = () => [...D.sermons, ...SITE.sermons.filter(a => !D.sermons.some(b => b.id === a.id))].filter(s => isT() || !s.hold || s.date <= today()).sort((a, b) => a.date < b.date ? 1 : -1);
const reel = (s, i) => `<button class="rc r${i % 4}" data-sermon="${esc(s.id)}" aria-label="${esc(s.title)} 재생">${s.cover ? `<img src="${esc(s.cover)}" alt="" loading="lazy">` : `<b>${esc(s.title)}</b><i><span><em>${day(s.date).getMonth() + 1}.${day(s.date).getDate()}</em>${esc(s.ref)}</span><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M6 3l15 9-15 9z"/></svg></i>`}</button>`;
const reelCap = (s, i) => `<div class="cap">${reel(s, i)}<h3>${esc(s.title)}</h3><p class="dim">${mdw(s.date)}${s.hold && s.date > today() ? ' 공개 예정' : ''}, ${esc(s.ref)}</p><div class="row"><button class="tag" data-share="${esc(s.id)}">톡에서 나누기</button>${isT() && D.sermons.some(x => x.id === s.id) ? `<button class="tag" data-del="sermons/${esc(s.id)}">지우기</button>` : ''}</div></div>`;
const Y = SITE.youtube, PLAY = '<svg viewBox="0 0 68 48" aria-hidden="true"><path d="M58 3C50 1 18 1 10 3 4 4.500 1 10 1 24s3 19.500 9 21c8 2 40 2 48 0 6-1.500 9-7 9-21S64 4.500 58 3z"/><path d="M27 34V14l18 10z"/></svg>';
// 자동으로 가져온 최신 목록 → 선생님이 더한 영상 → 처음 담아 둔 영상 순서. 같은 영상은 한 번만
const videos = () => { const own = new Map(Y.videos.map(v => [v.vid, { ...v, img: `img/yt/${v.vid}.jpg` }])), seen = new Set(); return [...[...D.feed.map(v => ({ ...own.get(v.vid), ...v })), ...D.videos].sort((a, b) => b.at - a.at), ...own.values()].filter(v => !seen.has(v.vid) && seen.add(v.vid)); };
async function pullVideos() { try { const r = await fetch(Y.feed, { cache: 'no-cache' }), l = (await r.json()).videos.filter(v => /^[\w-]{11}$/.test(v.vid)); if (JSON.stringify(l) !== JSON.stringify(D.feed)) { D.feed = l; if (['home', 'tube'].includes(view)) route(1); } } catch (e) { console.info('영상 목록을 새로 읽지 못했어요.'); } }
const ytHead = () => `<div class="yh"><img src="img/yt/channel.jpg" alt=""><div><h2>${Y.name}</h2><p class="dim">${Y.handle}</p></div><a class="btn" href="${Y.url}" target="_blank" rel="noopener"><svg viewBox="0 0 24 24" aria-hidden="true"><path d="M8 5v14l11-7z"/></svg>유튜브 채널 바로가기</a></div>`;
const ytGrid = n => `<div class="yt">${videos().slice(0, n).map(v => `<div><a href="https://www.youtube.com/watch?v=${esc(v.vid)}" target="_blank" rel="noopener" style="text-decoration:none"><div class="th">${PLAY}<img src="${esc(v.img || `https://i.ytimg.com/vi/${v.vid}/hqdefault.jpg`)}" alt="" loading="lazy">${v.len ? `<span>${esc(v.len)}</span>` : ''}</div><div class="mt"><img src="img/yt/channel.jpg" alt=""><div><h3>${esc(v.title)}</h3><p>${Y.name}<br>${esc(v.when || ymd(new Date(v.at)).replace(/(\d+)-0?(\d+)-0?(\d+)/, '$1년 $2월 $3일'))}</p></div></div></a>${v.id && isT() ? `<button class="tag" style="margin-top:8px" data-del="videos/${esc(v.id)}">지우기</button>` : ''}</div>`).join('')}</div>`;
const evOn = k => D.events.filter(e => e.date <= k && (e.end || e.date) >= k);
const evRows = l => l.map(e => `<li class="ev"><span class="d">${day(e.date).getMonth() + 1}.${day(e.date).getDate()}</span><div><b>${esc(e.title)}</b><div class="dim">${WD[day(e.date).getDay()]}요일${e.end ? `부터 ${mdw(e.end)}까지` : ''} ${esc([e.time, e.place].filter(Boolean).join(', '))}</div></div>${isT() && e.id ? `<span class="row"><button class="tag" data-evedit="${e.id}">고치기</button><button class="tag" data-del="events/${e.id}">지우기</button></span>` : isT() && e.fri ? `<button class="tag" data-skip="${e.date}">이날은 쉬기</button>` : ''}</li>`).join('');
const upcoming = () => { const s = sunday(), w = { date: ymd(s), title: '주일 중고등부 예배', time: '11시', place: '2층 중고등부실' }; const f = new Date(); f.setDate(f.getDate() + (12 - f.getDay()) % 7 + (f.getDay() === 5 && f.getHours() >= 21 ? 7 : 0)); while (noFri(ymd(f))) f.setDate(f.getDate() + 7); return [w, { date: ymd(f), ...FRI }, ...D.events.filter(e => (e.end || e.date) >= today())].sort((a, b) => a.date < b.date ? -1 : 1); };
const noFri = k => [...SITE.noFriday, ...(D.settings.skip || [])].includes(k);
const FRI = { fri: 1, title: '금요기도회', time: '저녁 7시 50분', place: '3층 본당' };
const NEWYEAR = { id: 'ny2027', title: '2027 새해 복 많이 받으세요', text: '2027 새해에도 예수님과 함께 행복한 시간 만들어가기', img: 'img/newyear.jpg', popup: true, until: '2027-01-10', at: 0 };
const HELLO = { id: 'hello', title: '주일에 만나요', text: `${C.when}, ${C.place}에서 예배해요.\n친구와 함께 와도 좋아요.`, popup: true, at: 0 };
const notices = () => [...D.notices, ...(today() <= NEWYEAR.until ? [NEWYEAR] : []), ...(D.notices.length || today() <= NEWYEAR.until ? [] : [HELLO])];
const verseOf = d => { const k = ymd(d), o = D.verses?.find(v => v.id === k); if (o) return [o.ref, o.text, o.easy || '']; const n = Math.round((new Date(d.getFullYear(), d.getMonth(), d.getDate()) - new Date(2027, 0, 1)) / 864e5); return VERSES[((n % VERSES.length) + VERSES.length) % VERSES.length]; };
const BK = {"창세기": "gen", "출애굽기": "exo", "여호수아": "jos", "시편": "psa", "잠언": "pro", "전도서": "ecc", "이사야": "isa", "예레미야": "jer", "예레미야애가": "lam", "스바냐": "zep", "마태복음": "mat", "요한복음": "jhn", "로마서": "rom", "고린도전서": "1co", "고린도후서": "2co", "갈라디아서": "gal", "에베소서": "eph", "빌립보서": "php", "골로새서": "col", "데살로니가전서": "1th", "디모데전서": "1ti", "히브리서": "heb", "야고보서": "jas", "베드로전서": "1pe", "요한일서": "1jn"};
const snv = r => { const m = /^(\S+) (\d+):\d+/.exec(r), b = m && BK[m[1]]; return b ? `https://www.bskorea.or.kr/bible/korbibReadpage.php?version=SAENEW&book=${b}&chap=${m[2]}` : ''; };   // 새번역은 저작권이 있어 싣지 않고 공식 사이트로 잇는다
const verseBlock = d => { const v = verseOf(d), sv = ls.get('kept', []).includes(v[0]); return `<div><blockquote>${esc(v[1])}</blockquote><p class="ref">${esc(v[0])}</p>${v[2] ? `<p class="ez">${esc(v[2])}</p>` : ''}${snv(v[0]) ? `<p class="snv"><a href="${snv(v[0])}" target="_blank" rel="noopener">새번역으로 읽기</a><span>대한성서공회 성경읽기, ${esc(v[0].split(' ').at(-1).replace(':', '장 '))}절</span></p>` : ''}<div class="row"><button class="btn" data-card="${ymd(d)}">말씀 카드 저장</button><button class="btn p" data-keep="${esc(v[0])}" aria-pressed="${sv}">${sv ? '담아 둔 말씀' : '담아 두기'}</button></div></div>`; };

/* ── 화면들 ── */
const V = {
  home() {
    const n = Math.round((new Date(sunday().toDateString()) - new Date(new Date().toDateString())) / 864e5), s = sermons();
    return `<section class="hero"><div class="stage">
<img class="hp1" src="img/cafe.jpg" alt="카페에 모여 포즈를 취한 중고등부 친구들과 선생님들"><img class="hp2" src="img/together.jpg" alt="중고등부실에 모여 앉아 브이를 하는 중고등부">
<h1><span class="h1a">상락</span> <span class="h1b">중고등부</span></h1>
<p class="lead"><b>${C.when}</b><br>${C.place}<br>${n ? `다음 예배까지 ${n}일` : '오늘은 예배하는 날'}</p>
</div></section>
<section class="band word"><div class="in"><p class="lb">오늘의 말씀<time>${mdw(today())}</time></p>${verseBlock(new Date())}</div></section>
<section class="band"><div class="in sm"><div class="tx"><h2>이번 주 설교</h2>${s[0] ? `<dl><dt style="font-size:22px;font-weight:700;letter-spacing:-.03em">${esc(s[0].title)}</dt><dd style="margin:0">${mdw(s[0].date)}<br>${esc(s[0].ref)}</dd></dl><div class="row"><button class="btn c" data-sermon="${esc(s[0].id)}">설교 보기</button><a class="btn p" href="#sermon">지난 설교</a></div>` : ''}</div>${s.slice(0, 2).map(reel).join('')}</div></section>
<section class="band" style="background:var(--paper)"><div class="in">${ytHead()}${ytGrid(4)}<p style="margin-top:28px"><a class="btn p" href="#tube">영상 더 보기</a></p></div></section>
<section class="band"><div class="in mz">
<img class="w" src="img/cake.jpg" alt="중고등부실에 둘러앉아 케이크를 만드는 친구들" loading="lazy">
<a class="cc k2" href="#worship"><h3>처음 와도<br>괜찮아요</h3><p>일요일 11시, 2층 중고등부실.<br>친구와 같이 와도 좋아요.</p></a>
<a class="cc k3" href="#talk"><h3>일요일이<br>아니어도</h3><p>톡에서 사진도 보내고<br>기도도 부탁해요.</p></a>
<img class="w" src="img/pew.jpg" alt="예배당에 나란히 앉은 친구들" loading="lazy">
<img class="w" src="img/uniform.jpg" alt="교복을 입고 나란히 앉은 친구들" loading="lazy">
<a class="po" href="#worship"><img src="img/friday.jpg" alt="금요기도회 포스터. 저녁 7시 50분, 3층 본당. 5G보다 빠른 은혜" loading="lazy"></a>
<a class="cc" href="#calendar"><h3>이번 달<br>생일은 누구?</h3><p>생일 나무에서 찾아보세요.</p></a>
<img class="w" src="img/together.jpg" alt="중고등부실에 모여 앉은 중고등부" loading="lazy">
<img class="ww" src="img/stage.jpg" alt="성탄 무대에서 노래하는 중고등부 여섯 명" loading="lazy">
</div><div class="in row" style="margin-top:20px"><button class="btn c" data-photo>사진 올리기</button><a class="btn p" href="#photos">사진첩 보기</a></div></section>
<section class="band tr" style="background:var(--paper)"><div class="in"><div class="tx"><h2>예배한 날만큼<br>자라는 신앙나무</h2><p style="font-size:18px;max-width:26em">주일에 홈페이지에 들어오면 출석이 되고 가지에 잎이 돋아요. 네 번 모이면 열매가 하나 열려요.</p><a class="btn" href="#tree">${S.me ? '내 나무 보기' : '내 나무 심기'}</a></div>${treeSvg(34)}</div></section>
<section class="band"><div class="in two"><div><div class="ttl"><h2>공지</h2>${isT() ? '<button class="btn c s" data-write>글쓰기</button>' : ''}</div><ul class="list">${notices().slice(0, 4).map(newsRow).join('')}</ul></div><div><h2>다가오는 일정</h2><ul class="list">${evRows(upcoming().slice(0, 4))}</ul></div></div></section>`;
  },
  worship() {
    const f = (D.settings.flow || '찬양, 기도, 말씀, 나눔').split(',').map(x => x.trim()).filter(Boolean);
    return head('예배', '처음 와도 괜찮아요. 시간에 맞춰 2층으로 올라오세요.') + `<img class="hi" src="img/stage.jpg" alt="성탄 무대에서 노래하는 중고등부"><section class="band"><div class="in"><dl class="facts">
<div><dt>시간</dt><dd>${C.when}</dd></div><div><dt>장소</dt><dd>${C.place}</dd></div><div><dt>다음 예배</dt><dd>${mdw(ymd(sunday()))}</dd></div><div><dt>금요기도회</dt><dd>금요일 저녁 7시 50분, 3층 본당</dd></div>
<div><dt>전화</dt><dd><a href="tel:${C.phone}">${C.phone}</a></dd></div><div><dt>오는 길</dt><dd>${C.address}</dd><p style="margin-top:12px"><a class="btn s" href="${C.map}" target="_blank" rel="noopener">카카오맵에서 보기</a></p></div></dl></div></section>
<section class="band" style="background:var(--paper)"><div class="in two"><div><h2>예배 순서</h2><ol class="flow">${f.map(x => `<li>${esc(x)}</li>`).join('')}</ol></div><div><h2>처음 왔어요</h2><dl class="qa"><dt>누구나 가도 돼요?</dt><dd>중학생, 고등학생이면 누구나 환영해요. 친구를 데려와도 좋아요.</dd><dt>뭘 챙겨야 해요?</dt><dd>그냥 와도 돼요. 성경책이 없으면 선생님께 말해 주세요.</dd><dt>도착하면 어디로 가요?</dt><dd>상락교회 2층 중고등부실로 올라오세요. 잘 모르겠으면 ${C.phone}로 전화해 주세요.</dd></dl></div></div></section>`;
  },
  word() {
    const d = V.wd || new Date(), k = ls.get('kept', []);
    return `<section class="band word"><div class="in"><div class="lb"><h1 style="font-size:clamp(26px,2.6vw,34px)">${ymd(d) === today() ? '오늘의 말씀' : '지난 말씀'}</h1><time>${mdw(ymd(d))}</time><div class="row"><button class="btn p s" data-wd="-1">어제 말씀</button>${ymd(d) < today() ? '<button class="btn p s" data-wd="1">다음 날</button>' : ''}</div></div>${verseBlock(d)}</div></section>
<section class="band"><div class="in"><h2>담아 둔 말씀</h2>${k.length ? `<ul class="list">${k.map(r => { const v = VERSES.find(x => x[0] === r) || (D.verses || []).map(x => [x.ref, x.text]).find(x => x[0] === r); return v ? `<li><b>${esc(v[0])}</b><div>${esc(v[1])}</div></li>` : ''; }).join('')}</ul>` : '<p style="margin-top:14px">마음에 남는 말씀에서 ‘담아 두기’를 누르면 여기에 모여요. 이 기기에서만 보여요.</p>'}<p class="small" style="margin-top:22px">성경 본문은 개역한글이에요. ‘새번역으로 읽기’를 누르면 대한성서공회 성경읽기로 이어져요.</p></div></section>`;
  },
  sermon() {
    const l = sermons();
    return head('설교', '주일에 들은 말씀을 이야기로 다시 만나요.') + `<section class="band"><div class="in"><div class="reels" style="margin-top:0">${l.map(reelCap).join('')}</div></div></section>`;
  },
  tree() {
    if (!S.me) return `<section class="band tr" style="background:var(--paper)"><div class="in"><div class="tx"><h1>신앙나무</h1><p style="font-size:18px;max-width:28em">예배에 나온 날만큼 자라는 나만의 나무예요. 이름으로 가입하면 심을 수 있어요.</p>${S.pend ? '<p style="font-weight:700">선생님이 승인하면 씨앗을 심을 수 있어요.</p>' : '<button class="btn" data-login>가입 신청</button>'}</div>${treeSvg(34)}</div></section>`;
    const y = V.ty || new Date().getFullYear(), l = D.mine.filter(a => yearOf(a.day) === y), n = l.length, now = dayNo(), ys = [...new Set([new Date().getFullYear(), ...D.mine.map(a => yearOf(a.day))])].sort(), fr = Math.min(9, Math.floor(n / 4));
    const got = new Set(l.map(a => a.day)), next = n < 36 ? `다음 열매까지 ${4 - n % 4}번 남았어요.` : '아홉 열매가 모두 열렸어요.';
    return `<section class="band tr" style="background:var(--paper)"><div class="in"><div class="tx"><h1 style="font-size:clamp(28px,3.4vw,44px)">${esc(S.me.name)}의 신앙나무</h1><p class="big">${n}<small>번 예배했어요</small></p><p style="font-size:18px;font-weight:600">${stage(n)} ${next}</p><p style="max-width:30em">${got.has(now) ? '오늘 출석했어요. 만나서 반가워요.' : now % 7 === 3 ? '오늘은 예배하는 날이에요. 오전 10시부터 오후 1시 사이에 들어오면 출석이 돼요.' : `다음 예배는 ${mdw(ymd(sunday()))}이에요. 그날 오전 10시부터 오후 1시 사이에 들어오면 저절로 출석이 돼요.`}</p>${S.live ? '' : '<button class="btn p" id="tryA">미리보기: 출석 한 번 더하기</button>'}${ys.length > 1 ? `<div class="row">${ys.map(k => `<button class="tag" data-ty="${k}" aria-pressed="${k === y}">${k}년</button>`).join('')}</div>` : ''}</div>${treeSvg(n)}</div></section>
<section class="band"><div class="in"><h2>성령의 열매</h2><p style="margin-top:10px">네 번 나올 때마다 하나씩 열려요. 쉬었다 와도 나무는 시들지 않아요.</p><ul class="fr">${FRUIT.map((f, i) => `<li class="${i < fr ? 'y' : ''}">${f}</li>`).join('')}</ul><p class="dim" style="margin-top:18px">갈라디아서 5:22~23</p></div></section>
<section class="band" style="padding-top:0"><div class="in"><h2>${y}년 예배한 날</h2><div class="yr">${[...Array(12)].map((_, m) => `<div><b>${m + 1}월</b>${sundays(y, m).map(d => `<i class="${got.has(d) ? 'y ' : ''}${d === now ? 'td' : ''}" ${got.has(d) ? 'title="출석"' : ''}>${new Date(d * 864e5).getUTCDate()}</i>`).join('')}</div>`).join('')}</div></div></section>`;
  },
  tube() { return head('유튜브', '예배와 찬양을 영상으로 다시 만나요.') + `<section class="band"><div class="in">${ytHead()}${ytGrid(99)}</div></section>`; },
  photos() { return head('사진', '주일의 순간을 같이 모아요.') + `<section class="band"><div class="in"><div class="act"><p>${S.me ? '가입한 사람은 누구나 올릴 수 있어요.' : '사진은 가입한 사람만 보고 올릴 수 있어요.'}</p><button class="btn c" data-photo>사진 올리기</button></div>${S.me ? '<div class="grid" id="pg"></div>' : gate('사진첩은 우리끼리만')}</div></section>`; },
  talk() {
    if (!S.me) return `<section class="band"><div class="in">${gate('톡은 우리끼리만')}</div></section>`;
    return `<section class="talk"><h1>톡</h1><div class="hd"><button data-room="all" aria-pressed="${room === 'all'}">다 같이</button><button data-room="word" aria-pressed="${room === 'word'}">말씀 나눔</button></div><div id="log" aria-live="polite"></div>
<form class="cmp" id="cf"><div class="msg small" id="cm" role="status"></div><div class="lx"><button type="button" id="cp" aria-expanded="false" aria-controls="ctr" aria-label="사진, 음성, 파일 보내기">+</button><textarea id="ct" rows="1" maxlength="1000" placeholder="메시지 쓰기" aria-label="메시지"></textarea><button class="btn c" id="cs">보내기</button></div><div class="row" id="ctr" hidden><button type="button" class="tag" id="ci">사진</button><button type="button" class="tag" id="rec" aria-pressed="false">음성 녹음</button><button type="button" class="tag" id="cx">파일</button></div><input type="file" id="cif" accept="image/*" multiple hidden><input type="file" id="cxf" hidden></form></section>`;
  },
  pray() { return head('기도', '혼자 들고 있지 말고 같이 기도해요.') + `<section class="band"><div class="in">${S.me ? `<form id="prf" style="display:grid;gap:14px;max-width:640px;margin-bottom:40px"><label class="field">기도제목<textarea id="prt" maxlength="500" required></textarea></label><div><label class="chk"><input type="radio" name="w" value="all" checked>모두에게 보이기</label><label class="chk"><input type="radio" name="w" value="anon">이름 없이 보이기</label><label class="chk"><input type="radio" name="w" value="t">선생님에게만 보이기</label></div><button class="btn c" style="justify-self:start">기도제목 올리기</button></form><ul class="pr" id="pl"></ul><div id="pt"></div>` : gate('기도제목은 우리끼리만')}</div></section>`; },
  calendar() {
    const m = V.cm || (V.cm = new Date(new Date().getFullYear(), new Date().getMonth(), 1)), y = m.getFullYear(), mo = m.getMonth(), n = new Date(y, mo + 1, 0).getDate();
    const cells = [...Array(m.getDay())].map(() => '<i></i>').join('') + [...Array(n)].map((_, i) => { const k = ymd(new Date(y, mo, i + 1)), e = evOn(k).length, lb = `${mo + 1}월 ${i + 1}일${e ? `, 일정 ${e}개` : ''}`; return `<button data-day="${k}" aria-label="${lb}" class="${(i + m.getDay()) % 7 === 0 ? 'su ' : (i + m.getDay()) % 7 === 5 && !noFri(k) ? 'fp ' : ''}${e ? 'e ' : ''}${k === today() ? 'n' : ''}">${i + 1}</button>`; }).join('');
    return head('일정', '일요일엔 예배, 금요일엔 기도회로 모여요.') + `<section class="band"><div class="in two"><div><div class="mn"><button class="btn p s" data-cm="-1">지난달</button><h2>${y}년 ${mo + 1}월</h2><button class="btn p s" data-cm="1">다음 달</button></div><div class="cal">${[...WD].map(x => `<b>${x}</b>`).join('')}${cells}</div><p class="dim" style="margin-top:12px">${isT() ? '날짜를 누르면 그날 일정을 더할 수 있어요.' : '날짜를 누르면 그날 일정을 볼 수 있어요.'}</p></div><div><div class="ttl"><h2>다가오는 일정</h2>${isT() ? `<button class="btn c s" data-day="${today()}">일정 추가</button>` : ''}</div><ul class="list">${evRows(upcoming())}</ul></div></div></section>
<section class="band" style="background:var(--paper)"><div class="in two" style="align-items:center"><div><h2>${mo + 1}월 생일 나무</h2><p style="margin-top:12px" id="bm"></p></div><div id="tree"></div></div></section>`;
  },
  news() { return head('공지', '놓친 소식이 있는지 확인해 보세요.') + `<section class="band"><div class="in" style="max-width:860px"><div class="act">${isT() ? '<p>글쓰기는 선생님에게만 보여요.</p><button class="btn c" data-write>글쓰기</button>' : S.me ? '' : '<p class="dim">선생님은 로그인하면 글쓰기 버튼이 나와요.</p><button class="btn p s" data-login="in">선생님 로그인</button>'}</div><ul class="list" style="margin:0">${notices().map(newsRow).join('')}</ul></div></section>`; },
  give() {
    const g = SITE.giving;
    return head('헌금', '감사한 마음을 담아 드려요.') + `<section class="band"><div class="in" style="display:grid;gap:48px"><div class="acct"><p style="font-size:22px;font-weight:700">${g.bank}</p><p class="n">${g.number}</p><button class="btn c" data-copy="${g.number.replace(/-/g, '')}">계좌번호 복사</button></div>
<ol class="steps"><li>계좌번호를 복사해요.</li><li>은행 앱을 열고 이체 화면에 붙여 넣어요.</li><li>앱에 뜨는 예금주 이름이 맞는지 꼭 확인해요.</li><li>보내는 사람 칸에 내 이름을 적고 보내요.</li></ol>
<div><p class="fat" style="font-size:clamp(24px,3.4vw,40px);line-height:1.4;max-width:24em">각각 그 마음에 정한 대로 할 것이요 인색함으로나 억지로 하지 말지니 하나님은 즐겨 내는 자를 사랑하시느니라</p><p style="font-weight:700;margin-top:14px">고린도후서 9:7</p></div><p>궁금한 점은 교회로 전화해 주세요. <a href="tel:${C.phone}">${C.phone}</a></p></div></section>`;
  },
  teacher() {
    if (!isT()) return `<section class="band"><div class="in"><div class="gate"><h2>선생님 전용</h2><p>선생님으로 로그인하면 열려요.</p><button class="btn" data-login="in">선생님 로그인</button></div></div></section>`;
    return head('관리', `${esc(S.me.name)} 선생님, 여기서 홈페이지를 바꿔요.`) + `<section class="band"><div class="in">
${isA() ? `<details class="ad" open><summary>가입 승인</summary><div><p>아는 이름인지 확인하고 승인해 주세요. 이름이 같은 친구가 있으면 ‘김민수A’처럼 고쳐서 승인하면 돼요.</p><ul class="list" id="jw" style="margin:0"></ul><h3 style="margin-top:20px">들어와 있는 사람</h3><ul class="list" id="jm" style="margin:0"></ul></div></details>` : `<p style="margin-bottom:28px;max-width:60ch">사진과 톡, 기도제목 옆의 ‘지우기’로 알맞지 않은 글과 사진을 지울 수 있어요. 신고된 글은 아래에 모여요. 가입 승인은 대표 선생님이 해요.</p>`}
<details class="ad"><summary>출석부</summary><div><p>아이들이 주일에 들어오면 저절로 표시돼요. 휴대폰이 없는 친구는 여기서 눌러 주세요.</p><div class="mn"><button class="btn p s" id="a0">지난주</button><h3 id="ad"></h3><button class="btn p s" id="a1">다음 주</button></div><p id="an" style="font-weight:700"></p><div class="atl" id="al"></div><form id="fx" class="row"><input id="xn" maxlength="20" required aria-label="휴대폰 없는 친구 이름" placeholder="휴대폰 없는 친구 이름" style="flex:1 1 180px;min-height:46px;padding:10px 14px;border:1px solid #1f1c1980;border-radius:3px;background:var(--paper)"><button class="btn c s">출석부에 더하기</button></form><button class="btn" id="ax" style="justify-self:start">올해 출석부 복사</button><p class="small">복사한 뒤 스프레드시트에 그대로 붙여 넣으면 표가 돼요.</p></div></details>
<details class="ad"><summary>공지 쓰기</summary><div><p>공지 탭과 처음 화면의 공지 옆에도 글쓰기 버튼이 있어요.</p><button class="btn c" data-write style="justify-self:start">글쓰기</button></div></details>
<details class="ad"><summary>설교 애니메이션 올리기</summary><form id="fs"><label class="field">제목<input id="st" maxlength="60" required></label><div class="pair"><label class="field">성경 구절<input id="sr" placeholder="로마서 16:3~4" maxlength="40" required></label><label class="field">주일 날짜<input type="date" id="sd" required></label></div><label class="field">애니메이션 파일 (.html)<input type="file" id="sf" accept=".html,text/html"></label><label class="field">파일이 없으면 링크<input id="su" type="url" placeholder="https://"></label><label class="field">세로 표지 그림 (없어도 돼요)<input type="file" id="sc" accept="image/*"></label><label class="chk"><input type="checkbox" id="sh">그 주일이 되면 공개하기</label><button class="btn c">설교 올리기</button><p class="small">파일로 올리면 홈페이지 안에서 바로 재생되고, 링크로 올리면 새 창으로 열려요.</p></form></details>
<details class="ad"><summary>유튜브 영상 더하기</summary><form id="fy"><label class="field">영상 링크<input id="yu" placeholder="https://youtu.be/..." required></label><label class="field">제목<input id="yt" maxlength="100" required></label><button class="btn c">영상 올리기</button><p class="small">유튜브에서 공유, 링크 복사를 누르고 붙여 넣으세요. 교회 채널의 새 영상은 저절로 올라오니, 다른 채널 영상을 더할 때 쓰세요.</p></form></details>
<details class="ad"><summary>말씀 정하기</summary><form id="fv"><p>비워 두면 준비된 말씀 ${VERSES.length}개가 날마다 바뀌어요.</p><div class="pair"><label class="field">날짜<input type="date" id="vd" required></label><label class="field">성경 구절<input id="vr" maxlength="40" required></label></div><label class="field">말씀<textarea id="vt" maxlength="300" required></textarea></label><label class="field">쉬운 말로 (없어도 돼요)<input id="ve" maxlength="120"></label><button class="btn c">말씀 저장</button></form></details>
<details class="ad"><summary>일정과 생일</summary><div><button class="btn c" style="justify-self:start" data-day="${today()}">일정 추가</button><p class="small">일정 탭의 달력에서 날짜를 눌러도 돼요.</p><form id="fk" style="display:grid;gap:14px;margin-top:24px"><label class="field">금요기도회 쉬는 날<input type="date" id="kd" required></label><button class="btn c" style="justify-self:start">쉬는 날 더하기</button><ul class="list" id="sk" style="margin:0"></ul></form><form id="fb" style="display:grid;gap:14px;margin-top:24px"><div class="pair"><label class="field">생일인 사람<input id="bn" maxlength="20" required></label><label class="field">월<input id="bmo" type="number" min="1" max="12" required></label><label class="field">일<input id="bd" type="number" min="1" max="31" required></label></div><button class="btn c" style="justify-self:start">생일 추가</button></form></div></details>
<details class="ad"><summary>예배 순서와 톡방</summary><form id="fw"><label class="field">예배 순서 (쉼표로 구분)<input id="wf" maxlength="120"></label><label class="chk"><input type="checkbox" id="wl">톡방 잠그기 (선생님만 쓸 수 있어요)</label><button class="btn c">저장</button></form></details>
<details class="ad"><summary>신고된 글 <span id="rn"></span></summary><div><ul class="list" id="rl"></ul></div></details>
${S.live && isA() ? '<details class="ad"><summary>선생님 비밀번호 바꾸기</summary><form id="fc"><p>선생님들이 함께 쓰는 비밀번호예요. 처음에는 1234로 되어 있어요.</p><label class="field">새 비밀번호 (4자 이상)<input id="cc" minlength="4" required autocomplete="off"></label><button class="btn c">비밀번호 바꾸기</button></form></details>' : ''}</div></section>`;
  }
};
/* ── 신앙나무: 출석 한 번에 잎 뭉치 하나, 네 번마다 열매 하나 ── */
const FRUIT = ['사랑', '희락', '화평', '오래 참음', '자비', '양선', '충성', '온유', '절제'];
const kst = () => new Date(Date.now() + 324e5), dayNo = () => Math.floor((Date.now() + 324e5) / 864e5), yearOf = d => new Date(d * 864e5).getUTCFullYear();
const sundays = (y, m) => { const r = []; for (let d = Date.UTC(y, m, 1) / 864e5; new Date(d * 864e5).getUTCMonth() === m; d++) if (d % 7 === 3) r.push(d); return r; };
const stage = n => n < 1 ? '아직 땅속 씨앗이에요.' : n < 3 ? '새싹이 돋았어요.' : n < 8 ? '어린 나무가 됐어요.' : n < 16 ? '가지가 갈라지기 시작했어요.' : n < 28 ? '잎이 무성해졌어요.' : n < 40 ? '그늘을 드리우는 나무예요.' : '아름드리나무예요.';
// 가지를 하나씩 갈라 키우고 잎을 한 장씩 붙인다. 씨앗값이 같아서 늘 같은 나무가 이어서 자란다
function treeSvg(n, tags = []) {
  let q = 20270103; const R = () => { q = q + 0x6D2B79F5 | 0; let t = Math.imul(q ^ q >>> 15, 1 | q); t = t + Math.imul(t ^ t >>> 7, 61 | t) ^ t; return ((t ^ t >>> 14) >>> 0) / 4294967296; };
  const G = 560, X = 300, f = v => v.toFixed(1), g = Math.min(n, 52) / 52, LC = ['#3f4a24', '#5c6a2c', '#7c873a', '#9da150'], lv = ['', '', '', ''];
  const leaf = (x, y, a, z, c) => { const p = (u, w) => f(x + (Math.cos(a) * u - Math.sin(a) * w) * z) + ' ' + f(y + (Math.sin(a) * u + Math.cos(a) * w) * z); lv[c] += `M${p(0, 0)}C${p(.3, -.34)} ${p(.72, -.26)} ${p(1, 0)}C${p(.72, .22)} ${p(.3, .3)} ${p(0, 0)}`; };
  let wood = '', fruit = '', hang = '', top = 0, lb = `<path d="M${n < 3 ? 190 : 20} ${G}C240 ${G - 3} 340 ${G + 3} ${n < 3 ? 410 : 580} ${G}" stroke="#1f1c19" stroke-width="1.2" fill="none"/>`;
  if (n < 1) { lb += `<path d="M268 ${G}c8-16 54-17 64 0z" fill="#4a3b2c"/><path d="M291 ${G - 15}c3-9 15-10 19-1-4 6-15 7-19 1z" fill="#8a5a34"/>`; top = 400; }
  else if (n < 3) {
    const h = 36 + n * 26; wood = `<path d="M${X} ${G}C${X - 5} ${G - h * .4} ${X + 6} ${G - h * .7} ${X + 1} ${G - h}" stroke="#6b7434" stroke-width="4" fill="none" stroke-linecap="round"/>`;
    leaf(X + 1, G - h, -.55, 50, 2); leaf(X + 1, G - h, -2.5, 46, 1); if (n > 1) { leaf(X, G - h * .5, -.3, 30, 1); leaf(X, G - h * .55, -2.8, 28, 2); leaf(X + 1, G - h, -1.5, 26, 3); } top = 400;
  } else {
    const DP = n < 8 ? 5 : n < 18 ? 7 : 8, H = 100 + 350 * Math.sqrt(g), t0 = H * .2 / (1 - Math.pow(.8, DP + 1)) * .98, tips = [], low = [];
    const br = (x, y, a, len, w, d) => {
      const b = (R() - .5) * .3, x2 = x + Math.cos(a) * len, y2 = y + Math.sin(a) * len, mx = (x + x2) / 2 + Math.cos(a + 1.57) * len * b, my = (y + y2) / 2 + Math.sin(a + 1.57) * len * b;
      wood += `<path d="M${f(x)} ${f(y)}Q${f(mx)} ${f(my)} ${f(x2)} ${f(y2)}" stroke-width="${f(Math.max(w, .7))}"/>`;
      if (d <= 3) tips.push([mx, my, a], [x2, y2, a]);
      if (!d) { low.push([x2, y2]); return; }
      const s = .3 + R() * .26, u = R() < .5 ? 1 : -1; br(x2, y2, a + s * u - (a + 1.57) * .08, len * (.78 + R() * .1), w * .74, d - 1); br(x2, y2, a - (s + .1) * u - (a + 1.57) * .08, len * (.7 + R() * .12), w * .6, d - 1);
      if (d === DP - 1 || (d > 2 && R() < .22)) br(x2, y2, a + (R() - .5) * .3, len * .72, w * .55, d - 1);
    };
    br(X, G, -1.6, t0 * 1.15, 5 + 17 * Math.sqrt(g), DP);
    wood = `<path d="M${X - 9 - 16 * g} ${G + 2}q${8 + 10 * g}-6 ${9 + 14 * g}-${24 + 30 * g}h${4 * g}q2 ${18 + 24 * g} ${10 + 16 * g} ${24 + 30 * g}z" fill="#3a2e24" stroke="none"/>` + wood;
    const z = 20 - 4 * g, L = Math.min(n, 52) * 34; for (let i = 0; i < L; i++) { const p = tips[Math.floor(R() * tips.length)]; leaf(p[0] + (R() - .5) * 9, p[1] + (R() - .5) * 9, p[2] + (R() - .5) * 2.6, z * (.7 + R() * .6), Math.min(3, Math.floor(R() * 3.4 + (p[0] > X ? .5 : 0)))); }
    low.sort((a, b) => b[1] - a[1]); const pk = [...Array(9)].map((_, i) => low[Math.floor((i * .104 + .02) * low.length)]);
    if (!tags.length) for (let i = 0; i < Math.min(9, Math.floor(n / 4)); i++) { const [x, y] = pk[i]; fruit += `<path d="M${f(x)} ${f(y - 3)}v9" stroke="#3a2e24" stroke-width="1.4"/><circle cx="${f(x)}" cy="${f(y + 13)}" r="8.5" fill="#dd5a43"/><path d="M${f(x - 4.5)} ${f(y + 10)}q1.500-3.500 5-4" stroke="#f6b9a8" stroke-width="1.600" fill="none" stroke-linecap="round"/>`; }
    tags.slice(0, 10).forEach((t, i) => { const x = [110, 300, 480, 200, 400, 80, 520, 250, 350, 160][i], y = [300, 230, 290, 380, 375, 400, 400, 150, 300, 200][i], w = t.length * 15 + 22; hang += `<path d="M${x} ${y - 34}V${y}" stroke="#3a2e24" stroke-width="1.2"/><rect x="${x - w / 2}" y="${y}" width="${w}" height="32" fill="#fffdf8" stroke="#1f1c19"/><text x="${x}" y="${y + 21}" text-anchor="middle" fill="#1f1c19">${esc(t)}</text>`; });
    top = Math.min(...tips.map(p => p[1])) - 34;
  }
  return `<svg class="ft" viewBox="${n < 3 ? `170 ${G - 150} 260 166` : `-45 ${f(top)} 690 ${f(G + 12 - top)}`}" role="img" aria-label="출석 ${n}번. ${stage(n)}">${lb}<g fill="none" stroke="#3a2e24" stroke-linecap="round">${wood}</g>${lv.map((d, i) => `<path d="${d}" fill="${LC[i]}"/>`).join('')}${fruit}${hang}</svg>`;
}
const attendId = (d, n) => d + '_' + n;
let sent = 0, offMine = null;
function checkIn() {                 // 일요일 10시~13시(한국 시간)에 로그인되어 있으면 저절로 출석
  const d = dayNo(), h = kst().getUTCHours(); if (!S.me || !D.mineOk || d % 7 !== 3 || h < 10 || h >= 13 || sent === d || D.mine.some(a => a.day === d)) return;
  sent = d; V.grew = 1;
  S.set('attend', attendId(d, S.me.name), { name: S.me.name, day: d, at: Date.now() }).then(() => { toast('출석했어요! 신앙나무가 자랐어요.'); if (view === 'home') location.hash = 'tree'; }).catch(() => { sent = 0; toast('출석이 안 됐어요. 선생님께 말해 주세요.'); });
}
let offJoin = null; const waiting = () => D.members.filter(m => !m.ok);
function watchJoin() { offJoin && offJoin(); offJoin = null; D.members = []; if (isT()) offJoin = S.on('members', { by: 'at' }, l => { D.members = l; chrome(); V.drawM?.(); }); }
function watchMine() {
  offMine && offMine(); offMine = null; D.mine = []; D.mineOk = false; sent = 0; if (!S.me) return;
  offMine = S.on('attend', { eq: ['name', S.me.name] }, (l, e) => { D.mine = l; D.mineOk = !e; if (view === 'tree') route(1); V.grew = 0; checkIn(); });
}
const newsRow = n => `<li><button class="q" aria-expanded="false" data-open><span>${esc(n.title)}</span>${n.id.length > 6 && n.at ? `<time>${md(ymd(new Date(n.at)))}</time>` : ''}</button><div class="b" hidden>${n.img ? `<img src="${esc(n.img)}" alt="" style="border-radius:14px;max-width:min(100%,420px);margin-bottom:10px">` : ''}${esc(n.text)}${isT() && n.at ? `<p style="margin-top:12px"><button class="tag" data-write="${n.id}">고치기</button> <button class="tag" data-del="notices/${n.id}">지우기</button></p>` : ''}</div></li>`;

/* ── 사진 줄이기, 파일 ── */
async function shrink(f, max, q) {
  let b; try { b = await createImageBitmap(f); } catch (e) { throw Error('이 사진은 열 수 없어요. JPG나 PNG로 올려 주세요.'); }
  const k = Math.min(1, max / Math.max(b.width, b.height)), c = document.createElement('canvas'); c.width = b.width * k; c.height = b.height * k;
  const g = c.getContext('2d'); g.fillStyle = '#fff'; g.fillRect(0, 0, c.width, c.height); g.drawImage(b, 0, 0, c.width, c.height); return c;
}
const toBlob = (c, q) => new Promise(r => c.toBlob(r, 'image/jpeg', q));
async function imgPack(f) { const big = await toBlob(await shrink(f, 1600), .82), t = await shrink(f, 520), thumb = t.toDataURL('image/jpeg', .7); return { blob: await S.putBlob(big), thumb: thumb.length < 190000 ? thumb : (await shrink(f, 280)).toDataURL('image/jpeg', .6) }; }
async function save(blob, name) {
  if (window.claude?.use) { const d = await claude.use('downloads'); if (!d) return toast('여기서는 저장할 수 없어요.'); try { await d.save({ filename: name, data: blob }); } catch (e) { toast('저장하지 않았어요.'); } return; }
  const a = document.createElement('a'); a.href = URL.createObjectURL(blob); a.download = name; a.click(); setTimeout(() => URL.revokeObjectURL(a.href), 2e4);
}
async function zoom(src, id, name) {
  const z = $('#zoom'); z.innerHTML = `<img alt="크게 본 사진" src="${esc(src)}"><div class="row"><button class="btn p" id="zs">저장</button><button class="btn p" id="zc">닫기</button></div>`; z.showModal();
  let b; $('#zc').onclick = () => z.close(); $('#zs').onclick = async () => save(b || await (await fetch(src)).blob(), name || '사진.jpg');
  if (id) try { b = await S.getBlob(id); z.querySelector('img').src = URL.createObjectURL(b); } catch (e) { toast(e.message); }
}

/* ── 글쓰기와 사진 올리기 창 ── */
const pic = async (i, k) => { const f = $(i).files[0]; if (!f) return {}; const d = (await shrink(f, 1000)).toDataURL('image/jpeg', .78); if (d.length > 800000) throw Error('그림이 너무 커요. 더 작은 그림으로 올려 주세요.'); return { [k]: d }; };
const sheet = (html, go) => { const d = $('#wr'); d.innerHTML = `<form class="card">${html}<p class="msg" id="wm" role="alert"></p><button class="btn c" id="wb"></button><button type="button" class="btn p" data-x>닫기</button></form>`; d.open || d.showModal(); const b = $('#wb'), f = d.firstChild; f.onsubmit = async e => { e.preventDefault(); const t = b.textContent; b.disabled = true; $('#wm').textContent = ''; try { await go(b); d.close(); } catch (x) { $('#wm').textContent = x.code ? '올리지 못했어요. 인터넷과 로그인을 확인해 주세요.' : x.message; b.textContent = t; } b.disabled = false; }; return b; };
function writeNotice(id) {
  if (!isT()) return; const n = D.notices.find(x => x.id === id), wk = ymd(new Date(Date.now() + 7 * 864e5));
  sheet(`<h2>${n ? '공지 고치기' : '공지 쓰기'}</h2><label class="field">제목<input id="nt" maxlength="60" required value="${esc(n?.title)}"></label><label class="field">내용<textarea id="nx" maxlength="2000">${esc(n?.text)}</textarea></label><label class="field">그림 ${n?.img ? '(새로 고르면 바뀌어요)' : '(있으면 팝업에 크게 나와요)'}<input type="file" id="ni" accept="image/*"></label><label class="chk"><input type="checkbox" id="np" ${!n || n.popup ? 'checked' : ''}>들어오자마자 팝업으로 띄우기</label><label class="field">팝업 마지막 날<input type="date" id="nu" value="${esc(n?.until || wk)}"></label>`, async () => {
    const o = { ...await pic('#ni', 'img'), title: $('#nt').value.trim(), text: $('#nx').value.trim(), popup: $('#np').checked, until: $('#nu').value || wk, at: n ? n.at : Date.now() };
    if (!o.title) throw Error('제목을 적어 주세요.'); await (n ? S.set('notices', n.id, o) : S.add('notices', o)); toast(n ? '공지를 고쳤어요.' : '공지를 올렸어요.');
  }).textContent = n ? '고친 내용 저장' : '공지 올리기';
}
// 달력에서 날짜를 누르면: 그날 일정 보기, 선생님은 더하기와 고치기까지
function daySheet(k, id) {
  const W = day(k).getDay(), n = D.events.find(e => e.id === id), L = [...(W === 0 ? [{ title: '주일 중고등부 예배', time: '11시', place: '2층 중고등부실' }] : W === 5 && !noFri(k) ? [FRI] : []), ...evOn(k)];
  const list = n ? '' : L.length ? `<ul class="list" style="margin:0">${L.map(e => `<li><b>${esc(e.title)}</b><div class="dim">${esc([e.time, e.place].filter(Boolean).join(', '))}</div></li>`).join('')}</ul>` : '<p class="dim">아직 일정이 없어요.</p>';
  if (!isT()) { const d = $('#wr'); d.innerHTML = `<div class="card"><h2>${mdw(k)}</h2>${list}<button class="btn p" data-x>닫기</button></div>`; d.open || d.showModal(); return; }
  sheet(`<h2>${n ? '일정 고치기' : mdw(k)}</h2>${list}<label class="field">일정 이름<input id="et" maxlength="60" required placeholder="겨울 수련회" value="${esc(n?.title)}"></label><div class="pair"><label class="field">날짜<input type="date" id="ed" required value="${k}"></label><label class="field">끝나는 날 (하루면 비워 두기)<input type="date" id="ee" value="${esc(n?.end)}"></label></div><div class="pair"><label class="field">시간<input id="eh" maxlength="20" placeholder="오후 2시" value="${esc(n?.time)}"></label><label class="field">장소<input id="ep" maxlength="40" value="${esc(n?.place)}"></label></div>`, async () => {
    const o = { title: $('#et').value.trim(), date: $('#ed').value, end: $('#ee').value, time: $('#eh').value.trim(), place: $('#ep').value.trim() };
    if (!o.title) throw Error('일정 이름을 적어 주세요.'); if (o.end && o.end < o.date) throw Error('끝나는 날이 시작하는 날보다 빨라요.'); if (o.end === o.date) o.end = '';
    V.cm && (V.cm = new Date(day(o.date).getFullYear(), day(o.date).getMonth(), 1)); await (n ? S.set('events', n.id, o) : S.add('events', o)); toast(n ? '일정을 고쳤어요.' : `${md(o.date)} 일정을 더했어요.`);
  }).textContent = n ? '고친 내용 저장' : '일정 추가';
}
let want = '';
function addPhotos() {
  if (!S.me) { if (S.pend) return toast('선생님이 승인하면 사진을 올릴 수 있어요.'); want = 'photo'; return login(); }
  let fs = [], us = [];
  sheet(`<h2>사진 올리기</h2><button type="button" class="pick" id="pk">사진 고르기<br><span class="small" style="font-weight:400">한 번에 20장까지</span></button><input type="file" id="pf" accept="image/*" multiple hidden><div class="prv" id="pp"></div><label class="field">사진 설명 (안 써도 돼요)<input id="cap" maxlength="60"></label>`, async b => {
    if (!fs.length) throw Error('먼저 사진을 골라 주세요.'); let k = 0; const all = fs.length;
    while (fs.length) { b.textContent = `올리는 중 ${++k}/${all}`; await S.add('photos', { uid: S.me.uid, name: S.me.name, text: $('#cap').value.trim(), at: Date.now(), ...await imgPack(fs[0]) }); fs.shift(); }
    us.forEach(URL.revokeObjectURL); toast(`사진 ${all}장을 올렸어요.`); if (view !== 'photos') location.hash = 'photos';
  }).textContent = '올리기';
  $('#pk').onclick = () => $('#pf').click();
  $('#pf').onchange = e => { $('#wm').textContent = ''; fs = [...e.target.files].slice(0, 20); us.forEach(URL.revokeObjectURL); us = fs.map(f => URL.createObjectURL(f)); $('#pp').innerHTML = us.map(u => `<img src="${u}" alt="">`).join(''); $('#pk').firstChild.textContent = fs.length ? `${fs.length}장 골랐어요. 다시 고르기` : '사진 고르기'; };
}

/* ── 말씀 카드 그림 ── */
async function verseCard(k) {
  const v = verseOf(day(k)), c = document.createElement('canvas'), W = c.width = 1080, H = c.height = 1350, g = c.getContext('2d'), bg = ['#2c6a88', '#dd5a43', '#1f1c19'][day(k).getDate() % 3], F = '"Pretendard Variable",Pretendard,"Malgun Gothic",sans-serif';
  await document.fonts.load('700 60px ' + F, v[1]).catch(() => {});
  g.fillStyle = bg; g.fillRect(0, 0, W, H); g.fillStyle = '#fff'; g.textBaseline = 'top'; 'letterSpacing' in g && (g.letterSpacing = '-2px');
  let z = 84, L; do { z -= 4; g.font = `700 ${z}px ${F}`; L = ['']; for (const w of v[1].split(' ')) { const t = L.at(-1) ? L.at(-1) + ' ' + w : w; g.measureText(t).width > W - 190 ? L.push(w) : L[L.length - 1] = t; } } while (L.length * z * 1.5 > 860 && z > 34);
  L.forEach((t, n) => g.fillText(t, 92, 100 + n * z * 1.5)); g.fillRect(92, H - 250, W - 184, 2); g.font = `600 38px ${F}`; g.fillText(v[0], 92, H - 205);
  const lg = new Image(); lg.src = 'img/logo.png'; await lg.decode().catch(() => {}); if (lg.width) { const o = document.createElement('canvas'); o.width = lg.width; o.height = lg.height; const x = o.getContext('2d'); x.drawImage(lg, 0, 0); x.globalCompositeOperation = 'source-in'; x.fillStyle = '#fff'; x.fillRect(0, 0, o.width, o.height); const w = 250, h = w * lg.height / lg.width; g.drawImage(o, W - 92 - w, H - 205, w, h); }
  c.toBlob(b => save(b, `오늘의 말씀 ${k}.png`));
}

/* ── 설교 재생 ── */
async function play(id) {
  const s = sermons().find(x => x.id === id); if (!s) return;
  if (!s.url && !s.blob) { toast('이 설교는 링크로 열려요.'); return; }
  if (!s.blob && /^https:/.test(s.url)) { const a = document.createElement('a'); a.href = s.url; a.target = '_blank'; a.rel = 'noopener'; a.click(); return; }
  const o = $('#sv'), f = document.createElement('iframe'); f.allow = 'autoplay'; f.title = s.title;
  if (s.blob) { f.sandbox = 'allow-scripts allow-popups'; try { f.srcdoc = await (await S.getBlob(s.blob)).text(); } catch (e) { return toast(e.message); } } else f.src = s.url;
  o.replaceChildren(f); o.insertAdjacentHTML('beforeend', '<button class="btn p s">닫기</button>'); o.hidden = false; document.body.style.overflow = 'hidden'; f.focus();
  const end = () => { o.hidden = true; o.replaceChildren(); document.body.style.overflow = ''; }; o.lastChild.onclick = end;
}

/* ── 톡 ── */
let room = 'all', els = new Map(), rec = null, draft = ls.get('draft', '');
const RE = [['amen', '아멘'], ['best', '최고'], ['lol', 'ㅋㅋ']];
function msgHtml(m) {
  const me = m.uid === S.me?.uid, sz = m.size > 1e6 ? (m.size / 1048576).toFixed(1) + 'MB' : Math.ceil(m.size / 1024) + 'KB';
  const body = m.thumb ? `<button class="im" data-zoom><img src="${esc(m.thumb)}" alt="${esc(m.name)}님이 보낸 사진"></button>` : m.kind === 'voice' ? `<div class="bb"><button data-voice>음성 듣기 ${Math.round(m.sec || 0)}초</button></div>` : m.kind === 'file' ? `<div class="bb"><button data-file>${esc(m.fname)} (${sz}) 받기</button></div>` : `<div class="bb" tabindex="0" role="button" aria-label="${esc(m.text)}. 누르면 반응하기">${esc(m.text)}</div>`;
  const rs = RE.filter(([k]) => m[k]?.length).map(([k, t]) => `${t} ${m[k].length}`).join(', ');
  return `<div class="w">${esc(m.name)}${m.role === 'teacher' ? ' 선생님' : ''}<time>${ago(m.at)}</time></div><div class="ln">${body}${m.kind ? '<span class="rs" role="button" tabindex="0" aria-label="반응하기, 지우기">반응</span>' : ''}${rs ? `<span class="rs">${rs}</span>` : ''}</div><div class="ac">${RE.map(([k, t]) => `<button data-re="${k}" aria-pressed="${(m[k] || []).includes(S.me?.uid)}">${t}</button>`).join('')}${me || isT() ? '<button data-mdel>지우기</button>' : ''}${me ? '' : '<button data-rep>신고</button>'}</div>`;
}
function drawLog(list) {
  const log = $('#log'); if (!log) return;
  const l = list.filter(m => (m.room || 'all') === room).reverse(), low = log.scrollHeight - log.scrollTop - log.clientHeight < 120 || !els.size, ids = new Set(l.map(m => m.id));
  for (const [i, e] of els) if (!ids.has(i)) { e.remove(); els.delete(i); }
  log.querySelector('.empty')?.remove();
  if (!l.length) log.innerHTML = `<div class="empty" style="margin:auto;text-align:center"><b>${room === 'word' ? '이번 주 말씀에서 기억나는 한 문장은?' : '아직 아무도 말하지 않았어요.'}</b><p>첫 메시지를 남겨 보세요.</p></div>`;
  l.forEach((m, n) => {
    const b = l[n - 1], nw = !b || b.uid !== m.uid || b.name !== m.name || m.at - b.at > 3e5, j = JSON.stringify(m) + nw; let e = els.get(m.id);
    if (!e) { e = document.createElement('div'); els.set(m.id, e); }
    if (e._j !== j) { const au = e.querySelector('audio'), on = e.classList.contains('on'); e.className = 'm' + (m.uid === S.me.uid ? ' me' : m.role === 'teacher' ? ' t' : '') + (nw ? ' nw' : '') + (on ? ' on' : ''); e.innerHTML = msgHtml(m); if (au) e.querySelector('[data-voice]')?.replaceWith(au); e._j = j; e._m = m; }
    if (log.children[n] !== e) log.insertBefore(e, log.children[n] || null);
  });
  if (low) log.scrollTop = log.scrollHeight;
}
const say = o => S.add('chat', { room, uid: S.me.uid, name: S.me.name, role: isT() ? 'teacher' : 'student', at: Date.now(), ...o });
const busy = async (m, f) => { const c = $('#cm'); c && (c.textContent = m); try { await f(); c && (c.textContent = ''); } catch (e) { const t = e.code === 'permission-denied' ? '지금은 쓸 수 없어요. 톡방이 잠겼거나 로그인이 풀렸어요.' : e.message; c ? c.textContent = t : toast(t); } };
async function record() {
  if (rec) return rec.stop();
  let st; try { st = await navigator.mediaDevices.getUserMedia({ audio: true }); } catch (e) { $('#cm').textContent = S.live ? '마이크를 쓸 수 없어요. 브라우저에서 마이크를 허용해 주세요.' : '미리보기에서는 녹음할 수 없어요. 실제 홈페이지에서 쓸 수 있어요.'; return; }
  const ty = ['audio/mp4', 'audio/webm;codecs=opus', 'audio/webm'].find(t => MediaRecorder.isTypeSupported(t)), r = new MediaRecorder(st, { mimeType: ty, audioBitsPerSecond: 48000 }), ch = [], t0 = Date.now(), B = $('#rec');
  B.setAttribute('aria-pressed', 'true'); const tick = () => { const s = Math.floor((Date.now() - t0) / 1000); B.textContent = `녹음 끝내고 보내기 ${s}초`; if (s >= 60 && r.state === 'recording') r.stop(); }; tick(); const iv = setInterval(tick, 300);
  rec = { stop: () => r.stop(), cancel: () => { r._no = 1; r.stop(); } }; r.ondataavailable = e => ch.push(e.data);
  r.onstop = () => { clearInterval(iv); st.getTracks().forEach(t => t.stop()); rec = null; B.textContent = '음성 녹음'; B.setAttribute('aria-pressed', 'false'); const sec = (Date.now() - t0) / 1000; if (r._no || sec < 1) return; busy('음성 보내는 중', async () => say({ kind: 'voice', sec, blob: await S.putBlob(new Blob(ch, { type: r.mimeType })) })); }; r.start();
}

/* ── 화면 연결 ── */
const AFTER = {
  tree() {
    const b = $('#tryA'); if (b) b.onclick = () => { const y = new Date().getFullYear(), has = new Set(D.mine.map(a => a.day)), d = [...Array(12)].flatMap((_, m) => sundays(y, m)).find(x => !has.has(x)); if (!d) return toast('올해 주일을 모두 채웠어요!'); V.grew = 1; S.set('attend', attendId(d, S.me.name), { name: S.me.name, day: d, at: Date.now() }); };
  },
  photos() {
    if (!S.me) return;
    let l = [], now = '';                                   // now: 크게 보고 있는 사진
    const liked = p => (p.best || []).includes(S.me.uid), like = (b, p) => { b.textContent = `최고 ${(p.best || []).length || ''}`; b.setAttribute('aria-pressed', liked(p)); };
    live('photos', { n: 120 }, x => { l = x; const g = $('#pg'); if (!g) return;
      g.innerHTML = l.map(p => `<button class="ph" data-id="${esc(p.id)}"><img src="${esc(p.thumb)}" alt="${esc(p.text || p.name + '님이 올린 사진')}" loading="lazy">${(p.best || []).length ? `<span>최고 ${p.best.length}</span>` : ''}</button>`).join('') || '<p class="none">아직 사진이 없어요. 첫 사진을 올려 주세요.</p>';
      const b = $('#zoom[open] #zl'), p = b && l.find(y => y.id === now); p && like(b, p); });
    $('#pg').onclick = e => { const t = e.target.closest('.ph'), p = t && l.find(y => y.id === t.dataset.id); if (!p) return; now = p.id; zoom(p.src || p.thumb, p.blob);
      const z = $('#zoom'), r = z.querySelector('.row');
      r.insertAdjacentHTML('beforebegin', `<p class="cap">${p.text ? `<b>${esc(p.text)}</b> ` : ''}${esc(p.name)}</p>`);
      r.insertAdjacentHTML('afterbegin', '<button class="btn p" id="zl"></button>'); like($('#zl'), p);
      $('#zl').onclick = () => { const q = l.find(y => y.id === p.id); q && S.toggle('photos', p.id, 'best', !liked(q)).catch(() => toast('지금은 누를 수 없어요.')); };
      if (p.uid === S.me.uid || isT()) { r.insertAdjacentHTML('beforeend', '<button class="btn p" id="zd">지우기</button>'); $('#zd').onclick = ev => sure(ev.currentTarget, async () => { await S.del('photos', p.id); z.close(); p.blob && await S.delBlob(p.blob); }); } };
  },
  talk() {
    if (!S.me) return; els.clear(); const t = $('#ct'); t.value = draft; t.oninput = () => { draft = t.value; ls.set('draft', draft); };
    $('#log').addEventListener('load', () => { const g = $('#log'); if (g && g.scrollHeight - g.scrollTop - g.clientHeight < 520) g.scrollTop = g.scrollHeight; }, true);
    let last = []; live('chat', { n: 100 }, l => { last = l; drawLog(l); });
    t.onkeydown = e => { if (e.key === 'Enter' && !e.shiftKey && !e.isComposing && matchMedia('(pointer:fine)').matches) { e.preventDefault(); $('#cf').requestSubmit(); } };
    $('#cf').onsubmit = e => { e.preventDefault(); const x = t.value.trim(); if (!x) return; t.value = draft = ''; ls.set('draft', ''); busy('', () => say({ text: x })).then(() => { if ($('#cm')?.textContent && !t.value) t.value = draft = x; const g = $('#log'); g && (g.scrollTop = g.scrollHeight); }); };
    $('#ci').onclick = () => $('#cif').click(); $('#cx').onclick = () => $('#cxf').click(); $('#rec').onclick = record; $('#cp').onclick = () => { const t = $('#ctr'); t.hidden = !t.hidden; $('#cp').setAttribute('aria-expanded', !t.hidden); };
    $('#cif').onchange = e => { const f = [...e.target.files]; e.target.value = ''; busy('사진 보내는 중', async () => { for (const x of f) await say({ kind: 'photo', ...await imgPack(x) }); }); };
    $('#cxf').onchange = e => { const f = e.target.files[0]; e.target.value = ''; f && busy('파일 보내는 중', async () => say({ kind: 'file', fname: f.name.slice(0, 120), size: f.size, blob: await S.putBlob(f) })); };
    $('#log').onkeydown = e => { if (e.key === 'Enter' && e.target.matches('.bb')) e.target.click(); };
    $('.hd').onclick = e => { const r = e.target.dataset.room; if (!r) return; room = r; document.querySelectorAll('[data-room]').forEach(b => b.setAttribute('aria-pressed', b.dataset.room === r)); els.clear(); $('#log').replaceChildren(); drawLog(last); };
    $('#log').onclick = async e => {
      const el = e.target.closest('.m'), b = e.target.closest('button'), m = el?._m; if (!m) return; if (!b) { if (e.target.closest('.ln')) { const on = el.classList.contains('on'); document.querySelectorAll('.m.on').forEach(x => x.classList.remove('on')); el.classList.toggle('on', !on); if (!on) el.scrollIntoView({ block: 'nearest' }); } return; } const d = b.dataset;
      if (d.re) S.toggle('chat', m.id, d.re, !(m[d.re] || []).includes(S.me.uid)).catch(() => toast('지금은 누를 수 없어요.'));
      else if ('mdel' in d) sure(b, async () => { await S.del('chat', m.id); m.blob && await S.delBlob(m.blob); });
      else if ('rep' in d) sure(b, async () => { await S.add('reports', { uid: S.me.uid, name: S.me.name, at: Date.now(), ref: m.id, who: m.name, text: m.text || ({ photo: '사진', voice: '음성', file: '파일' })[m.kind] }); toast('선생님께 알렸어요.'); });
      else if ('zoom' in d) zoom(m.thumb, m.blob);
      else if ('voice' in d) { try { const a = document.createElement('audio'); a.controls = true; a.src = URL.createObjectURL(await S.getBlob(m.blob)); b.replaceWith(a); a.play().catch(() => {}); } catch (x) { toast(x.message); } }
      else if ('file' in d) { try { await save(await S.getBlob(m.blob), m.fname); } catch (x) { toast(x.message); } }
    };
  },
  pray() {
    if (!S.me) return;
    $('#prf').onsubmit = async e => { e.preventDefault(); const w = e.target.w.value, o = { text: $('#prt').value.trim(), at: Date.now(), uid: w === 'anon' ? '' : S.me.uid, name: w === 'anon' ? '' : S.me.name }; if (!o.text) return; try { await S.add(w === 't' ? 'prayersT' : 'prayers', o); e.target.reset(); toast(w === 't' ? '선생님께 전했어요.' : '기도제목을 올렸어요.'); } catch (x) { toast('올리지 못했어요. 다시 로그인해 주세요.'); } };
    const li = (p, c) => `<li><p>${esc(p.text)}</p><div class="row" style="justify-content:space-between"><b>${esc(p.name || '이름 없이')}</b><span class="row">${c === 'prayers' ? `<button class="tag" data-a="${p.id}" aria-pressed="${(p.amen || []).includes(S.me.uid)}">기도했어요 ${(p.amen || []).length || ''}</button>` : ''}${isT() || p.uid === S.me.uid ? `<button class="tag" data-del="${c}/${p.id}">지우기</button>` : ''}</span></div></li>`;
    live('prayers', { n: 80 }, l => { const u = $('#pl'); if (!u) return; u.innerHTML = l.map(p => li(p, 'prayers')).join('') || '<li><p>아직 기도제목이 없어요.</p></li>'; u.onclick = e => { const i = e.target.dataset.a; if (i) S.toggle('prayers', i, 'amen', !(l.find(p => p.id === i).amen || []).includes(S.me.uid)).catch(() => toast('지금은 누를 수 없어요.')); }; });
    if (isT()) live('prayersT', { n: 80 }, l => { const u = $('#pt'); u && (u.innerHTML = `<h2 style="margin:56px 0 20px">선생님에게만 온 기도제목</h2><ul class="pr">${l.map(p => li(p, 'prayersT')).join('') || '<li><p>아직 없어요.</p></li>'}</ul>`); });
  },
  calendar() {
    const mo = V.cm.getMonth() + 1, draw = l => {
      const b = l.filter(x => x.m === mo).sort((a, c) => a.d - c.d), t = $('#tree'); if (!t) return;
      $('#bm').innerHTML = !S.me ? '가입하면 이번 달 생일인 사람을 볼 수 있어요.' : b.length ? b.map(x => `<b>${esc(x.name)}</b> ${mo}월 ${x.d}일${isT() ? ` <button class="tag" data-del="birthdays/${x.id}">지우기</button>` : ''}`).join('<br>') : '이번 달에는 등록된 생일이 없어요. 선생님이 관리 탭에서 더할 수 있어요.';
      t.innerHTML = treeSvg(40, b.map(x => x.name.slice(0, 5)).concat(b.length ? [] : [' ']).filter(x => x.trim() || !b.length).map(x => x.trim() ? x : `${mo}월`)); };
    draw([]); if (S.me) live('birthdays', { by: 'd', dir: 'asc' }, draw);
  },
  teacher() {
    if (!isT()) return; let old = [], ext = [];
    let ad = dayNo(); ad -= (ad % 7 + 4) % 7; let at = [];
    const drawA = () => { if (!$('#al')) return; const d = new Date(ad * 864e5), on = new Set(at.filter(a => a.day === ad).map(a => a.name)), L = [...new Set([...old, ...on])]; $('#ad').textContent = `${d.getUTCMonth() + 1}월 ${d.getUTCDate()}일 (일)`; $('#an').textContent = `${on.size}명 출석`; $('#al').innerHTML = L.map(n => `<label class="chk"><input type="checkbox" data-n="${esc(n)}" ${on.has(n) ? 'checked' : ''}>${esc(n)}</label>`).join('') || '<p>가입을 승인하면 여기에 이름이 나와요.</p>'; };
    $('#a0').onclick = () => { ad -= 7; drawA(); }; $('#a1').onclick = () => { ad += 7; drawA(); };
    $('#al').onchange = e => { const n = e.target.dataset.n, i = attendId(ad, n); (e.target.checked ? S.set('attend', i, { name: n, day: ad, at: Date.now() }) : S.del('attend', i)).catch(() => { toast('저장하지 못했어요.'); drawA(); }); };
    $('#ax').onclick = () => { const y = new Date().getFullYear(), ds = [...new Set(at.filter(a => yearOf(a.day) === y).map(a => a.day))].sort((a, b) => a - b), has = new Set(at.map(a => a.day + '_' + a.name)), L = [...new Set([...old, ...at.map(a => a.name)])]; const t = [['이름', ...ds.map(d => new Date(d * 864e5).toISOString().slice(0, 10)), '합계'], ...L.map(n => { const r = ds.map(d => has.has(d + '_' + n) ? 'O' : ''); return [n, ...r, r.filter(Boolean).length]; })].map(r => r.join('\t')).join('\n'); navigator.clipboard.writeText(t).then(() => toast('출석부를 복사했어요.'), () => toast('복사가 안 돼요. 브라우저에서 다시 시도해 주세요.')); };
    live('attend', { by: 'day' }, l => { at = l; drawA(); });
    live('roster', { by: 'name', dir: 'asc' }, l => { ext = l.map(x => x.name); V.drawM(); });
    V.drawM = () => {
      const ok = D.members.filter(m => m.ok), cnt = n => ok.filter(m => m.name === n).length;
      old = [...new Set([...ok.filter(m => m.role === 'student').map(m => m.name), ...ext])].sort(); drawA(); if (!$('#jw')) return;
      $('#jw').innerHTML = waiting().map(m => `<li class="row"><input aria-label="신청한 이름" value="${esc(m.name)}" maxlength="20" style="flex:1 1 130px;min-height:46px;padding:10px 14px;border:1px solid #1f1c1980;border-radius:3px;background:var(--paper)"><b class="tag" style="display:grid;place-items:center;${m.role === 'teacher' ? 'background:var(--olive)' : ''}">${m.role === 'teacher' ? '선생님' : '학생'}</b><button class="btn c s" data-ok="${esc(m.id)}">승인</button><button class="tag" data-no="${esc(m.id)}">거절</button>${cnt(m.name) ? '<span class="small" style="flex-basis:100%">이미 있는 이름이에요. 휴대폰을 바꿨거나 이름이 같은 친구일 수 있어요.</span>' : ''}</li>`).join('') || '<li>기다리는 신청이 없어요.</li>';
      $('#jm').innerHTML = ok.sort((a, b) => a.name > b.name ? 1 : -1).map(m => `<li class="row" style="justify-content:space-between"><b>${esc(m.name)}${m.role === 'admin' ? ' (대표 선생님)' : m.role === 'teacher' ? ' 선생님' : ''}</b>${m.id === S.me.uid ? '' : `<button class="tag" data-no="${esc(m.id)}">내보내기</button>`}</li>`).join('');
    };
    if (isA()) for (const u of ['#jw', '#jm']) $(u).onclick = e => { const b = e.target, d = b.dataset; if (d.ok) { const n = b.parentNode.querySelector('input').value.replace(/[\s/]/g, ''); const t = D.members.find(m => m.id === d.ok).role === 'teacher'; n && (t ? S.set('teachers', n, { name: n }) : Promise.resolve()).then(() => S.set('members', d.ok, { name: n, ok: true })).then(() => toast(`${n}님을 승인했어요.`), () => toast('승인하지 못했어요. 인터넷을 확인해 주세요.')); } else if (d.no) { const m = D.members.find(x => x.id === d.no); sure(b, async () => { if (m.ok && m.role === 'teacher') await S.del('teachers', m.name); await S.del('members', m.id); }); } };
    const act = (b, f, m) => { b.disabled = true; return f().then(() => toast(m)).catch(x => toast(x.code ? '저장하지 못했어요. 인터넷과 로그인을 확인해 주세요.' : x.message)).finally(() => b.disabled = false); };
    const form = (id, f, m, keep) => { const el = $(id); el && (el.onsubmit = e => { e.preventDefault(); act(el.querySelector('button.c'), async () => { await f(); keep || el.reset(); }, m); }); }, v = i => $(i).value.trim();
    form('#fs', async () => { const f = $('#sf').files[0], u = v('#su'); if (!f && !/^https:\/\//.test(u)) throw Error('애니메이션 파일을 고르거나 https로 시작하는 링크를 넣어 주세요.'); const o = { title: v('#st'), ref: v('#sr'), date: v('#sd'), hold: $('#sh').checked, at: Date.now() }; Object.assign(o, await pic('#sc', 'cover')); f ? o.blob = await S.putBlob(f, true) : o.url = u; await S.add('sermons', o); }, '설교를 올렸어요.');
    form('#fx', () => { const n = v('#xn').replace(/[\s/]/g, ''); return S.set('roster', n, { name: n }); }, '출석부에 더했어요.');
    form('#fv', () => S.set('verses', v('#vd'), { ref: v('#vr'), text: v('#vt'), easy: v('#ve'), date: v('#vd') }), '말씀을 저장했어요.');
    form('#fy', () => { const m = v('#yu').match(/(?:v=|youtu\.be\/|shorts\/|live\/|embed\/)([\w-]{11})/); if (!m) throw Error('유튜브 영상 링크가 아니에요. 영상의 공유 버튼에서 복사해 주세요.'); return S.add('videos', { vid: m[1], title: v('#yt'), at: Date.now() }); }, '영상을 올렸어요.');
    const drawSkip = () => $('#sk').innerHTML = (D.settings.skip || []).filter(d => d >= today()).sort().map(d => `<li class="row" style="justify-content:space-between"><b>${mdw(d)}</b><button class="tag" type="button" data-unskip="${d}">다시 하기</button></li>`).join('') || '<li>없어요.</li>';
    V.drawSkip = drawSkip; drawSkip();
    form('#fk', () => S.set('settings', 'site', { skip: [...new Set([...(D.settings.skip || []), v('#kd')])] }), '쉬는 날로 표시했어요.');
    form('#fb', () => S.add('birthdays', { name: v('#bn'), m: +v('#bmo'), d: +v('#bd') }), '생일을 더했어요.');
    $('#wf').value = D.settings.flow || '찬양, 기도, 말씀, 나눔'; $('#wl').checked = !!D.settings.lock;
    form('#fw', () => S.set('settings', 'site', { flow: v('#wf'), lock: $('#wl').checked }), '저장했어요.', 1);
    form('#fc', () => S.setCodes({ teacher: v('#cc') }), '비밀번호를 바꿨어요.');
    live('reports', { n: 50 }, l => { $('#rn').textContent = l.length || ''; $('#rl').innerHTML = l.map(r => `<li><b>${esc(r.who)}</b>님의 글: ${esc(r.text)}<div class="row" style="margin-top:8px"><span class="dim">${esc(r.name)} 신고</span><button class="tag" data-del="chat/${esc(r.ref)}" data-also="reports/${r.id}">글 지우기</button><button class="tag" data-del="reports/${r.id}">괜찮아요</button></div></li>`).join('') || '<li>신고된 글이 없어요.</li>'; });
  }
};
// 지우기처럼 되돌릴 수 없는 버튼은 한 번 더 누르게 한다
function sure(b, f) { if (b._s) { b._s = 0; return f().catch(() => toast('지우지 못했어요.')); } const t = b.textContent; b._s = 1; b.textContent = '한 번 더 누르기'; setTimeout(() => { b._s = 0; b.isConnected && (b.textContent = t); }, 3000); }

function route(keep) {
  const h = location.hash.slice(1), n = !/^draw/.test(h) && typeof V[h] === 'function' ? h : 'home';
  if (rec) rec.cancel();
  if (n !== view) { V.wd = null; V.cm = null; V.ty = null; }
  offs.forEach(f => f()); offs = []; const y = scrollY; view = n; $('#v').innerHTML = V[n](); AFTER[n]?.();
  if (!keep) scrollTo(0, 0); else scrollTo(0, y);
  $('#menu').hidden = true; document.body.style.overflow = ''; $('footer').hidden = n === 'talk'; chrome();
}
function chrome() {
  const a = (k, t) => `<a href="#${k}" ${k === view ? 'aria-current="page"' : ''}>${t}</a>`;
  $('#nav').innerHTML = NAV.slice(1, 9).map(x => a(...x)).join('');
  $('#tabs').innerHTML = [['tree', '나무'], ['word', '말씀'], ['sermon', '설교'], ['talk', '톡'], ['give', '헌금']].map(x => a(...x)).join('') + '<button data-menu>전체</button>';
  $('#ml').innerHTML = [...NAV, ['teacher', '관리']].map(x => `<li>${a(...x)}</li>`).join('');
  $('#lg').textContent = S.me ? S.me.name + (isA() && waiting().length ? ` (신청 ${waiting().length})` : '') : S.pend ? '승인 기다리는 중' : '가입 / 로그인';
  $('#fi').innerHTML = `<p style="font-weight:700;font-size:19px">상락교회 중고등부</p><p>${C.when}, 2층 중고등부실</p><p>금요기도회 저녁 7시 50분, 3층 본당</p><p>${C.address}</p><p><a href="tel:${C.phone}">${C.phone}</a></p>`;
  $('#fg').innerHTML = `<p class="k">헌금 계좌, ${SITE.giving.bank}</p><p class="n">${SITE.giving.number}</p><p style="margin-top:10px"><button class="btn p s" data-copy="${SITE.giving.number.replace(/-/g, '')}">계좌번호 복사</button></p><p style="margin-top:26px"><a href="#teacher">선생님 관리</a></p>`;
}
function popups() {
  const q = notices().filter(n => n.popup && ((n.until || '9') >= today()) && ls.get('hide', {})[n.id] !== today()).slice(0, 3), p = $('#pop');
  const next = () => { const n = q.shift(); if (!n) return p.open && p.close(); p.innerHTML = n.img ? `<div class="card im"><img src="${esc(n.img)}" alt="${esc(n.title + '. ' + n.text)}">${n.at ? `<h2>${esc(n.title)}</h2>${n.text ? `<p class="t">${esc(n.text)}</p>` : ''}` : ''}<div class="k"><button class="btn p" id="ph">오늘 그만 보기</button><button class="btn c" id="pc" autofocus>닫기</button></div></div>` : `<div class="card"><img class="deco" src="img/logo.png" alt="상락교회"><h2>${esc(n.title)}</h2><p class="t">${esc(n.text)}</p><div class="k"><button class="btn p" id="ph">오늘 그만 보기</button><button class="btn" id="pc" autofocus>닫기</button></div></div>`; $('#pc').onclick = next; $('#ph').onclick = () => { const h = ls.get('hide', {}); h[n.id] = today(); ls.set('hide', h); next(); }; p.open || p.showModal(); }; next();
}
function login(role = 'student') {
  const d = $('#login'), show = () => d.open || d.showModal();
  if (S.me || S.pend) {
    d.innerHTML = `<div class="card"><h2>${esc(S.me?.name || S.pend)}</h2><p>${S.me ? (isT() ? '선생님으로 들어와 있어요.' : '들어와 있어요. 이 기기에서는 다시 로그인하지 않아도 돼요.') : '가입을 신청했어요. 선생님이 승인하면 바로 열려요. 이 기기에서 기다리면 돼요.'}</p>${isT() ? '<a class="btn c" href="#teacher" data-x>관리 열기</a>' : ''}<button class="btn" id="lo">${S.me ? '로그아웃' : '신청 취소'}</button>${S.live && S.me && !isT() ? '<p class="small">로그아웃하면 다시 승인을 받아야 해요.</p>' : ''}<button class="btn p" data-x>닫기</button></div>`;
    show(); $('#lo').onclick = e => { const m = S.me ? '로그아웃했어요.' : '신청을 취소했어요.', go = async () => { await S.logout(); d.close(); toast(m); }; S.live ? sure(e.target, go) : go(); }; return;
  }
  const first = S.live && !D.settings.ready, t = role === 'teacher', pw = first || role === 'in';
  d.innerHTML = `<form class="card" id="lf"><h2>${first ? '처음 설정' : pw ? '선생님 로그인' : '가입 신청'}</h2>${first || pw ? '' : `<div class="seg"><button type="button" data-r="student" aria-pressed="${!t}">학생</button><button type="button" data-r="teacher" aria-pressed="${t}">선생님</button></div>`}<p>${first ? '대표 선생님 이름과 비밀번호를 정하면 홈페이지가 시작돼요. 이 비밀번호로 가입을 승인해요. 맨 처음 한 번만 보여요.' : pw ? '가입이 승인된 선생님은 이름과 비밀번호로 들어와요.' : '처음 한 번만 하면 돼요. 대표 선생님이 승인하면 이 기기에서는 늘 들어와 있어요.'}</p><label class="field">이름<input id="ln" maxlength="20" autocomplete="name" placeholder="홍길동" required></label>${pw ? `<label class="field">비밀번호<input id="lc" type="password" minlength="${first ? 6 : 4}" required autocomplete="current-password"></label>` : ''}${S.live ? '' : `<p class="small">미리보기: 학생 화면은 이름에 홍길동을 넣으면 바로 들어가요. 선생님 화면은 ‘이미 승인된 선생님’에서 아무 이름과 비밀번호 0000을 넣으세요.</p>`}<p class="msg" id="lm" role="alert"></p><button class="btn c">${first ? '시작하기' : pw ? '들어가기' : '가입 신청'}</button>${first ? '' : `<button type="button" class="btn p" data-r="${pw ? 'student' : 'in'}">${pw ? '처음이라면 가입 신청' : '이미 승인된 선생님'}</button>`}<button type="button" class="tag" data-x>닫기</button></form>`;
  show(); d.querySelectorAll('[data-r]').forEach(b => b.onclick = () => { const n = $('#ln').value; login(b.dataset.r); $('#ln').value = n; });
  $('#lf').onsubmit = async e => { e.preventDefault(); const b = e.target.querySelector('.btn.c'), o = { name: $('#ln').value.replace(/[\s/]/g, ''), role: t ? 'teacher' : 'student', code: $('#lc')?.value }; if (!o.name) return; b.disabled = true; $('#lm').textContent = ''; try { await (first ? S.setup(o) : pw ? S.login(o) : S.join(o)); d.close(); toast(pw ? `${o.name} 선생님, 반가워요!` : S.me ? `${o.name}님, 반가워요!` : '대표 선생님께 신청을 보냈어요.'); } catch (x) { $('#lm').textContent = x.code ? '설정하지 못했어요. 이미 시작된 홈페이지라면 새로고침해 주세요.' : x.message; } b.disabled = false; };
}

document.addEventListener('click', e => {
  const b = e.target.closest('button,a'); if (!b) return; const d = b.dataset;
  if ('login' in d) want = '', login(d.login || 'student');
  else if ('menu' in d) openMenu();
  else if ('write' in d) writeNotice(d.write);
  else if ('photo' in d) addPhotos();
  else if (d.day) daySheet(d.day);
  else if (d.evedit) { const e = D.events.find(x => x.id === d.evedit); e && daySheet(e.date, e.id); }
  else if ('x' in d) b.closest('dialog').close();
  else if (d.sermon) play(d.sermon);
  else if (d.share) { const s = sermons().find(x => x.id === d.share); room = 'word'; draft = `${s.title} (${s.ref}) `; location.hash = 'talk'; }
  else if (d.skip || d.unskip) S.set('settings', 'site', { skip: d.skip ? [...new Set([...(D.settings.skip || []), d.skip])] : D.settings.skip.filter(x => x !== d.unskip) }).then(() => toast(d.skip ? `${md(d.skip)} 기도회는 쉬는 걸로 표시했어요.` : '다시 일정에 넣었어요.'), () => toast('저장하지 못했어요.'));
  else if (d.card) verseCard(d.card);
  else if (d.keep) { const k = ls.get('kept', []), on = k.includes(d.keep); ls.set('kept', on ? k.filter(x => x !== d.keep) : [d.keep, ...k]); toast(on ? '담아 둔 말씀에서 뺐어요.' : '말씀 탭에 담아 뒀어요.'); route(1); }
  else if (d.wd) { const x = V.wd || new Date(); V.wd = new Date(x.getFullYear(), x.getMonth(), x.getDate() + +d.wd); route(1); }
  else if (d.ty) { V.ty = +d.ty; route(1); }
  else if (d.cm) { V.cm = new Date(V.cm.getFullYear(), V.cm.getMonth() + +d.cm, 1); route(1); }
  else if ('open' in d) { const c = b.nextElementSibling; c.hidden = !c.hidden; b.setAttribute('aria-expanded', !c.hidden); }
  else if (d.copy) navigator.clipboard.writeText(d.copy).then(() => toast('계좌번호를 복사했어요.'), () => toast('복사가 안 돼요. 번호를 길게 눌러 복사해 주세요.'));
  else if (d.del) { const [c, i] = d.del.split('/'); sure(b, async () => { const x = c === 'sermons' && D.sermons.find(s => s.id === i); await S.del(c, i); x?.blob && await S.delBlob(x.blob); if (d.also) await S.del(...d.also.split('/')); toast('지웠어요.'); }); }
});
const openMenu = () => { $('#menu').hidden = false; document.body.style.overflow = 'hidden'; $('#mclose').focus(); };
const closeMenu = () => { $('#menu').hidden = true; document.body.style.overflow = ''; $('#mopen').focus(); };
$('#mopen').onclick = openMenu; $('#mclose').onclick = closeMenu; $('#lg').onclick = () => { want = ''; login(); };
$('#menu').addEventListener('click', e => { const a = e.target.closest('a'); if (a && a.hash === location.hash) closeMenu(); });
addEventListener('keydown', e => { if (e.key !== 'Escape') return; if (!$('#sv').hidden) $('#sv').lastChild.click(); else if (!$('#menu').hidden) closeMenu(); });

/* ── 시작 ── */
document.addEventListener('error', e => { if (e.target.matches?.('.th img')) e.target.remove(); }, true);
(async () => {
  try { S = await makeStore(); } catch (e) { $('#v').innerHTML = '<section class="band"><h2>연결이 안 돼요</h2><p>인터넷을 확인하고 새로고침해 주세요.</p></section>'; return; }
  $('#pv').hidden = S.live; if (!S.live) document.documentElement.style.setProperty('--pv', $('#pv').offsetHeight + 'px'); route(); addEventListener('hashchange', () => route());
  // 글을 쓰는 중인 화면은 다시 그리지 않는다
  const again = () => { if (['home', 'worship', 'word', 'sermon', 'tube', 'news', 'calendar'].includes(view)) route(1); };
  let who, was = ''; S.start(() => { const m = S.me, k = (m ? m.uid + m.role + m.name : '') + '|' + S.pend; if (k === who) return; who = k; if (m && was === m.name) toast(`승인됐어요! ${m.name}님, 반가워요.`); was = S.pend; route(1); watchMine(); watchJoin(); if (m && want) { want = ''; setTimeout(addPhotos, 400); } });
  pullVideos(); setInterval(pullVideos, 3e5);
  const size = () => { const e = document.documentElement.style; e.setProperty('--hh', $('#top').offsetHeight + 'px'); e.setProperty('--th', $('#tabs').offsetHeight + 'px'); }; const ro = new ResizeObserver(size); ro.observe($('#top')); ro.observe($('#tabs'));
  setInterval(checkIn, 60000); document.addEventListener('visibilitychange', () => { if (!document.hidden) { checkIn(); pullVideos(); } });
  let pop = 0; const w = S.live ? 1 : 0;
  S.on('notices', { n: 30 }, l => { D.notices = l; again(); const k = l.map(x => x.id).join(); if (k !== pop) { const firstRun = pop === 0; pop = k; if (firstRun || view !== 'teacher') popups(); } });
  S.on('sermons', { by: 'date', n: 60 }, l => { D.sermons = l; again(); });
  S.on('videos', { by: 'at', n: 60 }, l => { D.videos = l; again(); });
  S.on('events', { by: 'date', dir: 'asc' }, l => { D.events = l; again(); });
  S.on('verses', { by: 'date' }, l => { D.verses = l; again(); });
  S.onDoc('settings', 'site', s => { D.settings = s || {}; again(); view === 'teacher' && isT() && V.drawSkip?.(); });
})();
}
