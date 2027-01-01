/* 저장소: Firebase(모두 함께) 또는 이 기기(미리보기). 화면 코드는 둘을 똑같이 쓴다.
   on(모음,{n,by,dir},cb) 실시간 구독 · add · set · del · toggle(내 이름을 목록에 넣고 빼기) · putBlob/getBlob 파일 */
const PART = 700 * 1024;               // 파일을 나눠 담는 한 조각 크기
const MAX = 8 * 1024 * 1024;           // 파일 하나 최대 크기
const rid = () => Date.now().toString(36) + Math.random().toString(36).slice(2, 8);

async function firebaseStore(cfg) {
  const V = 'https://www.gstatic.com/firebasejs/12.0.0/';
  const [A, U, F] = await Promise.all([import(V + 'firebase-app.js'), import(V + 'firebase-auth.js'), import(V + 'firebase-firestore.js')]);
  return firebaseStoreWith(cfg, A, U, F);
}
function firebaseStoreWith(cfg, A, U, F) {
  const app = A.initializeApp(cfg), auth = U.getAuth(app), db = F.getFirestore(app);
  const D = (c, i) => F.doc(db, c, i);
  const S = { live: true, me: null, pend: '', MAX, db, auth };
  const fail = e => { console.warn(e.code || e.message); };
  S.start = cb => {
    let off;
    U.onAuthStateChanged(auth, u => {
      off && off(); off = null;
      const put = m => { S.me = m && m.ok ? { uid: u.uid, ...m } : null; S.pend = m && !m.ok ? m.name : ''; cb(); };
      if (!u) return put(null);
      off = F.onSnapshot(D('members', u.uid), s => put(s.exists() ? s.data() : null), e => { fail(e); put(null); });
    });
  };
  S.on = (c, o, cb) => {
    const q = o.eq ? [F.where(...[o.eq[0], '==', o.eq[1]])] : [F.orderBy(o.by || 'at', o.dir || 'desc')]; if (o.n) q.push(F.limit(o.n));
    return F.onSnapshot(F.query(F.collection(db, c), ...q), s => cb(s.docs.map(d => ({ id: d.id, ...d.data() }))), e => { fail(e); cb([], e); });
  };
  S.onDoc = (c, i, cb) => F.onSnapshot(D(c, i), s => cb(s.exists() ? { id: i, ...s.data() } : null), e => { fail(e); cb(null, e); });
  S.add = async (c, o) => { const i = rid(); await F.setDoc(D(c, i), o); return i; };
  S.set = (c, i, o) => F.setDoc(D(c, i), o, { merge: true });
  S.del = (c, i) => F.deleteDoc(D(c, i));
  S.toggle = (c, i, f, on) => F.updateDoc(D(c, i), { [f]: on ? F.arrayUnion(S.me.uid) : F.arrayRemove(S.me.uid) });
  S.putBlob = async (b, pub = false) => {
    if (b.size > MAX) throw Error('파일이 너무 커요. 8MB까지 올릴 수 있어요.');
    const id = rid(), n = Math.ceil(b.size / PART);
    await F.setDoc(D('blobs', id), { owner: S.me.uid, pub, n, type: b.type || '', size: b.size });
    for (let k = 0; k < n; k++) await F.setDoc(F.doc(db, 'blobs', id, 'parts', String(k)), { owner: S.me.uid, pub, d: F.Bytes.fromUint8Array(new Uint8Array(await b.slice(k * PART, (k + 1) * PART).arrayBuffer())) });
    return id;
  };
  S.getBlob = async id => {
    const h = await F.getDoc(D('blobs', id)); if (!h.exists()) throw Error('지워진 파일이에요.');
    const p = await Promise.all([...Array(h.data().n)].map((_, k) => F.getDoc(F.doc(db, 'blobs', id, 'parts', String(k)))));
    return new Blob(p.map(x => x.data().d.toUint8Array()), { type: h.data().type });
  };
  S.delBlob = async id => {
    const h = await F.getDoc(D('blobs', id)); if (!h.exists()) return;
    for (let k = 0; k < h.data().n; k++) await F.deleteDoc(F.doc(db, 'blobs', id, 'parts', String(k)));
    await F.deleteDoc(D('blobs', id));
  };
  // 처음: 이름으로 가입 신청(ok:false) → 대표 선생님이 승인. 선생님은 그다음부터 새 기기에서도 이름+비밀번호로 들어온다.
  const into = async f => {
    try { if (!auth.currentUser) await U.signInAnonymously(auth); return await f(auth.currentUser.uid); }
    catch (e) { if (e.code && e.code !== 'permission-denied') throw Error('연결이 안 돼요. 인터넷을 확인하고 다시 눌러 주세요.'); throw e.code ? Error('할 수 없어요. 새로고침하고 다시 해 주세요.') : e; }
  };
  S.join = ({ name, role }) => into(uid => F.setDoc(D('members', uid), { name, role, ok: false, at: Date.now() }));
  S.login = ({ name, code }) => into(async uid => {
    for (const role of ['admin', 'teacher']) {
      try { await F.setDoc(D('joins', uid), { name, role, code }); } catch (e) { if (e.code !== 'permission-denied') throw e; continue; }
      return F.setDoc(D('members', uid), { name, role, ok: true, at: Date.now() });
    }
    throw Error('아직 승인되지 않은 이름이거나 비밀번호가 달라요.');
  });
  S.logout = async () => { try { await F.deleteDoc(D('members', auth.currentUser.uid)); } catch (e) { fail(e); } await U.signOut(auth); };
  S.setup = async ({ name, code }) => {          // 맨 처음 한 번: 선생님 비밀번호 정하기
    if (!auth.currentUser) await U.signInAnonymously(auth);
    await F.setDoc(D('secret', 'codes'), { admin: code, teacher: '1234', name });
    await S.login({ name, code });
    await F.setDoc(D('settings', 'site'), { ready: true }, { merge: true });
  };
  S.setCodes = o => F.updateDoc(D('secret', 'codes'), o);
  return S;
}

