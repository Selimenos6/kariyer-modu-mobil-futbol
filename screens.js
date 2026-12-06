/* ============================================================
   EKRANLAR 2 — ilişki, hatalar, sezon sonu, onboarding, etkileşim
   ============================================================ */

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
  if (act === 'drink') { drink(); return; }
  if (act === 'quality') { setQuality(arg); return; }
  if (act === 'toggleFx') { toggleFx(); return; }
  if (act === 'toggleFps') { toggleFps(); return; }
  if (act === 'focus') { pendingFocus = arg; render(); return; }
  if (act === 'speed') { setSpeed(parseInt(arg, 10)); return; }
  if (act === 'skipMatch') { skipMatch(); return; }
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
      stopLiveClock();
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
function sanitizeSave(p) {
  if (!p || typeof p !== 'object' || Array.isArray(p) || !p.season || !p.stats) return null;
  const num = (v, a, b, d) => (typeof v === 'number' && isFinite(v) ? clamp(v, a, b) : d);
  const txt = (v, max, d) => String(v == null ? d : v).replace(/[^\p{L}\p{N} .'_-]/gu, '').replace(/\s+/g, ' ').trim().slice(0, max) || d;
  const s = p;
  s.name = txt(s.name, 18, 'Oyuncu');
  s.pos = POS[s.pos] ? s.pos : 'Forvet';
  s.clubId = club(s.clubId) ? s.clubId : 'akdeniz';
  s.age = Math.round(num(s.age, 16, 60, 18));
  s.money = Math.round(num(s.money, 0, 1e9, 30000));
  s.wage = Math.round(num(s.wage, 0, 1e7, 9000));
  s.form = num(s.form, 10, 100, 62);
  s.morale = num(s.morale, 0, 100, 70);
  s.stamina = num(s.stamina, 0, 100, 100);
  s.targetId = club(s.targetId) ? s.targetId : null;
  s.offers = Array.isArray(s.offers) ? s.offers.filter((o) => o && club(o.clubId)).slice(0, 20) : [];
  s.drinkUsed = !!s.drinkUsed;
  s.recent = Array.isArray(s.recent) ? s.recent.slice(0, 5) : [];
  s.log = Array.isArray(s.log) ? s.log.slice(0, 40) : [];
  s.log.forEach((l) => { if (l && typeof l === 'object') l.t = txt(l.t, 220, ''); });
  s.weekUsage = s.weekUsage && typeof s.weekUsage === 'object' ? s.weekUsage : { train: 0, rest: 0 };
  s.weekUsage.train = Math.round(num(s.weekUsage.train, 0, 3, 0));
  s.weekUsage.rest = Math.round(num(s.weekUsage.rest, 0, 2, 0));
  for (const k in STAT_LABEL) s.stats[k] = num(s.stats[k], 30, 96, 48);
  if (!s.bugs || !Array.isArray(s.bugs.active)) s.bugs = { active: [], patched: 0, fixedList: [] };
  s.bugs.active = s.bugs.active.filter((id) => !!bugDef(id)).slice(0, 5);
  s.bugs.fixedList = Array.isArray(s.bugs.fixedList) ? s.bugs.fixedList.filter((id) => !!bugDef(id)).slice(0, 20) : [];
  s.bugs.patched = Math.round(num(s.bugs.patched, 0, 999, 0));
  if (!s.girl || typeof s.girl !== 'object') s.girl = { name: 'Elif', meter: 32, status: 'sevgili', tension: 8, pending: null, scenes: 0, history: [] };
  s.girl.name = txt(s.girl.name, 16, 'Elif');
  s.girl.meter = num(s.girl.meter, 0, 100, 32);
  s.girl.tension = num(s.girl.tension, 0, 100, 8);
  s.girl.status = ['sevgili', 'ara', 'nisanli'].includes(s.girl.status) ? s.girl.status : 'sevgili';
  s.girl.pending = s.girl.pending && REL_SCENES[s.girl.pending] ? s.girl.pending : null;
  s.girl.history = Array.isArray(s.girl.history) ? s.girl.history.slice(0, 4) : [];
  if (!s.settings || typeof s.settings !== 'object') s.settings = { quality: 'dengeli', fx: true, fps: false };
  s.settings.quality = ['yuksek', 'dengeli', 'performans'].includes(s.settings.quality) ? s.settings.quality : 'dengeli';
  s.settings.fx = s.settings.fx !== false;
  s.settings.fps = !!s.settings.fps;
  const sea = s.season;
  sea.week = Math.round(num(sea.week, 1, TOTAL_WEEKS + 1, 1));
  sea.pts = Math.round(num(sea.pts, 0, 999, 0));
  sea.gol = Math.round(num(sea.gol, 0, 999, 0));
  sea.asist = Math.round(num(sea.asist, 0, 999, 0));
  sea.matches = Math.round(num(sea.matches, 0, 999, 0));
  sea.gf = Math.round(num(sea.gf, 0, 999, 0));
  sea.ga = Math.round(num(sea.ga, 0, 999, 0));
  sea.ratingSum = num(sea.ratingSum, 0, 9999, 0);
  sea.ratingN = Math.round(num(sea.ratingN, 0, 999, 0));
  if (!Array.isArray(sea.obj)) sea.obj = newSeason(2026).obj;
  if (!s.career || typeof s.career !== 'object') s.career = { gol: 0, asist: 0, mac: 0, sezon: 1, kulup: 0 };
  s.career.gol = Math.round(num(s.career.gol, 0, 99999, 0));
  s.career.asist = Math.round(num(s.career.asist, 0, 99999, 0));
  s.career.mac = Math.round(num(s.career.mac, 0, 99999, 0));
  s.career.sezon = Math.round(num(s.career.sezon, 1, 999, 1));
  s.career.kulup = Math.round(num(s.career.kulup, 0, 99999, 0));
  if (!['season', 'ended'].includes(s.phase)) s.phase = 'season';
  s.version = txt(s.version, 12, '1.0.0');
  return s;
}

function init() {
  try {
    const raw = localStorage.getItem(LS_KEY);
    if (raw) {
      const parsed = JSON.parse(raw);
      S = sanitizeSave(parsed);
      if (S) save();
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
  if (S) { applySettings(); render(); } else { renderOnboarding(); }
}

if (document.readyState === 'loading') document.addEventListener('DOMContentLoaded', init);
else init();
