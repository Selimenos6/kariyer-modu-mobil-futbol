'use strict';

/* ============================================================
   KARİYER MODU — Mobil Futbol Kariyer Oyunu
   game.js: veri, durum, kayıt, sezon ve transfer mantığı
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
    drinkUsed: false,
    settings: { quality: 'dengeli', fx: true, fps: false },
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
  stopLiveClock();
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