function localStore() {
  const S = { live: false, me: null, pend: '', MAX }, mem = {}, subs = new Set();
  let idb; const bc = 'BroadcastChannel' in self ? new BroadcastChannel('sangrak') : null;
  const ready = new Promise(r => {
    try {
      const q = indexedDB.open('sangrak-youth', 1);
      q.onupgradeneeded = () => q.result.createObjectStore('kv');
      q.onsuccess = () => { idb = q.result; r(); }; q.onerror = () => r();
    } catch (e) { r(); }
  });
  const get = async k => { await ready; if (!idb) return mem[k]; return new Promise(r => { const q = idb.transaction('kv').objectStore('kv').get(k); q.onsuccess = () => r(q.result); q.onerror = () => r(mem[k]); }); };
  const put = async (k, v) => { await ready; mem[k] = v; if (!idb) return; return new Promise((r, j) => { const t = idb.transaction('kv', 'readwrite'); v === undefined ? t.objectStore('kv').delete(k) : t.objectStore('kv').put(v, k); t.oncomplete = r; t.onerror = () => j(Error('이 기기에 저장할 공간이 모자라요.')); }); };
  const all = async c => (await get('c:' + c)) || (window.SAMPLE && SAMPLE[c]) || [];
  let chain = Promise.resolve();
  const change = (c, f) => chain = chain.catch(() => {}).then(async () => { await put('c:' + c, f([...await all(c)])); ping(c); bc && bc.postMessage(c); });
  const ping = c => { subs.forEach(s => s.c === c && s.run()); if (c === 'members') who(); };
  if (bc) bc.onmessage = e => ping(e.data);
  let tell = () => {};
  const who = async () => { const u = await get('me'), m = (await all('members')).find(x => x.id === u); S.me = m && m.ok ? { uid: m.id, ...m } : null; S.pend = m && !m.ok ? m.name : ''; tell(); };
  S.start = cb => { tell = cb; return who(); };
  S.on = (c, o, cb) => {
    const k = o.by || 'at', d = o.dir === 'asc' ? 1 : -1;
    const s = { c, run: async () => { const l = (await all(c)).filter(x => !o.eq || x[o.eq[0]] === o.eq[1]).sort((a, b) => (a[k] > b[k] ? 1 : a[k] < b[k] ? -1 : 0) * d); subs.has(s) && cb(o.n ? l.slice(0, o.n) : l); } };
    subs.add(s); s.run(); return () => subs.delete(s);
  };
  S.onDoc = (c, i, cb) => S.on(c, { by: 'id' }, l => cb(l.find(x => x.id === i) || null));
  S.add = async (c, o) => { const id = rid(); await change(c, l => [...l, { ...o, id }]); return id; };
  S.set = (c, i, o) => change(c, l => { const k = l.findIndex(x => x.id === i); k < 0 ? l.push({ ...o, id: i }) : l[k] = { ...l[k], ...o }; return l; });
  S.del = (c, i) => change(c, l => l.filter(x => x.id !== i));
  S.toggle = (c, i, f, on) => change(c, l => l.map(x => x.id === i ? { ...x, [f]: on ? [...new Set([...(x[f] || []), S.me.uid])] : (x[f] || []).filter(u => u !== S.me.uid) } : x));
  S.putBlob = async b => { if (b.size > MAX) throw Error('파일이 너무 커요. 8MB까지 올릴 수 있어요.'); const id = rid(); await put('b:' + id, b); return id; };
  S.getBlob = async id => { const b = await get('b:' + id); if (!b) throw Error('지워진 파일이에요.'); return b; };
  S.delBlob = id => put('b:' + id, undefined);
  // 미리보기의 대표 선생님은 이름 상관없이 비밀번호 0000
  S.join = async ({ name, role }) => {
    const id = role + ':' + name; await put('me', id);
    if (id === 'student:홍길동') return S.set('members', id, { name, role, ok: true, at: Date.now() }).then(who);   // 미리보기 체험용
    if ((await all('members')).some(m => m.id === id && (role === 'student' || !m.ok))) return who();
    await S.set('members', id, { name, role, ok: false, at: Date.now() });
  };
  S.login = async ({ name, code }) => {
    const id = (code === '0000' ? 'admin:' : 'teacher:') + name;
    if (code === '0000') await S.set('members', id, { name, role: 'admin', ok: true, at: Date.now() });
    else if (code !== '1234' || !(await all('members')).some(m => m.id === id && m.ok)) throw Error('아직 승인되지 않은 이름이거나 비밀번호가 달라요.');
    await put('me', id); await who();
  };
  S.logout = async () => { await put('me', undefined); await who(); };
  S.setCodes = async () => {};
  return S;
}
window.makeStore = () => SITE.firebase ? firebaseStore(SITE.firebase) : Promise.resolve(localStore());
