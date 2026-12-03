'use strict';

/* ============================================================
   KARİYER MODU — Mobil Futbol Kariyer Oyunu
   Tek dosya, kayıt localStorage'da tutulur.
   ============================================================ */

const LS_KEY = 'fk_save_v1';
const TOTAL_WEEKS = 12;

/* ---------------- yardımcılar ---------------- */
const $ = (s) => document.querySelector(s);
const rnd = (a, b) => a + Math.random() * (b - a);
const ri = (a, b) => Math.floor(rnd(a, b + 1));
const pick = (a) => a[Math.floor(Math.random() * a.length)];
const clamp = (v, a, b) => Math.max(a, Math.min(b, v));
const fmt = (n) => new Intl.NumberFormat('tr-TR').format(Math.round(n));
const esc = (s) => String(s).replace(/[&<>"]/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;' }[c]));

/* ---------------- kulüpler ---------------- */
const CLUBS = [
  { id: 'akdeniz',  name: 'Akdeniz Spor',     tier: 1, prestige: 56, color: '#0ea5e9' },
  { id: 'anadolu',  name: 'Anadolu Gücü',     tier: 1, prestige: 58, color: '#f59e0b' },
  { id: 'karadeniz',name: 'Karadeniz FK',     tier: 1, prestige: 60, color: '#22c55e' },
  { id: 'bogaz',    name: 'Boğaz SK',         tier: 1, prestige: 62, color: '#ef4444' },
  { id: 'ankara',   name: 'Ankara Yıldız',    tier: 1, prestige: 64, color: '#a855f7' },
  { id: 'ege',      name: 'Ege United',       tier: 2, prestige: 70, color: '#14b8a6' },
  { id: 'bavyera',  name: 'Bavyera 04',       tier: 2, prestige: 72, color: '#f97316' },
  { id: 'lizbon',   name: 'Lizbon Deniz',     tier: 2, prestige: 74, color: '#3b82f6' },
  { id: 'ams',      name: 'Amsterdam Kanal',  tier: 2, prestige: 75, color: '#e11d48' },
  { id: 'marsilya', name: 'Marsilya Liman',   tier: 2, prestige: 76, color: '#8b5cf6' },
  { id: 'roma',     name: 'Roma Kartal',      tier: 2, prestige: 77, color: '#facc15' },
  { id: 'londra',   name: 'Londra Mavi',      tier: 2, prestige: 78, color: '#0ea5e9' },
  { id: 'milan',    name: 'Milano Siyah',     tier: 3, prestige: 84, color: '#e11d48' },
  { id: 'manc',     name: 'Manchester Kızıl', tier: 3, prestige: 85, color: '#dc2626' },
  { id: 'paris',    name: 'Paris Işık',       tier: 3, prestige: 86, color: '#6366f1' },
  { id: 'munih',    name: 'Münih Kırmızı',    tier: 3, prestige: 87, color: '#b91c1c' },
  { id: 'katalan',  name: 'Katalan Dev',      tier: 3, prestige: 88, color: '#2563eb' },
  { id: 'madrid',   name: 'Madrid Kraliyet',  tier: 3, prestige: 90, color: '#eab308' },
];
const TIER_NAME = { 1: 'Süper Lig', 2: 'Avrupa Ligi', 3: 'Şampiyonlar Ligi' };

/* ---------------- pozisyonlar ---------------- */
const POS = {
  'Forvet':     { short: 'FV', w: { sut: .42, dribling: .20, hiz: .20, pas: .10, fizik: .08 }, keys: ['sut', 'hiz'] },
  'Kanat':      { short: 'KN', w: { hiz: .30, dribling: .30, sut: .22, pas: .12, fizik: .06 }, keys: ['hiz', 'dribling'] },
  'Orta Saha':  { short: 'OS', w: { pas: .40, dribling: .22, sut: .14, hiz: .14, fizik: .10 }, keys: ['pas', 'dribling'] },
  'Defans':     { short: 'DF', w: { fizik: .38, pas: .24, hiz: .22, dribling: .16 }, keys: ['fizik', 'hiz'] },
};
const STAT_LABEL = { sut: 'Şut', pas: 'Pas', dribling: 'Dribling', hiz: 'Hız', fizik: 'Fizik' };

/* ---------------- hatalar (simüle edilen bug'lar) ---------------- */
const BUGS = [
  { id: 'ovr',     title: 'OVR hesabı şişiyor',        sev: 'mid',  desc: 'Profil kartındaki genel puan gerçek değerden +6 fazla görünüyor.' },
  { id: 'shot',    title: 'Şut isabeti düşük',          sev: 'high', desc: 'Şut denemelerinin başarı oranı %18 azalıyor.' },
  { id: 'stamina', title: 'Enerji yenilenmiyor',        sev: 'mid',  desc: 'Haftalık enerji yenilenmesi yarıya iniyor.' },
  { id: 'love',    title: 'İlişki sayacı dondu',        sev: 'low',  desc: 'Kız arkadaş puanı hiç azalmıyor, gerçekçi değil.' },
  { id: 'money',   title: 'Bütçe iki kez yazılıyor',    sev: 'high', desc: 'Kasadaki para olduğundan 2 katı görünüyor.' },
  { id: 'pass',    title: 'Pas hatası',                 sev: 'mid',  desc: 'Pas denemelerinde başarı %12 düşük.' },
  { id: 'morale',  title: 'Moral sabit kalıyor',        sev: 'low',  desc: 'Kötü sonuçlar morale yansımıyor.' },
];
const bugDef = (id) => BUGS.find((b) => b.id === id);
const bugSevTag = (sev) => sev === 'high' ? '<span class="tag high">Yüksek</span>' : sev === 'mid' ? '<span class="tag mid">Orta</span>' : '<span class="tag low">Düşük</span>';

/* ---------------- maç anları ---------------- */
const MOMENTS = [
  { q: 'Ceza sahası önünde topla buluştun, savunma üstüne geliyor.', opts: [
    { label: 'Şut çek', stat: 'sut', diff: 56, gain: 'gol', ok: 'Top ağlarda! Harika bir vuruş.', fail: 'Şut direğin dibinden auta gitti.' },
    { label: 'Ara pası ver', stat: 'pas', diff: 54, gain: 'asist', ok: 'Muhteşem ara pası, arkadaşın golü atıyor!', fail: 'Pas kesildi, kontra atak yedik.' },
    { label: 'Geriye çevir, oyunu kur', stat: 'pas', diff: 44, gain: 'key', ok: 'Sakin kaldın, takımı rahatlattın.', fail: 'Topu kaptırdın, taraftar homurdandı.' },
  ]},
  { q: 'Kanattan bindirdin, savunma geri koşuyor.', opts: [
    { label: 'Orta aç', stat: 'pas', diff: 52, gain: 'asist', ok: 'Ortan kafaya geldi, gol!', fail: 'Orta çok yükseldi, auta gitti.' },
    { label: 'İçeri kat et', stat: 'dribling', diff: 55, gain: 'gol', ok: 'İki adamı geçtin ve köşeye yerleştirdin!', fail: 'Üçüncü adamda topu kaybettin.' },
    { label: 'Sert vur', stat: 'sut', diff: 58, gain: 'gol', ok: 'Füze gibi bir şut, kaleci çaresiz!', fail: 'Kaleci son anda çeldi.' },
  ]},
  { q: 'Orta sahada boş alan buldun.', opts: [
    { label: 'Uzun pas at', stat: 'pas', diff: 56, gain: 'asist', ok: 'Pas savunmanın arkasına indi, gol!', fail: 'Pas fazla uzun, kale vuruşu.' },
    { label: 'Dikine koş', stat: 'hiz', diff: 52, gain: 'gol', ok: 'Hızınla ayrıldın ve soğukkanlı bitirdin!', fail: 'Savunma yetişti, açı kapandı.' },
    { label: 'Yana oyna, tempoyu düşür', stat: 'pas', diff: 40, gain: 'key', ok: 'Oyunu kontrol ettin, takım nefes aldı.', fail: 'Yavaş kaldın, baskı yedin.' },
  ]},
  { q: 'Kontra atak başlıyor, önünde sadece bir defans var.', opts: [
    { label: 'Sprint at', stat: 'hiz', diff: 58, gain: 'gol', ok: 'Defansı geçtin, ağları havalandırdın!', fail: 'Defans omuz omuza topu aldı.' },
    { label: 'Kanada bırak', stat: 'pas', diff: 54, gain: 'asist', ok: 'Pas yerini buldu, gol geldi!', fail: 'Pas ofsayta takıldı.' },
    { label: 'Yavaşlat, destek bekle', stat: 'dribling', diff: 50, gain: 'key', ok: 'Topu tuttun, takım yüklendi.', fail: 'Topu kaptırdın, fırsat kaçtı.' },
  ]},
  { q: 'Rakip hücuma çıkıyor, son adam sen olabilirsin.', opts: [
    { label: 'Sert müdahale', stat: 'fizik', diff: 55, gain: 'key', ok: 'Temiz bir müdahale, top sende!', fail: 'Faulsüz geçtiler, kaleye yaklaştılar.' },
    { label: 'Pozisyon al, kapat', stat: 'fizik', diff: 48, gain: 'key', ok: 'Alanı kapattın, hücum söndü.', fail: 'Boşluk bıraktın, şut geldi.' },
    { label: 'Ofsayt tuzağı kur', stat: 'pas', diff: 52, gain: 'key', ok: 'Tuzak çalıştı, ofsayt bayrağı kalktı!', fail: 'Tuzak bozuldu, karşı karşıya kaldılar.' },
  ]},
  { q: 'Serbest vuruş kazandın, 22 metre. Top senin elinde.', opts: [
    { label: 'Doğrudan kaleye', stat: 'sut', diff: 62, gain: 'gol', ok: 'Barajı aştı, filelere gitti!', fail: 'Baraja çarptı ve döndü.' },
    { label: 'Ortala', stat: 'pas', diff: 55, gain: 'asist', ok: 'Ortan kafaya geldi, gol!', fail: 'Kaleci çıktı ve topu aldı.' },
    { label: 'Kısa pas, kombinasyon', stat: 'pas', diff: 46, gain: 'key', ok: 'Güzel bir kombinasyon, pozisyon doğdu.', fail: 'Rakip araya girdi.' },
  ]},
  { q: 'Korner kullanılacak, ceza sahası kalabalık.', opts: [
    { label: 'Kafaya çık', stat: 'fizik', diff: 58, gain: 'gol', ok: 'Yükseldin ve kafayı vurdun, gol!', fail: 'Iskaladın, top auta gitti.' },
    { label: 'Kısa korner', stat: 'dribling', diff: 50, gain: 'asist', ok: 'Kısa korneden gol çıkardın!', fail: 'Rakip topu kaptı.' },
    { label: 'Arka direğe orta', stat: 'pas', diff: 54, gain: 'asist', ok: 'Arka direkte buluştu, gol!', fail: 'Ortan boşa gitti.' },
  ]},
  { q: 'Kaleciyle karşı karşıyasın, stoper yetişmek üzere.', opts: [
    { label: 'Plase vur', stat: 'sut', diff: 57, gain: 'gol', ok: 'Plase köşeye gitti, gol!', fail: 'Kaleci bacak arasını kapattı.' },
    { label: 'Kaleciyi geç', stat: 'dribling', diff: 56, gain: 'gol', ok: 'Kaleciyi de geçtin, boş kaleye!', fail: 'Kaleci topu kaptı.' },
    { label: 'Boş arkadaşa ver', stat: 'pas', diff: 50, gain: 'asist', ok: 'Boş arkadaşın golü atıyor!', fail: 'Pas geriye kaçtı, fırsat bitti.' },
  ]},
];

/* ---------------- kayıt ---------------- */
let S = null;
let matchState = null;
let activeTab = 'kariyer';
let pendingFocus = 'dengeli';

const club = (id) => CLUBS.find((c) => c.id === id);
const hasBug = (id) => !!(S && S.bugs.active.includes(id));

function save() {
  try { localStorage.setItem(LS_KEY, JSON.stringify(S)); } catch (e) { /* yoksay */ }
}
function addLog(text, kind) {
  if (!S) return;
  S.log.unshift({ t: text, k: kind || '', w: S.season ? S.season.week : 0 });
  S.log = S.log.slice(0, 40);
}

/* ---------------- oyuncu değerleri ---------------- */
function ovr() {
  if (!S) return 0;
  const w = POS[S.pos].w;
  let v = 0;
  for (const k in w) v += (S.stats[k] || 0) * w[k];
  return Math.round(v);
}
function shownOvr() { return clamp(ovr() + (hasBug('ovr') ? 6 : 0), 30, 99); }
function marketValue() { return Math.round(Math.pow(clamp(ovr(), 40, 99), 3.2) / 90) * 1000; }
function starts() {
  const list = [];
  CLUBS.filter((c) => c.tier === 1).forEach((c) => list.push({ id: c.id, name: c.name }));
  return list;
}
function startStats(pos) {
  const base = { sut: 48, pas: 48, dribling: 48, hiz: 52, fizik: 48 };
  if (pos === 'Forvet') { base.sut = 58; base.hiz = 55; }
  if (pos === 'Kanat') { base.hiz = 58; base.dribling = 55; }
  if (pos === 'Orta Saha') { base.pas = 58; base.dribling = 52; }
  if (pos === 'Defans') { base.fizik = 58; base.pas = 52; }
  for (const k in base) base[k] = clamp(base[k] + ri(-4, 4), 35, 70);
  return base;
}

/* ---------------- sezon ---------------- */
function newSeason(year) {
  const c = club(S.clubId);
  const golTarget = Math.max(5, Math.round(c.prestige / 8));
  return {
    year,
    week: 1,
    pts: 0, gf: 0, ga: 0,
    gol: 0, asist: 0, matches: 0, ratingSum: 0, ratingN: 0,
    obj: [
      { id: 'gol', text: 'Sezonda ' + golTarget + ' gol at', target: golTarget, type: 'gol', reward: 45000, done: false },
      { id: 'pts', text: 'Ligde 18 puan topla', target: 18, type: 'pts', reward: 30000, done: false },
      { id: 'rat', text: 'Ortalama 7.00 reytingin üstünde kal', target: 700, type: 'rating', reward: 35000, done: false },
    ],
  };
}
function avgRating() {
  if (!S.season || !S.season.ratingN) return 0;
  return S.season.ratingSum / S.season.ratingN;
}
function objProgress(o) {
  const s = S.season;
  if (o.type === 'gol') return s.gol;
  if (o.type === 'pts') return s.pts;
  if (o.type === 'rating') return Math.round(avgRating() * 100);
  return 0;
}
function checkObjectives() {
  S.season.obj.forEach((o) => {
    if (o.done) return;
    if (objProgress(o) >= o.target) {
      o.done = true;
      S.money += o.reward;
      addLog('✅ Yönetim hedefi tamam: ' + o.text + ' (+€' + fmt(o.reward) + ')', 'good');
      toast('Hedef tamam! €' + fmt(o.reward) + ' prim');
    }
  });
}

/* ---------------- transfer gereksinimleri ---------------- */
function reqFor(clubId) {
  const c = club(clubId);
  return {
    ovr: Math.round(34 + c.prestige * 0.42),
    gol: Math.max(4, Math.round(c.prestige / 10)),
    moral: 45,
  };
}
function reqCheck(clubId) {
  const r = reqFor(clubId);
  const gol = S.season ? S.season.gol : 0;
  return {
    req: r,
    ovr: { need: r.ovr, have: ovr(), ok: ovr() >= r.ovr },
    gol: { need: r.gol, have: gol, ok: gol >= r.gol },
    moral: { need: r.moral, have: Math.round(S.morale), ok: S.morale >= r.moral },
    all: ovr() >= r.ovr && gol >= r.gol && S.morale >= r.moral,
  };
}

/* ---------------- oyun kurulumu ---------------- */
function newGame(cfg) {
  S = {
    name: cfg.name,
    pos: cfg.pos,
    clubId: cfg.clubId,
    girl: { name: cfg.girlName, meter: 32, status: 'sevgili', tension: 8, pending: null, scenes: 0, history: [] },
    stats: startStats(cfg.pos),
    age: 18,
    money: 30000,
    wage: 9000,
    form: 62,
    morale: 70,
    stamina: 100,
    targetId: null,
    offers: [],
    phase: 'season',
    version: '1.0.0',
    bugs: { active: ['ovr', 'shot', 'stamina'], patched: 0, fixedList: [] },
    weekUsage: { train: 0, rest: 0 },
    career: { gol: 0, asist: 0, mac: 0, sezon: 1, kulup: 0 },
    end: null,
    log: [],
    recent: [],
    season: null,
  };
  S.season = newSeason(2026);
  addLog('Kariyer başladı. ' + club(cfg.clubId).name + ' formasını giyiyorsun. Başarılar!', 'good');
  addLog('⚠️ Sistem: oyun beta sürümde. ' + S.bugs.active.length + ' açık hata var. Her maç bir hatayı kapatır.', 'err');
  save();
}

/* ============================================================
   MAÇ
   ============================================================ */
function nextOpponent() {
  const c = club(S.clubId);
  const pool = CLUBS.filter((x) => x.tier === c.tier && x.id !== c.id);
  if (!S.season.oppId || !pool.some((p) => p.id === S.season.oppId)) S.season.oppId = pick(pool).id;
  return club(S.season.oppId);
}

function startMatch() {
  const opp = nextOpponent();
  const m = [];
  const bag = MOMENTS.slice();
  for (let i = 0; i < 3; i++) m.push(bag.splice(ri(0, bag.length - 1), 1)[0]);
  matchState = {
    oppId: opp.id, focus: pendingFocus, idx: 0, moments: m,
    gol: 0, asist: 0, team: 0, rating: 6.0, lines: [], last: null, done: false,
    result: null,
  };
  activeTab = 'mac';
  render();
}

function chooseOption(i) {
  const ms = matchState;
  if (!ms || ms.done) return;
  const mom = ms.moments[ms.idx];
  const o = mom.opts[i];
  const c = club(S.clubId);
  const opp = club(ms.oppId);

  let chance = 0.20 + (S.stats[o.stat] - o.diff) / 100 * 1.6
    + (S.form - 60) / 300 + (S.stamina - 70) / 400
    - (opp.prestige - c.prestige) / 250;
  if (o.stat === 'sut' && hasBug('shot')) chance -= 0.18;
  if (o.stat === 'pas' && hasBug('pass')) chance -= 0.12;
  chance += girlChance();
  chance = clamp(chance, 0.08, 0.90);

  const ok = Math.random() < chance;
  let line = ok ? o.ok : o.fail;
  let gainTxt = '';
  if (ok) {
    if (o.gain === 'gol') { ms.gol++; ms.team++; gainTxt = '⚽ GOL'; }
    else if (o.gain === 'asist') { ms.asist++; ms.team++; gainTxt = '🅰️ ASİST · TAKIM GOLÜ'; }
    else { gainTxt = '👍 OLUMLU'; }
    ms.rating += rnd(0.7, 1.3);
  } else {
    ms.rating -= rnd(0.15, 0.55);
  }
  ms.lines.push((ok ? '✅ ' : '❌ ') + line + (gainTxt ? ' (' + gainTxt + ')' : ''));
  ms.last = { ok, text: line, gainTxt };
  ms.idx++;
  if (ms.idx >= ms.moments.length) {
    finishMatch();
  }
  render();
}

function finishMatch() {
  const ms = matchState;
  const c = club(S.clubId);
  const opp = club(ms.oppId);
  const f = ms.focus;

  let team = ms.team + (Math.random() < 0.25 ? 1 : 0) + (f === 'hucum' && Math.random() < 0.35 ? 1 : 0);
  let against = clamp(ri(0, 2) + (f === 'hucum' ? 1 : f === 'savunma' ? -1 : 0)
    + (opp.prestige - c.prestige > 6 ? 1 : 0), 0, 6);

  ms.rating = clamp(ms.rating + (team > against ? 0.35 : team === against ? 0 : -0.25), 4.0, 10.0);
  const win = team > against, draw = team === against;
  ms.done = true;

  S.season.gf += team; S.season.ga += against;
  S.season.pts += win ? 3 : draw ? 1 : 0;
  S.season.gol += ms.gol; S.season.asist += ms.asist;
  S.season.matches++;
  S.season.ratingSum += ms.rating; S.season.ratingN++;
  S.career.gol += ms.gol; S.career.asist += ms.asist; S.career.mac++; S.career.kulup++;

  const moneyGain = (win ? 14000 : draw ? 7000 : 3500) + ms.gol * 4500 + ms.asist * 2500 + 3000;
  S.money += moneyGain + S.wage;
  ms.result = { team: team, against: against, win: win, draw: draw, money: moneyGain + S.wage };
  if (!S.recent) S.recent = [];
  S.recent.unshift({ opp: opp.name, score: team + '-' + against, win: win, draw: draw, week: S.season.week });
  S.recent = S.recent.slice(0, 5);

  if (!hasBug('morale')) S.morale = clamp(S.morale + (win ? 6 : draw ? 1 : -7), 0, 100);
  S.form = clamp(S.form + (win ? 5 : draw ? 0 : -5), 10, 100);
  S.stamina = clamp(S.stamina - (18 + ri(0, 10)), 0, 100);
  S.stamina = clamp(S.stamina + (hasBug('stamina') ? 12 : 25), 0, 100);
  S.weekUsage = { train: 0, rest: 0 };

  const girl = S.girl;
  if (!hasBug('love')) {
    girl.meter = clamp(girl.meter - 1, 0, 100);
    girl.tension = clamp(girl.tension + (girl.meter < 40 ? 4 : 2), 0, 100);
  }
  if (girl.status === 'ara') S.morale = clamp(S.morale - 3, 0, 100);
  if (girl.status === 'nisanli' && !hasBug('morale')) S.morale = clamp(S.morale + 2, 0, 100);
  if (S.season.week <= TOTAL_WEEKS) maybeRelScene();

  addLog('🗓️ Hafta ' + S.season.week + ': ' + c.name + ' ' + team + '-' + against + ' ' + opp.name
    + ' · Reyting ' + ms.rating.toFixed(1)
    + (ms.gol ? ' · ' + ms.gol + ' gol' : '') + (ms.asist ? ' · ' + ms.asist + ' asist' : ''), win ? 'good' : '');

  patchBugAfterMatch();
  checkObjectives();
  S.season.week++;
  S.season.oppId = null;

  if (S.season.week > TOTAL_WEEKS) {
    finishSeason();
  }
  save();
}

function patchBugAfterMatch() {
  if (S.bugs.active.length) {
    const id = S.bugs.active.shift();
    S.bugs.patched++;
    S.bugs.fixedList.unshift(id);
    const b = bugDef(id);
    S.version = '1.0.' + S.bugs.patched;
    addLog('🔧 HOTFIX: "' + b.title + '" kapatıldı. Sürüm v' + S.version, 'hot');
    toast('Hata kapatıldı: ' + b.title);
  }
  if (!S.bugs.active.length) {
    const pool = BUGS.map((b) => b.id).filter((id) => !S.bugs.fixedList.includes(id));
    const src = pool.length ? pool : BUGS.map((b) => b.id);
    const a = pick(src);
    let b2 = pick(src);
    let guard = 0;
    while (b2 === a && guard++ < 20) b2 = pick(src);
    S.bugs.active = [a, b2];
    S.version = '1.1.' + (S.bugs.patched % 10);
    addLog('🔁 Regresyon testi: eski hatalar geri döndü (' + S.bugs.active.length + ' yeni kayıt).', 'err');
    return;
  }
  if (S.bugs.active.length < 3 && Math.random() < 0.35) {
    const pool = BUGS.map((b) => b.id).filter((id) => !S.bugs.active.includes(id) && !S.bugs.fixedList.includes(id));
    if (pool.length) {
      const id = pick(pool);
      S.bugs.active.push(id);
      addLog('🐞 Yeni hata bildirildi: ' + bugDef(id).title, 'err');
    }
  }
}

function joinMatchScreen() {
  matchState = null;
  activeTab = 'kariyer';
  render();
}

/* ============================================================
   SEZON SONU
   ============================================================ */
function finishSeason() {
  const c = club(S.clubId);
  const rivals = CLUBS.filter((x) => x.tier === c.tier && x.id !== c.id).sort(() => Math.random() - 0.5).slice(0, 7);
  const table = [{ name: c.name, pts: S.season.pts, me: true }];
  rivals.forEach((r) => table.push({ name: r.name, pts: clamp(Math.round(rnd(r.prestige * 0.18, r.prestige * 0.42)), 0, 36), me: false }));
  table.sort((a, b) => b.pts - a.pts);
  const pos = table.findIndex((t) => t.me) + 1;

  const awards = [];
  if (pos === 1) awards.push('🏆 Lig şampiyonluğu');
  if (S.season.gol >= Math.max(8, Math.round(c.prestige / 7))) awards.push('👟 Altın Krampon');
  if (S.season.ratingN && avgRating() >= 7.6) awards.push('⭐ Sezonun oyuncusu');
  if (pos <= 3) awards.push('🥉 İlk üç');

  const beforeOvr = ovr();
  const keys = POS[S.pos].keys;
  keys.forEach((k) => {
    if (Math.random() < 0.75) S.stats[k] = clamp(S.stats[k] + (Math.random() < 0.25 ? 2 : 1), 30, 94);
  });
  const extra = pos <= 3 ? 1 : 0;
  if (extra) S.stats[keys[0]] = clamp(S.stats[keys[0]] + 1, 30, 94);
  if (ovr() === beforeOvr) S.stats[keys[0]] = clamp(S.stats[keys[0]] + 1, 30, 94);
  const growth = ovr() - beforeOvr;

  S.age++;
  S.wage = Math.round(S.wage * 1.12 + (pos <= 3 ? 2500 : 500));
  const bonus = 60000 + Math.max(0, 8 - pos) * 25000 + S.season.gol * 6000;
  S.money += bonus;
  S.career.sezon++;

  const offers = [];
  CLUBS.filter((x) => x.prestige > c.prestige + 1).forEach((x) => {
    const r = reqFor(x.id);
    if (ovr() >= r.ovr && S.season.gol >= r.gol && S.morale >= r.moral) {
      offers.push({
        clubId: x.id,
        wage: Math.round(x.prestige * 520 + rnd(0, 6000)),
        signing: Math.round(x.prestige * 5000),
        target: x.id === S.targetId,
      });
    }
  });
  offers.sort((a, b) => b.wage - a.wage);

  if (S.targetId) {
    const chk = reqCheck(S.targetId);
    addLog(chk.all
      ? '🎯 Hedef kulübünden teklif var: ' + club(S.targetId).name
      : '🎯 Hedef kulüp ' + club(S.targetId).name + ' teklif vermedi (şartlar tamam değil).',
      chk.all ? 'good' : 'err');
  }

  S.offers = offers;
  S.end = { pos, table, awards, growth, bonus, beforeOvr, seasonGol: S.season.gol, seasonAsist: S.season.asist, avg: avgRating() };
  S.phase = 'ended';
  addLog('📅 Sezon bitti. ' + pos + '. sıradasın. Ödül: €' + fmt(bonus), pos <= 3 ? 'good' : '');
  save();
}

function startNextSeason() {
  S.season = newSeason(S.season.year + 1);
  S.phase = 'season';
  S.end = null;
  if (!hasBug('stamina')) S.stamina = 100; else S.stamina = clamp(S.stamina + 50, 0, 100);
  addLog('🚀 ' + S.season.year + ' sezonu başladı. Yeni hedefler belirlendi.', 'good');
  save();
  activeTab = 'kariyer';
  render();
}

function acceptOffer(i) {
  const off = S.offers[i];
  if (!off) return;
  const old = club(S.clubId);
  S.clubId = off.clubId;
  S.wage = off.wage;
  S.money += off.signing;
  S.morale = clamp(S.morale + 15, 0, 100);
  S.form = clamp(S.form + 8, 10, 100);
  S.career.kulup = 0;
  S.offers = [];
  addLog('✍️ ' + club(off.clubId).name + ' ile anlaştın! İmza parası €' + fmt(off.signing) + '.', 'good');
  addLog('Transfer: ' + old.name + ' → ' + club(off.clubId).name, 'good');
  toast(club(off.clubId).name + ' ile anlaştın!');
  save();
  render();
}

/* ============================================================
   ANTRENMAN / İLİŞKİ / TRANSFER AKTİVİTELERİ
   ============================================================ */
const TRAIN_COST = 16;
const TRAIN_PER_WEEK = 3;
const REST_PER_WEEK = 2;

function train(stat) {
  if (S.weekUsage.train >= TRAIN_PER_WEEK) { toast('Bu haftanın antrenman hakkı bitti (' + TRAIN_PER_WEEK + ').'); return; }
  if (S.stamina < TRAIN_COST) { toast('Enerjin yok, dinlenmen gerek.'); return; }
  if (S.stats[stat] >= 96) { toast('Bu özellik zirvede.'); return; }
  S.stamina -= TRAIN_COST;
  S.weekUsage.train++;
  const gain = S.stats[stat] < 60 ? 2 : (Math.random() < 0.3 ? 2 : 1);
  S.stats[stat] = clamp(S.stats[stat] + gain, 30, 96);
  S.form = clamp(S.form + 1, 10, 100);
  addLog('🏋️ ' + STAT_LABEL[stat] + ' antrenmanı: +' + gain + ' (' + S.stats[stat] + ')');
  toast(STAT_LABEL[stat] + ' +' + gain);
  save();
  render();
}

const DATES = {
  mesaj:  { label: 'Mesaj at',              icon: '💬', cost: 0,     energy: 2,  meter: 4,  tension: -6,  txt: 'Güzel bir sohbet oldu.' },
  sinema: { label: 'Sinemaya git',          icon: '🎬', cost: 2500,  energy: 8,  meter: 9,  tension: -12, txt: 'Film keyifliydi, el ele yürüdünüz.' },
  cicek:  { label: 'Çiçek al',              icon: '💐', cost: 6000,  energy: 1,  meter: 7,  tension: -14, txt: 'Çiçekleri çok sevdi.' },
  tatil:  { label: 'Hafta sonu kaçamağı',   icon: '🏝️', cost: 45000, energy: 18, meter: 20, tension: -35, txt: 'Unutulmaz bir hafta sonu.' },
};
function goDate(key) {
  const d = DATES[key];
  if (!d) return;
  if (S.girl.pending) { toast('Önce ' + S.girl.name + ' ile konuşmalısın.'); return; }
  if (S.girl.status === 'ara') { toast('Ara verdiniz. Önce gönlünü al.'); return; }
  if (S.money < d.cost) { toast('Yeterli paran yok (€' + fmt(d.cost) + ').'); return; }
  if (S.stamina < d.energy) { toast('Çok yorgunsun, önce dinlen.'); return; }
  S.money -= d.cost;
  S.stamina = clamp(S.stamina - d.energy, 0, 100);
  S.girl.meter = clamp(S.girl.meter + d.meter, 0, 100);
  S.girl.tension = clamp(S.girl.tension + (d.tension || 0), 0, 100);
  S.morale = clamp(S.morale + Math.round(d.meter / 2), 0, 100);
  addLog('💚 ' + S.girl.name + ': ' + d.txt + ' (+' + d.meter + ' ilişki)');
  toast('İlişki +' + d.meter);
  save();
  render();
}

/* ---------------- ilişki sahneleri (kıskançlık / kavga / ayrılık / evlilik) ---------------- */
const REL_SCENES = {
  jeo: {
    icon: '👀', kind: 'kıskançlık', title: 'Kıskançlık krizi',
    text: 'Eski takım arkadaşınla çekilen fotoğrafın altına yorumlar gelmiş. {name} gördü, suratı asık ve telefonu elinde bekliyor.',
    opts: [
      { label: 'Otur, sakin sakin anlat', meter: 9, tension: -20, morale: 2, txt: 'Açık açık konuştun, içi rahatladı.' },
      { label: '“Saçmalama” de, konuyu kapat', meter: -13, tension: 18, morale: -4, txt: 'Tartışma büyüdü, gece küslük oldu.' },
      { label: 'Telefonu göster, güven ver', meter: 5, tension: -12, morale: 1, txt: 'Telefonu gösterdin, güven tazelendi.' },
    ],
  },
  kavga: {
    icon: '💥', kind: 'kavga', title: 'Büyük kavga',
    text: 'Antrenman yüzünden yine planı iptal ettin. {name} birikmiş her şeyi yüzüne söylüyor, sesi yükseldi.',
    opts: [
      { label: 'Özür dile, yeni bir plan yap', meter: 12, tension: -30, morale: 2, energy: 4, txt: 'Gönlünü aldın, barıştınız.' },
      { label: '“Kariyerim her şeyden önce gelir” de', meter: -18, tension: 20, morale: -6, txt: 'Kavga büyüdü, kapıyı çarpıp çıktı.' },
      { label: 'Çiçek al, kapısına git', meter: 16, tension: -26, morale: 3, cost: 5000, txt: 'Çiçeklerle kapıya gittin, sarıldınız.' },
    ],
  },
  ayrilik: {
    icon: '💔', kind: 'ayrılık', title: 'Ayrılık konuşması',
    text: '{name} “Böyle yürümüyor, biraz ara verelim” diyor. Gözleri dolu, cümlesini bitirmekte zorlanıyor.',
    opts: [
      { label: 'Savaş, ilişkiyi kurtarmaya çalış', special: 'fight' },
      { label: 'Anlayışla karşıla, ara verin', special: 'break' },
      { label: '“Seni bırakmam” de, söz ver', meter: 8, tension: -15, morale: -2, txt: 'Sözüne inanmak istiyor, henüz karar vermedi.' },
    ],
  },
  evlilik: {
    icon: '💍', kind: 'evlilik', title: 'Evlilik teklifi',
    text: '{name} ile geleceğini düşünüyorsun. Cebinde yüzük için ayırdığın para var. Doğru an mı?',
    opts: [
      { label: 'Diz çök, teklif et', special: 'propose' },
      { label: 'Henüz erken, ertele', meter: -4, tension: 6, morale: -1, txt: 'Erteledin. Bir şey söylemedi ama biraz bozuldu.' },
    ],
  },
};

function relStatusText() {
  const g = S.girl;
  if (g.status === 'ara') return '💔 Ara verildi';
  if (g.status === 'nisanli') return '💍 Nişanlı';
  if (g.meter >= 85) return '❤️ Çok aşık';
  if (g.meter >= 65) return '❤️ Aşık';
  if (g.meter >= 45) return '💞 Sevgili';
  if (g.meter >= 25) return '💛 Flört';
  return '😐 Uzaklaşıyor';
}

function girlChance() {
  const g = S.girl;
  if (!g) return 0;
  let c = 0;
  if (g.status === 'ara') c -= 0.09;
  else if (g.status === 'nisanli') c += 0.04;
  else if (g.meter >= 65) c += 0.02;
  else if (g.meter < 25) c -= 0.05;
  if (g.pending === 'kavga') c -= 0.03;
  if (g.tension >= 60) c -= 0.03;
  return c;
}

function relEffectText() {
  const c = girlChance();
  if (c > 0.005) return 'Moral desteği: maçlarda +%' + Math.round(c * 100) + ' başarı, moral her maç biraz artıyor.';
  if (c < -0.005) return 'Kötü gidiş: maçlarda %' + Math.round(c * 100) + ' başarı, moral düzenli düşüyor.';
  return 'İlişki dengede, ekstra etki yok.';
}

function maybeRelScene() {
  const g = S.girl;
  if (!g || g.pending || g.status === 'ara') return null;
  let key = null;
  if (g.meter <= 14) key = 'ayrilik';
  else if (g.tension >= 70) key = 'kavga';
  else if (g.tension >= 25 && Math.random() < 0.35) key = 'jeo';
  if (!key) return null;
  g.pending = key;
  addLog('💬 ' + g.name + ' · ' + REL_SCENES[key].title + ': ilişki sekmesinden konuşmalısın.', 'err');
  return key;
}

function optMeta(o) {
  if (o.special === 'fight') return 'riskli · kaybederseniz ara verirsiniz';
  if (o.special === 'break') return 'ilişki biter · moral -8';
  if (o.special === 'propose') return '€60.000 yüzük · nişan';
  const b = [];
  if (o.meter) b.push('ilişki ' + (o.meter > 0 ? '+' : '') + o.meter);
  if (o.tension) b.push('gerginlik ' + (o.tension > 0 ? '+' : '') + o.tension);
  if (o.morale) b.push('moral ' + (o.morale > 0 ? '+' : '') + o.morale);
  if (o.cost) b.push('€' + fmt(o.cost));
  if (o.energy) b.push('-' + o.energy + ' enerji');
  return b.join(' · ');
}

function resolveRelScene(i) {
  const g = S.girl;
  const key = g.pending;
  if (!key) return;
  const sc = REL_SCENES[key];
  const o = sc && sc.opts[i];
  if (!o) return;
  if (o.cost && S.money < o.cost) { toast('Yeterli paran yok (€' + fmt(o.cost) + ').'); return; }
  if (o.energy && S.stamina < o.energy) { toast('Çok yorgunsun, önce dinlen.'); return; }
  if (o.special === 'propose' && S.money < 60000) { toast('Yüzük için €60.000 gerekiyor.'); return; }
  if (o.cost) S.money -= o.cost;
  if (o.energy) S.stamina = clamp(S.stamina - o.energy, 0, 100);

  let txt = o.txt;
  let kind = '';
  if (o.special === 'fight') {
    const ch = clamp(0.45 + g.meter / 250 + S.morale / 500 - g.tension / 400, 0.15, 0.9);
    if (Math.random() < ch) {
      g.meter = clamp(g.meter + 14, 0, 100);
      g.tension = clamp(g.tension - 35, 0, 100);
      S.morale = clamp(S.morale + 3, 0, 100);
      txt = 'Elini tuttun, “bunu beraber çözeceğiz” dedin. Kaldı.';
      kind = 'good';
    } else {
      g.status = 'ara';
      g.meter = clamp(g.meter - 5, 0, 100);
      g.tension = clamp(g.tension - 10, 0, 100);
      S.morale = clamp(S.morale - 10, 0, 100);
      txt = 'Çok geç kalmışsın. Valizini alıp gitti, ara verdiniz.';
      kind = 'err';
    }
  } else if (o.special === 'break') {
    g.status = 'ara';
    g.tension = clamp(g.tension - 20, 0, 100);
    S.morale = clamp(S.morale - 8, 0, 100);
    txt = 'Ara veriyorsunuz. Onu özleyeceksin, maçlara konsantre olmak zorlaşacak.';
    kind = 'err';
  } else if (o.special === 'propose') {
    S.money -= 60000;
    g.status = 'nisanli';
    g.meter = 100;
    g.tension = 0;
    S.morale = clamp(S.morale + 12, 0, 100);
    txt = 'Diz çöktün, “evet” dedi. Artık tribünde onu görünce daha rahat oynuyorsun.';
    kind = 'good';
  } else {
    g.meter = clamp(g.meter + (o.meter || 0), 0, 100);
    g.tension = clamp(g.tension + (o.tension || 0), 0, 100);
    S.morale = clamp(S.morale + (o.morale || 0), 0, 100);
    kind = (o.meter || 0) < 0 ? 'err' : '';
  }
  g.pending = null;
  g.scenes = (g.scenes || 0) + 1;
  if (!g.history) g.history = [];
  g.history.unshift({ title: sc.title, txt: txt });
  g.history = g.history.slice(0, 4);
  addLog('💚 ' + g.name + ' · ' + sc.title + ': ' + txt, kind);
  toast(sc.title + ' çözüldü');
  save();
  render();
}

function proposeReqs() {
  const g = S.girl;
  return [
    { t: 'İlişki 85+', ok: g.meter >= 85, have: Math.round(g.meter) },
    { t: 'Gerginlik 40 altı', ok: g.tension < 40, have: Math.round(g.tension) },
    { t: 'Kariyerde 10 gol', ok: S.career.gol >= 10, have: S.career.gol },
    { t: '€60.000 birikim', ok: S.money >= 60000, have: '€' + fmt(S.money) },
  ];
}
function canPropose() {
  const g = S.girl;
  return !g.pending && g.status === 'sevgili' && proposeReqs().every((r) => r.ok);
}
function openProposal() {
  if (!canPropose()) { toast('Evlilik için şartlar tamam değil.'); return; }
  S.girl.pending = 'evlilik';
  save();
  render();
}

function winBack() {
  const g = S.girl;
  if (g.status !== 'ara') return;
  if (S.stamina < 8) { toast('Enerjin yok, önce dinlen.'); return; }
  S.stamina = clamp(S.stamina - 8, 0, 100);
  const ch = clamp(0.35 + g.meter / 180 + S.morale / 600, 0.2, 0.9);
  if (Math.random() < ch) {
    g.status = 'sevgili';
    g.meter = clamp(g.meter + 18, 25, 100);
    g.tension = 20;
    S.morale = clamp(S.morale + 6, 0, 100);
    addLog('💚 ' + g.name + ' geri döndü. Barıştınız.', 'good');
    toast('Barıştınız!');
  } else {
    g.meter = clamp(g.meter + 7, 0, 70);
    g.tension = clamp(g.tension - 5, 0, 100);
    addLog('📱 ' + g.name + ' mesajına cevap verdi ama henüz hazır değil. (+7 ilişki)');
    toast('Yaklaştın ama henüz değil (+7)');
  }
  save();
  render();
}

function setTarget(id) {
  S.targetId = id;
  const c = club(id);
  const chk = reqCheck(id);
  addLog('🎯 Hedef kulüp: ' + c.name + (chk.all ? ' (şartlar tamam!)' : ' (şartlar eksik)'));
  toast('Hedef: ' + c.name);
  save();
  render();
}

function talkAgent() {
  if (!S.targetId) { toast('Önce bir hedef kulüp seç.'); return; }
  const chk = reqCheck(S.targetId);
  const c = club(S.targetId);
  if (chk.all) {
    const exists = S.offers.find((o) => o.clubId === S.targetId);
    if (!exists) {
      S.offers.unshift({
        clubId: S.targetId,
        wage: Math.round(c.prestige * 520 + rnd(0, 4000)),
        signing: Math.round(c.prestige * 4500),
        target: true,
      });
      addLog('📞 Menajer: ' + c.name + ' seninle ilgileniyor. Teklif listende!', 'good');
      toast(c.name + ' teklif verdi!');
    } else {
      toast('Bu kulübün teklifi zaten listede.');
    }
  } else {
    const miss = [];
    if (!chk.ovr.ok) miss.push('OVR ' + chk.ovr.have + '/' + chk.ovr.need);
    if (!chk.gol.ok) miss.push('gol ' + chk.gol.have + '/' + chk.gol.need);
    if (!chk.moral.ok) miss.push('moral ' + chk.moral.have + '/' + chk.moral.need);
    addLog('📞 Menajer: ' + c.name + ' henüz ikna olmadı. Eksikler: ' + miss.join(', '), 'err');
    toast('Eksikler: ' + miss.join(' · '));
  }
  save();
  render();
}

/* ============================================================
   RENDER
   ============================================================ */
function toast(msg) {
  const el = $('#toast');
  if (!el) return;
  el.textContent = msg;
  el.classList.add('on');
  clearTimeout(toast._t);
  toast._t = setTimeout(() => el.classList.remove('on'), 2000);
}

function bar(pct, cls) {
  return '<div class="bar ' + (cls || '') + '"><i style="width:' + clamp(pct, 0, 100) + '%"></i></div>';
}

function render() {
  if (!S) { renderOnboarding(); return; }
  document.body.classList.toggle('has-bugs', S.bugs.active.length > 0);
  renderTopbar();
  renderTabs();
  const main = $('#main');
  let html = '';
  if (matchState) html = viewMatchScreen();
  else if (S.phase === 'ended') html = viewSeasonEnd();
  else if (activeTab === 'kariyer') html = viewCareer();
  else if (activeTab === 'mac') html = viewMatch();
  else if (activeTab === 'transfer') html = viewTransfer();
  else if (activeTab === 'iliski') html = viewRelation();
  else html = viewBugs();
  main.innerHTML = html;
  main.scrollTop = matchState ? main.scrollTop : 0;
}

function renderTopbar() {
  const c = club(S.clubId);
  const bugBadge = S.bugs.active.length
    ? '<span class="badge">' + S.bugs.active.length + ' hata</span>'
    : '<span class="badge g">hata yok</span>';
  $('#topbar').innerHTML =
    '<div class="tb-avatar" style="background:linear-gradient(150deg,' + c.color + ',#0b3b22)">'
      + POS[S.pos].short + '</div>'
    + '<div class="tb-main">'
      + '<div class="tb-name">' + esc(S.name) + ' · ' + S.age + '</div>'
      + '<div class="tb-club">' + c.name + ' · ' + TIER_NAME[c.tier] + '</div>'
    + '</div>'
    + '<div class="tb-right">'
      + '<div class="tb-ovr">' + shownOvr() + ' OVR</div>'
      + '<div class="tb-money">€' + fmt(hasBug('money') ? S.money * 2 : S.money) + '</div>'
    + '</div>'
    + bugBadge;
}

function renderTabs() {
  const tabs = [
    { id: 'kariyer', ic: '👤', t: 'Kariyer' },
    { id: 'mac', ic: '⚽', t: 'Maç' },
    { id: 'transfer', ic: '🔁', t: 'Transfer', dot: S.offers.length > 0 },
    { id: 'iliski', ic: '💚', t: 'İlişki', dot: !!(S.girl && S.girl.pending) },
    { id: 'hatalar', ic: '🐞', t: 'Hatalar', dot: S.bugs.active.length > 0 },
  ];
  $('#tabs').innerHTML = tabs.map((t) =>
    '<button class="tab ' + (activeTab === t.id ? 'on' : '') + '" data-act="tab" data-arg="' + t.id + '">'
      + (t.dot ? '<span class="dot"></span>' : '')
      + '<span class="ic">' + t.ic + '</span><span>' + t.t + '</span></button>'
  ).join('');
}

/* ---------------- kariyer ---------------- */
function viewCareer() {
  const c = club(S.clubId);
  const s = S.season;
  const objHtml = s.obj.map((o) => {
    const p = objProgress(o);
    const pct = o.type === 'rating' ? (p / 800) * 100 : (p / o.target) * 100;
    return '<div style="margin-bottom:10px">'
      + '<div class="row small"><span>' + (o.done ? '✅ ' : '') + o.text + '</span>'
      + '<b>' + (o.type === 'rating' ? (p / 100).toFixed(2) : p) + ' / ' + (o.type === 'rating' ? '7.00' : o.target) + '</b></div>'
      + bar(clamp(pct, 0, 100), o.done ? '' : 'blue')
      + '</div>';
  }).join('');

  const statsHtml = Object.keys(S.stats).map((k) =>
    '<div class="stat"><div class="v">' + Math.round(S.stats[k]) + '</div><div class="k">' + STAT_LABEL[k] + '</div></div>'
  ).join('');

  const logHtml = S.log.slice(0, 12).map((l) =>
    '<div class="logline ' + (l.k || '') + '">' + l.t + '</div>'
  ).join('') || '<div class="logline">Henüz kayıt yok.</div>';

  return ''
  + '<div class="card hl">'
    + '<div class="row">'
      + '<div><div style="font-size:20px;font-weight:900">' + esc(S.name) + '</div>'
      + '<div class="small muted">' + S.pos + ' · ' + c.name + ' · ' + S.age + ' yaş</div></div>'
      + '<div style="text-align:right"><div style="font-size:30px;font-weight:900;color:var(--acc);line-height:1">' + shownOvr() + '</div>'
      + '<div class="tiny muted">OVR</div></div>'
    + '</div>'
    + '<div class="lbl"><span>Form</span><b>' + Math.round(S.form) + '</b></div>' + bar(S.form, S.form < 40 ? 'bad' : '')
    + '<div class="lbl"><span>Moral</span><b>' + Math.round(S.morale) + '</b></div>' + bar(S.morale, S.morale < 40 ? 'bad' : '')
    + '<div class="lbl"><span>Enerji</span><b>' + Math.round(S.stamina) + '</b></div>' + bar(S.stamina, S.stamina < 35 ? 'bad' : '')
    + '<div class="stats" style="margin-top:12px">' + statsHtml + '</div>'
    + '<div class="kv" style="margin-top:8px"><span class="muted small">Piyasa değeri</span><b>€' + fmt(marketValue()) + '</b></div>'
    + '<div class="kv"><span class="muted small">Maaş (haftalık)</span><b>€' + fmt(S.wage) + '</b></div>'
    + '<div class="kv"><span class="muted small">Kulüp sadakati</span><b>' + S.career.kulup + ' maç</b></div>'
  + '</div>'

  + '<div class="card">'
    + '<div class="card-title"><span>' + s.year + ' Sezonu · ' + TIER_NAME[c.tier] + '</span><span class="badge g">Hafta ' + Math.min(s.week, TOTAL_WEEKS) + '/' + TOTAL_WEEKS + '</span></div>'
    + '<div class="split">'
      + '<div class="stat"><div class="v">' + s.pts + '</div><div class="k">Puan</div></div>'
      + '<div class="stat"><div class="v">' + s.gol + '</div><div class="k">Gol</div></div>'
      + '<div class="stat"><div class="v">' + s.asist + '</div><div class="k">Asist</div></div>'
      + '<div class="stat"><div class="v">' + (avgRating() ? avgRating().toFixed(2) : '-') + '</div><div class="k">Reyting</div></div>'
    + '</div>'
  + '</div>'

  + '<div class="card"><div class="card-title"><span>Yönetim hedefleri</span><span class="tiny muted">primli</span></div>' + objHtml + '</div>'

  + '<div class="card">'
    + '<div class="card-title"><span>Antrenman</span><span class="tiny muted">' + (TRAIN_PER_WEEK - S.weekUsage.train) + '/' + TRAIN_PER_WEEK + ' hak · ' + TRAIN_COST + ' enerji</span></div>'
    + '<div class="chips">'
      + Object.keys(S.stats).map((k) =>
          '<button class="chip" data-act="train" data-arg="' + k + '">' + STAT_LABEL[k] + ' +1</button>').join('')
      + '<button class="chip" data-act="rest">😴 Dinlen (2/hafta)</button>'
    + '</div>'
    + '<div class="tiny muted" style="margin-top:8px">Haftada en fazla ' + TRAIN_PER_WEEK + ' antrenman ve ' + REST_PER_WEEK + ' dinlenme. Maç oynayınca haklar yenilenir.</div>'
  + '</div>'

  + '<div class="card"><div class="card-title"><span>Gelişmeler</span><span class="tiny muted">v' + S.version + '</span></div>'
    + '<div class="log">' + logHtml + '</div></div>';
}

/* ---------------- maç ---------------- */
function viewMatch() {
  const c = club(S.clubId);
  const opp = nextOpponent();
  const focusBtn = (id, label) =>
    '<button class="chip ' + (pendingFocus === id ? 'on' : '') + '" data-act="focus" data-arg="' + id + '">' + label + '</button>';

  return ''
  + '<div class="matchhead">'
    + '<div class="tiny muted">' + TIER_NAME[c.tier] + ' · Hafta ' + Math.min(S.season.week, TOTAL_WEEKS) + '</div>'
    + '<div class="score" style="font-size:19px">' + c.name + ' <span style="color:var(--dim)">vs</span> ' + opp.name + '</div>'
    + '<div class="tiny muted">Rakip gücü ' + opp.prestige + ' · Senin kulübün ' + c.prestige + '</div>'
  + '</div>'
  + '<div class="card">'
    + '<div class="card-title"><span>Taktik</span><span class="tiny muted">maç öncesi seçim</span></div>'
    + '<div class="chips">' + focusBtn('savunma', '🛡️ Savunma') + focusBtn('dengeli', '⚖️ Dengeli') + focusBtn('hucum', '⚔️ Hücum') + '</div>'
    + '<div class="tiny muted" style="margin-top:9px">Hücum daha çok gol ama daha çok risk. Savunma puana oynar.</div>'
  + '</div>'
  + '<div class="card">'
    + '<div class="kv"><span class="muted small">Enerji</span><b>' + Math.round(S.stamina) + ' / 100</b></div>'
    + '<div class="kv"><span class="muted small">Açık hata</span><b>' + S.bugs.active.length + '</b></div>'
    + '<div class="kv"><span class="muted small">İlişki</span><b>' + Math.round(S.girl.meter) + '</b></div>'
  + '</div>'
  + '<div class="card"><div class="card-title"><span>Son maçlar</span><span class="tiny muted">' + (S.recent ? S.recent.length : 0) + '</span></div>'
    + ((S.recent && S.recent.length)
      ? S.recent.slice(0, 4).map((r) =>
          '<div class="kv"><span class="muted small">H' + r.week + ' · ' + r.opp + '</span>'
          + '<b style="color:' + (r.win ? 'var(--acc)' : r.draw ? 'var(--warn)' : 'var(--bad)') + '">' + r.score + '</b></div>').join('')
      : '<div class="tiny muted">Henüz maç oynamadın.</div>')
  + '</div>'
  + '<button class="btn" data-act="startMatch">MAÇA ÇIK ⚽</button>'
  + '<div class="tiny muted center" style="margin-top:10px;line-height:1.5">Maçta 3 kritik an yaşayacaksın. Seçimlerin gol, asist ve reytingini belirler.</div>';
}

function viewMatchScreen() {
  const ms = matchState;
  const c = club(S.clubId);
  const opp = club(ms.oppId);
  const mom = ms.moments[ms.idx];

  if (ms.done && ms.result) {
    const r = ms.result;
    return ''
    + '<div class="matchhead">'
      + '<div class="tiny muted">MAÇ SONUCU</div>'
      + '<div class="score">' + c.name + ' ' + r.team + ' - ' + r.against + ' ' + opp.name + '</div>'
      + '<div class="small" style="color:' + (r.win ? 'var(--acc)' : r.draw ? 'var(--warn)' : 'var(--bad)') + '">'
      + (r.win ? 'GALİBİYET' : r.draw ? 'BERABERLİK' : 'MAĞLUBİYET') + ' · Reyting ' + ms.rating.toFixed(1) + '</div>'
    + '</div>'
    + '<div class="card"><div class="card-title"><span>Maç raporu</span></div>'
      + ms.lines.map((l) => '<div class="logline">' + l + '</div>').join('')
      + '<div class="kv" style="margin-top:10px"><span class="muted small">Gol / Asist</span><b>' + ms.gol + ' / ' + ms.asist + '</b></div>'
      + '<div class="kv"><span class="muted small">Kazanç</span><b>€' + fmt(r.money) + '</b></div>'
      + '<div class="kv"><span class="muted small">Form</span><b>' + Math.round(S.form) + '</b></div>'
    + '</div>'
    + '<div class="card"><div class="card-title"><span>Sezon durumu</span><span class="tiny muted">Hafta ' + Math.min(S.season.week, TOTAL_WEEKS) + '/' + TOTAL_WEEKS + '</span></div>'
      + '<div class="kv"><span class="muted small">Puan</span><b>' + S.season.pts + '</b></div>'
      + '<div class="kv"><span class="muted small">Sezon golü / asist</span><b>' + S.season.gol + ' / ' + S.season.asist + '</b></div>'
      + '<div class="kv"><span class="muted small">Moral</span><b>' + Math.round(S.morale) + '</b></div>'
      + '<div class="kv"><span class="muted small">Açık hata</span><b>' + S.bugs.active.length + '</b></div>'
    + '</div>'
    + '<button class="btn" data-act="matchContinue">DEVAM ➜</button>';
  }

  return ''
  + '<div class="matchhead">'
    + '<div class="vs"><b>' + c.name + '</b><span>vs</span><b>' + opp.name + '</b></div>'
    + '<div class="score">' + ms.team + ' - 0</div>'
    + '<div class="tiny muted">Kritik an ' + (ms.idx + 1) + '/3 · Taktik: ' + ms.focus + '</div>'
  + '</div>'
  + '<div class="moment">'
    + '<p>' + mom.q + '</p>'
    + mom.opts.map((o, i) =>
        '<button class="opt" data-act="moment" data-arg="' + i + '">' + o.label
        + '<span class="meta">' + STAT_LABEL[o.stat] + ' ' + Math.round(S.stats[o.stat]) + ' · zorluk ' + o.diff + '</span></button>').join('')
  + '</div>'
  + '<div class="card"><div class="card-title"><span>Canlı anlatım</span><span class="tiny muted">' + ms.idx + '/3</span></div>'
    + (ms.lines.length
      ? ms.lines.map((l) => '<div class="logline">' + l + '</div>').join('')
      : '<div class="tiny muted">İlk kritik an geliyor. Kararını ver.</div>')
    + '</div>';
}

/* ---------------- transfer ---------------- */
function viewTransfer() {
  const c = club(S.clubId);

  const rows = CLUBS.filter((x) => x.id !== S.clubId).sort((a, b) => a.prestige - b.prestige).map((x) => {
    const chk = reqCheck(x.id);
    const isTarget = S.targetId === x.id;
    return '<div class="list-item">'
      + '<span class="dot-c" style="background:' + x.color + '"></span>'
      + '<div style="flex:1;min-width:0">'
        + '<div class="small"><b>' + x.name + '</b> ' + (isTarget ? '<span class="badge g">HEDEF</span>' : '') + '</div>'
        + '<div class="small muted" style="font-size:11px">' + TIER_NAME[x.tier] + ' · OVR ' + chk.ovr.need + ' · gol ' + chk.gol.need + '</div>'
      + '</div>'
      + (chk.all ? '<span class="tag ok">UYGUN</span>' : '<span class="tag mid">EKSİK</span>')
      + '<button class="chip" data-act="setTarget" data-arg="' + x.id + '" style="min-height:42px;padding:8px 12px;font-size:11.5px;font-weight:800">Hedef</button>'
    + '</div>';
  }).join('');

  const targetCard = S.targetId ? (() => {
    const chk = reqCheck(S.targetId);
    const t = club(S.targetId);
    const line = (label, o, extra) =>
      '<div class="kv"><span class="muted small">' + label + '</span><b style="color:' + (o.ok ? 'var(--acc)' : 'var(--bad)') + '">'
      + o.have + ' / ' + o.need + ' ' + (o.ok ? '✔' : '✖') + '</b></div>';
    return '<div class="card hl">'
      + '<div class="card-title"><span>Hedef: ' + t.name + '</span>' + (chk.all ? '<span class="tag ok">ŞARTLAR TAMAM</span>' : '<span class="tag high">EKSİK</span>') + '</div>'
      + line('Genel puan (OVR)', chk.ovr)
      + line('Sezon golü', chk.gol)
      + line('Moral', chk.moral)
      + '<div class="tiny muted" style="margin:8px 0 10px">Bu şartları sağlarsan ' + t.name + ' sana teklif verir. Sağlayamazsan transfer gerçekleşmez.</div>'
      + '<button class="btn ' + (chk.all ? '' : 'ghost') + '" data-act="talkAgent">📞 Menajerle görüş</button>'
    + '</div>';
  })() : '<div class="card"><div class="tiny muted">Yukarıdan bir kulübe dokunup "Hedef" seç. Hedefe ulaşmak için OVR, sezon golü ve moral şartlarını tamamlaman gerekir.</div></div>';

  const offersHtml = S.offers.length ? S.offers.map((o, i) => {
    const oc = club(o.clubId);
    return '<div class="list-item">'
      + '<span class="dot-c" style="background:' + oc.color + '"></span>'
      + '<div style="flex:1"><div class="small"><b>' + oc.name + '</b> ' + (o.target ? '<span class="badge g">HAYALİN</span>' : '') + '</div>'
      + '<div class="tiny muted">€' + fmt(o.wage) + '/hafta · imza €' + fmt(o.signing) + '</div></div>'
      + '<button class="chip done" data-act="acceptOffer" data-arg="' + i + '">İmzala</button>'
    + '</div>';
  }).join('') : '<div class="tiny muted">Şu an teklif yok. Sezon sonunda uygun kulüpler teklif gönderir; menajerinle görüşerek de teklif isteyebilirsin.</div>';

  return ''
  + '<div class="card"><div class="card-title"><span>Sözleşme</span><span class="tiny muted">' + c.name + '</span></div>'
    + '<div class="kv"><span class="muted small">Kulüp</span><b>' + c.name + '</b></div>'
    + '<div class="kv"><span class="muted small">Lig</span><b>' + TIER_NAME[c.tier] + '</b></div>'
    + '<div class="kv"><span class="muted small">Maaş</span><b>€' + fmt(S.wage) + ' / hafta</b></div>'
    + '<div class="kv"><span class="muted small">Piyasa değeri</span><b>€' + fmt(marketValue()) + '</b></div>'
  + '</div>'
  + targetCard
  + '<div class="card"><div class="card-title"><span>Teklifler</span><span class="tiny muted">' + S.offers.length + '</span></div>' + offersHtml + '</div>'
  + '<div class="card"><div class="card-title"><span>Kulüpler</span><span class="tiny muted">en alt ligden yukarı</span></div>' + rows + '</div>';
}

/* ---------------- ilişki ---------------- */
function viewRelation() {
  const g = S.girl;
  const st = g.status || 'sevgili';
  const blocked = !!g.pending || st === 'ara';

  const sceneHtml = g.pending ? (function () {
    const sc = REL_SCENES[g.pending];
    return '<div class="card hl"><div class="card-title"><span>' + sc.icon + ' ' + sc.kind + '</span><span class="badge">olay</span></div>'
      + '<div style="font-size:16px;font-weight:800;margin-bottom:6px">' + sc.title + '</div>'
      + '<div class="small" style="line-height:1.55;color:#cfe0f5;margin-bottom:12px">' + sc.text.replace('{name}', esc(g.name)) + '</div>'
      + sc.opts.map((o, i) => '<button class="opt" data-act="scene" data-arg="' + i + '">' + o.label
        + '<span class="meta">' + optMeta(o) + '</span></button>').join('')
    + '</div>';
  })() : '';

  const btns = Object.keys(DATES).map((k) => {
    const d = DATES[k];
    return '<button class="act" data-act="date" data-arg="' + k + '" style="' + (blocked ? 'opacity:.45' : '') + '">'
      + '<span class="ic">' + d.icon + '</span>'
      + '<span class="tx"><b>' + d.label + '</b><small>+' + d.meter + ' ilişki · gerginlik ' + d.tension + ' · -' + d.energy + ' enerji</small></span>'
      + '<span class="cost">' + (d.cost ? '€' + fmt(d.cost) : 'ücretsiz') + '</span>'
    + '</button>';
  }).join('');

  const reqs = proposeReqs();
  const reqHtml = reqs.map((r) => '<div class="row small" style="margin-bottom:6px"><span>' + (r.ok ? '✅ ' : '⬜ ') + r.t + '</span><b class="muted">' + r.have + '</b></div>').join('');

  const proposalCard = (st === 'sevgili' && !g.pending)
    ? '<div class="card"><div class="card-title"><span>Evlilik teklifi</span><span class="tiny muted">ileri seviye</span></div>'
      + reqHtml
      + (reqs.every((r) => r.ok)
        ? '<button class="btn" style="margin-top:8px" data-act="propose">💍 EVLİLİK TEKLİFİ ET</button>'
        : '<div class="tiny muted" style="margin-top:6px;line-height:1.6">Tüm şartlar tamamlanınca teklif edebilirsin. Nişan, maçlarda kalıcı moral desteği verir.</div>')
    + '</div>'
    : '';

  const winCard = st === 'ara'
    ? '<div class="card hl"><div class="card-title"><span>Gönlünü al</span><span class="badge">ara</span></div>'
      + '<div class="small muted" style="line-height:1.6;margin-bottom:10px">Ara verdiniz. Mesaj at, kapısına git, özür dile. Her deneme ilişkiyi biraz toparlar; yeterince yaklaşınca barışırsınız.</div>'
      + '<button class="btn" data-act="winback">ONU GERİ KAZAN · -8 enerji</button>'
    + '</div>'
    : '';

  const history = (g.history || []).slice(0, 3).map((h) =>
    '<div class="logline" style="margin-bottom:6px"><b>' + h.title + '</b> — ' + h.txt + '</div>').join('');

  return ''
  + '<div class="card hl"><div class="center" style="padding:6px 0 2px"><div class="hero">' + (st === 'nisanli' ? '💍' : st === 'ara' ? '💔' : g.meter >= 65 ? '❤️' : '💚') + '</div>'
    + '<div style="font-size:18px;font-weight:800">' + esc(g.name) + '</div>'
    + '<div class="small" style="color:var(--acc);margin-top:3px">' + relStatusText() + '</div></div>'
    + '<div class="lbl"><span>İlişki puanı</span><b>' + Math.round(g.meter) + ' / 100</b></div>'
    + bar(g.meter, g.meter < 30 ? 'bad' : 'purple')
    + '<div class="lbl"><span>Gerginlik</span><b>' + Math.round(g.tension) + ' / 100</b></div>'
    + bar(g.tension, g.tension >= 60 ? 'bad' : 'blue')
    + '<div class="tiny muted" style="margin-top:9px;line-height:1.5">' + relEffectText() + '</div>'
  + '</div>'
  + sceneHtml
  + winCard
  + (st === 'ara' ? '' : '<div class="card"><div class="card-title"><span>Birlikte vakit geçir</span><span class="tiny muted">enerji harcar</span></div>'
    + btns
    + (g.pending ? '<div class="tiny" style="color:var(--warn);margin-top:4px">Önce yukarıdaki olayı çözmelisin.</div>' : '')
  + '</div>')
  + proposalCard
  + (history ? '<div class="card"><div class="card-title"><span>Son olaylar</span></div>' + history + '</div>' : '')
  + '<div class="card"><div class="card-title"><span>Nasıl işler?</span></div>'
    + '<div class="tiny muted" style="line-height:1.7">İlişki puanı her maçtan sonra biraz düşer; ihmal edersen gerginlik artar ve kavga, kıskançlık ya da ayrılık konuşması tetiklenir. Aşık olduğunda maçlarda küçük bir başarı desteği alırsın; kavga ve ayrılık ise performansını ve moralini düşürür. Nişan kalıcı destek verir. Tüm sahneler yetişkin içeriksizdir.</div>'
  + '</div>';
}

/* ---------------- hatalar ---------------- */
function viewBugs() {
  const active = S.bugs.active.map((id) => {
    const b = bugDef(id);
    return '<div class="bug"><div class="bh"><span>' + b.title + '</span>' + bugSevTag(b.sev) + '</div>'
      + '<div class="bd">' + b.desc + '</div></div>';
  }).join('') || '<div class="bug fixed"><div class="bh"><span>Tüm hatalar kapalı 🎉</span><span class="tag ok">TEMİZ</span></div>'
      + '<div class="bd">Sürüm v' + S.version + ' stabil. Maç oynadıkça regresyon testi yeni hatalar bulabilir.</div></div>';

  const fixed = S.bugs.fixedList.slice(0, 6).map((id) => {
    const b = bugDef(id);
    return '<div class="bug fixed"><div class="bh"><span>' + b.title + '</span><span class="tag ok">DÜZELTİLDİ</span></div>'
      + '<div class="bd">' + b.desc + '</div></div>';
  }).join('');

  return ''
  + '<div class="card hl"><div class="card-title"><span>Sürüm kontrolü</span><span class="badge">v' + S.version + '</span></div>'
    + '<div class="split">'
      + '<div class="stat"><div class="v">' + S.bugs.active.length + '</div><div class="k">Açık hata</div></div>'
      + '<div class="stat"><div class="v">' + S.bugs.patched + '</div><div class="k">Kapatılan</div></div>'
    + '</div>'
    + '<div class="tiny muted" style="margin-top:10px;line-height:1.6">Bu oyun beta: hatalar gerçekten oynanışı etkiliyor. Her oynadığın maçtan sonra bir hata kapatılır; kapatılan hata sayısı sürüm numarasını yükseltir. Hatalar bitince oyun rahatlar, ama sezon ilerledikçe regresyon olarak geri gelebilirler.</div>'
  + '</div>'
  + '<div class="card"><div class="card-title"><span>Açık hatalar</span><span class="tiny muted">' + S.bugs.active.length + '</span></div>' + active + '</div>'
  + (fixed ? '<div class="card"><div class="card-title"><span>Son düzeltmeler</span></div>' + fixed + '</div>' : '')
  + '<div class="card"><div class="card-title"><span>Kayıt</span></div>'
    + '<div class="tiny muted" style="margin-bottom:10px">Oyun otomatik kaydedilir. Sıfırlamak istersen tüm kariyer silinir.</div>'
    + '<button class="btn ghost sm" data-act="reset">Kariyeri sıfırla</button>'
  + '</div>';
}

/* ---------------- sezon sonu ---------------- */
function viewSeasonEnd() {
  const e = S.end;
  const rows = e.table.map((t, i) =>
    '<div class="list-item"><span class="dot-c" style="background:' + (t.me ? 'var(--acc)' : '#2b3f5c') + '"></span>'
    + '<div style="flex:1" class="small"><b>' + (i + 1) + '. ' + t.name + '</b>' + (t.me ? ' <span class="badge g">SEN</span>' : '') + '</div>'
    + '<b class="small">' + t.pts + '</b></div>'
  ).join('');

  const awards = e.awards.length ? e.awards.map((a) => '<div class="logline good">' + a + '</div>').join('')
    : '<div class="logline">Bu sezon kupa yok, gelecek sezon daha iyisini yap.</div>';

  const offers = S.offers.length ? S.offers.map((o, i) => {
    const oc = club(o.clubId);
    return '<div class="list-item"><span class="dot-c" style="background:' + oc.color + '"></span>'
      + '<div style="flex:1"><div class="small"><b>' + oc.name + '</b> ' + (o.target ? '<span class="badge g">HAYALİN</span>' : '') + '</div>'
      + '<div class="tiny muted">€' + fmt(o.wage) + '/hafta · imza €' + fmt(o.signing) + '</div></div>'
      + '<button class="chip done" data-act="acceptOffer" data-arg="' + i + '">İmzala</button></div>';
  }).join('') : '<div class="tiny muted">Bu sezon teklif yok. Hedef kulübün şartlarını tamamlamayı dene.</div>';

  return ''
  + '<div class="card hl center"><div class="card-title" style="justify-content:center"><span>' + S.season.year + ' SEZON SONU</span></div>'
    + '<div class="hero">' + (e.pos === 1 ? '🏆' : e.pos <= 3 ? '🥉' : '📋') + '</div>'
    + '<div style="font-size:20px;font-weight:900">' + e.pos + '. sıra</div>'
    + '<div class="small muted">' + e.seasonGol + ' gol · ' + e.seasonAsist + ' asist · ort. ' + (e.avg ? e.avg.toFixed(2) : '-') + ' reyting</div>'
    + '<div class="kv" style="margin-top:10px"><span class="muted small">OVR gelişimi</span><b style="color:var(--acc)">' + e.beforeOvr + ' → ' + ovr() + ' (+' + e.growth + ')</b></div>'
    + '<div class="kv"><span class="muted small">Sezon primi</span><b>€' + fmt(e.bonus) + '</b></div>'
    + '<div class="kv"><span class="muted small">Yaş / Maaş</span><b>' + S.age + ' · €' + fmt(S.wage) + '</b></div>'
  + '</div>'
  + '<div class="card"><div class="card-title"><span>Lig tablosu</span></div>' + rows + '</div>'
  + '<div class="card"><div class="card-title"><span>Ödüller</span></div>' + awards + '</div>'
  + '<div class="card"><div class="card-title"><span>Transfer teklifleri</span><span class="tiny muted">' + S.offers.length + '</span></div>' + offers + '</div>'
  + '<div style="height:10px"></div>'
  + '<button class="btn" data-act="newSeason">YENİ SEZONA BAŞLA ➜</button>'
  + '<div style="height:6px"></div>';
}

/* ============================================================
   ONBOARDING
   ============================================================ */
function renderOnboarding() {
  $('#topbar').innerHTML = '<div class="tb-avatar">⚽</div><div class="tb-main"><div class="tb-name">Kariyer Modu</div>'
    + '<div class="tb-club">Mobil futbol kariyeri · beta</div></div>';
  $('#tabs').innerHTML = '';
  $('#main').innerHTML = '<div class="card center"><div class="hero">⚽</div><h2 style="margin:6px 0">Kariyer Modu</h2>'
    + '<div class="small muted" style="line-height:1.6">Mobil futbol kariyer oyunu.<br>Maçlar oyna, hataları kapat, transfer hedeflerini tamamla, hayalindeki kulübe git.</div></div>';

  const clubs = starts().map((c, i) =>
    '<option value="' + c.id + '"' + (i === 0 ? ' selected' : '') + '>' + c.name + '</option>').join('');

  $('#modal').classList.remove('hidden');
  $('#modal').innerHTML = '<div class="sheet">'
    + '<h3>Kariyerini kur</h3>'
    + '<div class="sub">18 yaşındasın, ilk profesyonel sözleşmen masada. Karakterini oluştur.</div>'
    + '<label class="f">Adın</label><input class="f" id="f-name" value="Arda" maxlength="18" />'
    + '<label class="f">Pozisyon</label><input class="f" id="f-pos" value="Forvet" maxlength="20" />'
    + '<div class="chips" style="margin-top:7px">'
      + Object.keys(POS).map((p) => '<button class="chip" data-act="pickPos" data-arg="' + p + '">' + p + '</button>').join('')
    + '</div>'
    + '<label class="f">Başlangıç kulübü</label><input class="f" id="f-club" list="clubList" value="' + starts()[0].name + '" />'
    + '<datalist id="clubList">' + clubs + '</datalist>'
    + '<div class="chips" style="margin-top:7px">'
      + starts().map((c) => '<button class="chip" data-act="pickClub" data-arg="' + c.id + '">' + c.name + '</button>').join('')
    + '</div>'
    + '<label class="f">Kız arkadaşının adı</label><input class="f" id="f-girl" value="Elif" maxlength="16" />'
    + '<div class="tiny muted" style="margin-top:12px;line-height:1.6">Bu bir kariyer simülasyonu. İlişki kıskançlık, kavga, ayrılık riski ve evlilik teklifi sahneleriyle moral/performans üzerinden işler; yetişkin içerik yok.</div>'
    + '<button class="btn" style="margin-top:14px" data-act="startGame">KARİYERE BAŞLA</button>'
  + '</div>';
}

/* ============================================================
   ETKİLEŞİM
   ============================================================ */
let onboardPos = 'Forvet';
let onboardClub = null;

document.addEventListener('click', (e) => {
  const el = e.target.closest('[data-act]');
  if (!el) return;
  const act = el.getAttribute('data-act');
  const arg = el.getAttribute('data-arg');

  if (act === 'tab') { activeTab = arg; render(); return; }
  if (act === 'pickPos') {
    onboardPos = arg;
    const inp = $('#f-pos'); if (inp) inp.value = arg;
    document.querySelectorAll('[data-act="pickPos"]').forEach((b) => b.classList.toggle('on', b.getAttribute('data-arg') === arg));
    return;
  }
  if (act === 'pickClub') {
    onboardClub = arg;
    const inp = $('#f-club'); if (inp) inp.value = club(arg).name;
    document.querySelectorAll('[data-act="pickClub"]').forEach((b) => b.classList.toggle('on', b.getAttribute('data-arg') === arg));
    return;
  }
  if (act === 'startGame') {
    const name = ($('#f-name') && $('#f-name').value.trim()) || 'Oyuncu';
    const girl = ($('#f-girl') && $('#f-girl').value.trim()) || 'Elif';
    let clubId = onboardClub;
    if (!clubId) {
      const typed = ($('#f-club') && $('#f-club').value.trim()) || '';
      const found = CLUBS.find((c) => c.name.toLowerCase() === typed.toLowerCase());
      clubId = found ? found.id : 'akdeniz';
    }
    const posInput = ($('#f-pos') && $('#f-pos').value.trim()) || '';
    const posKey = Object.keys(POS).find((p) => p.toLowerCase() === posInput.toLowerCase()) || onboardPos;
    newGame({ name: name, pos: posKey, clubId: clubId, girlName: girl });
    $('#modal').classList.add('hidden');
    activeTab = 'kariyer';
    render();
    toast('Kariyer başladı: ' + club(clubId).name);
    return;
  }
  if (!S) return;

  if (act === 'startMatch') { startMatch(); return; }
  if (act === 'focus') { pendingFocus = arg; render(); return; }
  if (act === 'moment') { chooseOption(parseInt(arg, 10)); return; }
  if (act === 'matchContinue') {
    if (S.phase === 'ended') { matchState = null; render(); return; }
    joinMatchScreen();
    return;
  }
  if (act === 'train') { train(arg); return; }
  if (act === 'rest') {
    if (S.weekUsage.rest >= REST_PER_WEEK) { toast('Bu hafta yeterince dinlendin (' + REST_PER_WEEK + '/hafta).'); return; }
    S.weekUsage.rest++;
    S.stamina = clamp(S.stamina + 22, 0, 100);
    S.form = clamp(S.form + 1, 10, 100);
    addLog('😴 Dinlendin, enerji +22.');
    save(); render(); return;
  }
  if (act === 'date') { goDate(arg); return; }
  if (act === 'scene') { resolveRelScene(parseInt(arg, 10)); return; }
  if (act === 'winback') { winBack(); return; }
  if (act === 'propose') { openProposal(); return; }
  if (act === 'setTarget') { setTarget(arg); return; }
  if (act === 'talkAgent') { talkAgent(); return; }
  if (act === 'acceptOffer') { acceptOffer(parseInt(arg, 10)); return; }
  if (act === 'newSeason') { startNextSeason(); return; }
  if (act === 'reset') {
    if (confirm('Tüm kariyer silinsin mi?')) {
      localStorage.removeItem(LS_KEY);
      S = null; matchState = null;
      render();
      toast('Kariyer sıfırlandı.');
    }
    return;
  }
});

/* ============================================================
   BAŞLAT
   ============================================================ */
function init() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      if (parsed && parsed.season && parsed.stats) S = parsed;
      if (S && !S.recent) S.recent = [];
      if (S && !S.weekUsage) S.weekUsage = { train: 0, rest: 0 };
      if (S && S.girl) {
        if (typeof S.girl.meter !== 'number') S.girl.meter = 32;
        if (!S.girl.status) S.girl.status = 'sevgili';
        if (typeof S.girl.tension !== 'number') S.girl.tension = 8;
        if (!('pending' in S.girl)) S.girl.pending = null;
        if (!S.girl.history) S.girl.history = [];
      }
    }
  } catch (e) { S = null; }
  if (S) { render(); } else { renderOnboarding(); }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
