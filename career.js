/* ============================================================
   KARİYER AKTİVİTELERİ — antrenman, ilişki, ayarlar, render
   game.js'den sonra yüklenir.
   ============================================================ */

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

/* ---------------- enerji içeceği / ayarlar ---------------- */
function drink() {
  if (!S) return;
  if (S.drinkUsed) { toast('Bu maç için zaten içtin.'); return; }
  if (S.money < 3500) { toast('Yeterli paran yok (€3.500).'); return; }
  if (S.stamina >= 100) { toast('Enerjin zaten dolu.'); return; }
  S.money -= 3500;
  S.stamina = clamp(S.stamina + 18, 0, 100);
  S.drinkUsed = true;
  addLog('🥤 Enerji içeceği: +18 enerji.');
  toast('Enerji +18');
  save();
  render();
}

let fpsRaf = null;
function setFpsMeter(on) {
  const el = document.getElementById('fps');
  if (!on) {
    if (fpsRaf) cancelAnimationFrame(fpsRaf);
    fpsRaf = null;
    if (el) el.remove();
    return;
  }
  if (fpsRaf) return;
  let node = el;
  if (!node) {
    node = document.createElement('div');
    node.id = 'fps';
    node.className = 'fps';
    document.body.appendChild(node);
  }
  let last = performance.now(), frames = 0, acc = 0;
  const loop = (t) => {
    frames++;
    acc += t - last;
    last = t;
    if (acc >= 500) {
      node.textContent = Math.round(frames * 1000 / acc) + ' FPS';
      frames = 0;
      acc = 0;
    }
    fpsRaf = requestAnimationFrame(loop);
  };
  fpsRaf = requestAnimationFrame(loop);
}

function applySettings() {
  if (!S) return;
  const st = S.settings || (S.settings = { quality: 'dengeli', fx: true, fps: false });
  document.body.classList.remove('q-high', 'q-mid', 'q-low');
  document.body.classList.add(st.quality === 'yuksek' ? 'q-high' : st.quality === 'performans' ? 'q-low' : 'q-mid');
  document.body.classList.toggle('fx-off', !st.fx);
  setFpsMeter(!!st.fps);
}

function toggleFx() {
  if (!S) return;
  if (!S.settings) S.settings = { quality: 'dengeli', fx: true, fps: false };
  S.settings.fx = !S.settings.fx;
  applySettings();
  save();
  render();
}

function toggleFps() {
  if (!S) return;
  if (!S.settings) S.settings = { quality: 'dengeli', fx: true, fps: false };
  S.settings.fps = !S.settings.fps;
  applySettings();
  save();
  render();
}

function setQuality(q) {
  if (!S) return;
  if (!S.settings) S.settings = { quality: 'dengeli', fx: true, fps: false };
  S.settings.quality = q === 'yuksek' || q === 'performans' ? q : 'dengeli';
  applySettings();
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
  main.scrollTop = (matchState && !matchState.done) ? main.scrollTop : 0;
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

