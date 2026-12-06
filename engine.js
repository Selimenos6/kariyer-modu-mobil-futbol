/* ============================================================
   MAÇ MOTORU — canlı simülasyon ve maç ekranı
   game.js'den sonra yüklenir; aynı global kapsamı paylaşır.
   ============================================================ */

/* ---------------- canlı maç motoru ---------------- */
const TEAM_NAMES = ['Emre', 'Barış', 'Serkan', 'Kaan', 'Mert', 'Tolga', 'Uğur', 'Cenk'];
const OPP_NAMES = ['Rafa', 'Diego', 'Lucas', 'Marco', 'Ivan', 'Nico', 'Samir', 'Jonas'];
const MOMENT_MIN = [14, 39, 71];
let liveTimer = null;

function startMatch() {
  const opp = nextOpponent();
  const m = [];
  const bag = MOMENTS.slice();
  for (let i = 0; i < 3; i++) m.push(bag.splice(ri(0, bag.length - 1), 1)[0]);
  stopLiveClock();
  matchState = {
    oppId: opp.id, focus: pendingFocus, idx: 0, moments: m,
    gol: 0, asist: 0, team: 0, oppGoals: 0, rating: 6.0, lines: [], last: null, done: false,
    result: null,
    minute: 0, speed: 2, waiting: false,
    momentMin: MOMENT_MIN.map((x) => clamp(x + ri(-2, 3), 5, 86)),
    events: [], mom: 50, poss: 50, attacksMe: 0, attacksOpp: 0,
    shotsMe: 0, shotsOpp: 0, onMe: 0, onOpp: 0,
    ball: { x: 50, y: 50 }, halfDone: false,
  };
  activeTab = 'mac';
  render();
  startLiveClock();
}

function stopLiveClock() {
  if (liveTimer) { clearTimeout(liveTimer); liveTimer = null; }
}

function startLiveClock() {
  stopLiveClock();
  const ms = matchState;
  if (!ms || ms.done || ms.waiting) return;
  const delay = Math.max(30, Math.round(340 / (ms.speed || 1)));
  liveTimer = setTimeout(liveTick, delay);
}

function liveTick() {
  liveTimer = null;
  const ms = matchState;
  if (!ms || ms.done || ms.waiting) return;
  simulateMinute(false);
  if (!matchState || matchState.done) { render(); return; }
  updateLiveUI();
  startLiveClock();
}

function setSpeed(v) {
  const ms = matchState;
  if (!ms || !v) return;
  ms.speed = v;
  updateLiveUI();
  if (!ms.waiting && !ms.done) startLiveClock();
}

function skipMatch() {
  const ms = matchState;
  if (!ms || ms.done) return;
  stopLiveClock();
  ms.waiting = false;
  let guard = 0;
  while (matchState && !matchState.done && guard++ < 400) simulateMinute(true);
  render();
}

function pushFeed(text, kind) {
  const ms = matchState;
  if (!ms) return;
  ms.events.unshift({ min: ms.minute, text: text, kind: kind || '' });
  ms.events = ms.events.slice(0, 60);
  if (kind === 'goal' || kind === 'oppgoal') {
    ms.lines.push(text);
    ms.lines = ms.lines.slice(-40);
  }
}

function ballAt(x, y) {
  const ms = matchState;
  if (!ms) return;
  ms.ball = { x: clamp(x, 3, 97), y: clamp(y, 12, 88) };
}

function momentChance(o) {
  const ms = matchState;
  const c = club(S.clubId);
  const opp = club(ms.oppId);
  let chance = 0.20 + (S.stats[o.stat] - o.diff) / 100 * 1.6
    + (S.form - 60) / 300 + (S.stamina - 70) / 400
    - (opp.prestige - c.prestige) / 250
    + ((ms.mom || 50) - 50) / 700;
  if (o.stat === 'sut' && hasBug('shot')) chance -= 0.18;
  if (o.stat === 'pas' && hasBug('pass')) chance -= 0.12;
  chance += girlChance();
  return clamp(chance, 0.08, 0.90);
}

function simulateMinute(auto) {
  const ms = matchState;
  if (!ms || ms.done) return;
  ms.minute++;
  const c = club(S.clubId);
  const opp = club(ms.oppId);

  if (ms.minute === 1) pushFeed('Maç başladı: ' + c.name + ' - ' + opp.name, 'info');
  if (!ms.halfDone && ms.minute >= 45) {
    ms.halfDone = true;
    pushFeed('İlk yarı bitti: ' + ms.team + ' - ' + ms.oppGoals, 'info');
  }

  const edge = (c.prestige - opp.prestige) / 100;
  const focusAtk = ms.focus === 'hucum' ? 0.07 : ms.focus === 'savunma' ? -0.06 : 0;
  const pMe = clamp(0.5 + edge * 0.5 + focusAtk + ((ms.mom || 50) - 50) / 400 + girlChance() * 0.5, 0.28, 0.72);

  // momentum her dakika 50'ye doğru yumuşakça geri döner (uçuk skorları engeller)
  ms.mom = clamp((ms.mom || 50) + (50 - (ms.mom || 50)) * 0.03, 0, 100);

  const roll = Math.random();
  if (roll < 0.24) {
    if (Math.random() < pMe) meAttack(); else oppAttack();
  } else if (roll < 0.34) {
    pushFeed(pick([
      'Orta sahada mücadele sürüyor, tempo düşük.',
      'Takım topu çeviriyor, sabırlı oynuyor.',
      'Hakem faul çaldı, oyun kısa süre durdu.',
      'Kanat değişikliği denendi, savunma yerleşti.',
      'Taraftar takımı öne çağırıyor.',
    ]), 'info');
  }

  if (ms.idx < ms.moments.length && ms.minute >= ms.momentMin[ms.idx] && !ms.done) {
    if (auto) autoMoment(); else openMoment();
  }
  if (ms.minute >= 90 && !ms.done) finishMatch();
}

function meAttack() {
  const ms = matchState;
  const c = club(S.clubId);
  const opp = club(ms.oppId);
  ms.attacksMe++;
  ms.poss = clamp((ms.poss || 50) + rnd(1.2, 2.8), 22, 78);
  ballAt(rnd(56, 82), rnd(24, 76));
  if (Math.random() > 0.72) {
    ms.mom = clamp((ms.mom || 50) + 2, 0, 100);
    pushFeed(pick([
      'Topu aldın, savunma uzaklaştırdı.',
      'Kanattan bindirdin, orta kesildi.',
      'Kontra denemesi, ofsayt bayrağı kalktı.',
      'Şık bir çalımla geçtin, faul aldın.',
    ]), 'me');
    return;
  }
  ms.shotsMe++;
  const edge = (c.prestige - opp.prestige) / 100;
  let goalCh = clamp(0.15 + edge * 0.35 + ((ms.mom || 50) - 50) / 1200 + (S.stats.sut - 60) / 1200, 0.06, 0.30);
  if (hasBug('shot')) goalCh -= 0.04;
  const r = Math.random();
  if (r < goalCh) { teamGoal(); return; }
  if (r < goalCh + 0.32) {
    ms.onMe++;
    ms.mom = clamp((ms.mom || 50) + 3, 0, 100);
    ballAt(rnd(86, 94), rnd(35, 65));
    pushFeed('Kaleci kurtardı! ' + pick(TEAM_NAMES) + 'ın şutu direkten döndü.', 'me');
    return;
  }
  if (r < 0.86) {
    ms.mom = clamp((ms.mom || 50) + 2, 0, 100);
    pushFeed('Şut auta gitti, tribünler homurdanıyor.', 'me');
    return;
  }
  pushFeed('Korner kazandın, ceza sahası karıştı.', 'me');
}

function teamGoal() {
  const ms = matchState;
  ms.team++;
  ms.onMe++;
  ms.mom = clamp((ms.mom || 50) + 8, 0, 100);
  const pMe = POS[S.pos].w.sut || 0.1;
  const meScored = Math.random() < clamp(pMe * 1.1, 0.1, 0.4);
  let txt;
  if (meScored) {
    ms.gol++;
    ms.rating = clamp(ms.rating + 0.5, 4, 10);
    txt = '⚽ GOL! ' + S.name + ' ağları havalandırdı! (' + ms.team + '-' + ms.oppGoals + ')';
  } else {
    const scorer = pick(TEAM_NAMES);
    const myAssist = Math.random() < 0.16;
    if (myAssist) { ms.asist++; ms.rating = clamp(ms.rating + 0.35, 4, 10); }
    txt = '⚽ GOL! ' + scorer + ' tamamladı' + (myAssist ? ', asist senin!' : '.') + ' (' + ms.team + '-' + ms.oppGoals + ')';
  }
  ballAt(97, rnd(40, 60));
  pushFeed(txt, 'goal');
  flash('GOL!', 'goal');
}

function oppAttack() {
  const ms = matchState;
  const c = club(S.clubId);
  const opp = club(ms.oppId);
  ms.attacksOpp++;
  ms.poss = clamp((ms.poss || 50) - rnd(1.2, 2.8), 22, 78);
  ballAt(rnd(18, 44), rnd(24, 76));
  if (Math.random() > 0.72) {
    ms.mom = clamp((ms.mom || 50) - 2, 0, 100);
    pushFeed(pick([
      opp.name + ' topu çeviriyor, savunma ayakta.',
      'Rakip kanattan geldi, ' + pick(TEAM_NAMES) + ' kesti.',
      'Rakip pas denedi, araya girdin.',
      'Rakip korner kazandı, kafa vuruşu auta gitti.',
    ]), 'opp');
    return;
  }
  ms.shotsOpp++;
  const edge = (c.prestige - opp.prestige) / 100;
  const focusDef = ms.focus === 'savunma' ? 0.04 : ms.focus === 'hucum' ? -0.04 : 0;
  const goalCh = clamp(0.15 - edge * 0.35 + (50 - (ms.mom || 50)) / 1200, 0.06, 0.28) - focusDef;
  const r = Math.random();
  if (r < goalCh) { oppGoal(); return; }
  if (r < goalCh + 0.34) {
    ms.onOpp++;
    ms.mom = clamp((ms.mom || 50) - 2, 0, 100);
    ballAt(rnd(8, 14), rnd(35, 65));
    pushFeed(pick([
      'Rakip şutu! Kaleci uçtu ve çıkardı.',
      'Direk! Rakip çok yaklaştı ama olmadı.',
      'Rakip vuruşu kaleciye geldi, tehlike geçti.',
    ]), 'opp');
    return;
  }
  if (r < 0.86) {
    ms.mom = clamp((ms.mom || 50) - 2, 0, 100);
    pushFeed('Rakip şutu auta gitti, taraftar rahatladı.', 'opp');
    return;
  }
  pushFeed('Rakip korner kazandı, savunma uzaklaştırdı.', 'opp');
}

function oppGoal() {
  const ms = matchState;
  ms.oppGoals++;
  ms.onOpp++;
  ms.mom = clamp((ms.mom || 50) - 8, 0, 100);
  ms.rating = clamp(ms.rating - 0.1, 4, 10);
  ballAt(3, rnd(40, 60));
  pushFeed('⚽ GOL YEDİK! ' + pick(OPP_NAMES) + ' boşluğu değerlendirdi (' + ms.team + '-' + ms.oppGoals + ')', 'oppgoal');
  flash('RAKİP GOLÜ', 'bad');
}

function flash(text, kind) {
  const ms = matchState;
  if (!ms) return;
  const el = document.getElementById('m-flash');
  if (!el) return;
  el.textContent = text;
  el.className = 'goal-flash ' + (kind === 'bad' ? 'bad' : 'good');
  el.classList.remove('on');
  void el.offsetWidth;
  el.classList.add('on');
}

function openMoment() {
  const ms = matchState;
  if (!ms || ms.idx >= ms.moments.length) return;
  ms.waiting = true;
  stopLiveClock();
  updateLiveUI();
}

function autoMoment() {
  const ms = matchState;
  if (!ms || ms.idx >= ms.moments.length) return;
  const mom = ms.moments[ms.idx];
  let best = 0, bestVal = -99;
  mom.opts.forEach((o, i) => {
    const v = momentChance(o) * (o.gain === 'gol' ? 1.25 : o.gain === 'asist' ? 1.15 : 0.8);
    if (v > bestVal) { bestVal = v; best = i; }
  });
  chooseOption(best, true);
}

function chooseOption(i, quiet) {
  const ms = matchState;
  if (!ms || ms.done) return;
  if (ms.idx >= ms.moments.length) return;
  const mom = ms.moments[ms.idx];
  const o = mom.opts[i];
  if (!o) return;

  const ok = Math.random() < momentChance(o);
  const line = ok ? o.ok : o.fail;
  let gainTxt = '';
  if (ok) {
    if (o.gain === 'gol') { ms.gol++; ms.team++; ms.shotsMe++; ms.onMe++; gainTxt = '⚽ GOL'; ballAt(97, 50); flash('GOL!', 'goal'); }
    else if (o.gain === 'asist') { ms.asist++; ms.team++; gainTxt = '🅰️ ASİST · TAKIM GOLÜ'; ballAt(97, 50); flash('GOL!', 'goal'); }
    else { gainTxt = '👍 OLUMLU'; }
    ms.rating += rnd(0.7, 1.3);
    ms.mom = clamp((ms.mom || 50) + (o.gain === 'key' ? 4 : 8), 0, 100);
  } else {
    ms.rating -= rnd(0.15, 0.55);
    ms.mom = clamp((ms.mom || 50) - 5, 0, 100);
    // Savunma anını kaybettiysen rakip bunu değerlendirebilir.
    if (o.gain === 'key' && /Rakip hücuma/.test(mom.q) && Math.random() < 0.45) oppGoal();
  }
  ms.lines.push((ok ? '✅ ' : '❌ ') + line + (gainTxt ? ' (' + gainTxt + ')' : ''));
  ms.lines = ms.lines.slice(-24);
  ms.last = { ok: ok, text: line, gainTxt: gainTxt };
  pushFeed((ok ? '✅ ' : '❌ ') + line + (gainTxt ? ' — ' + gainTxt : ''),
    (o.gain === 'gol' || o.gain === 'asist') && ok ? 'goal' : ok ? 'me' : 'opp');
  ms.idx++;
  ms.waiting = false;
  if (quiet) return;
  updateLiveUI();
  if (!ms.done) startLiveClock();
}

function finishMatch() {
  const ms = matchState;
  if (!ms || ms.done) return;
  stopLiveClock();
  const c = club(S.clubId);
  const opp = club(ms.oppId);

  const team = ms.team;
  const against = ms.oppGoals;

  ms.rating = clamp(ms.rating + (team > against ? 0.35 : team === against ? 0 : -0.25), 4.0, 10.0);
  const win = team > against, draw = team === against;
  ms.done = true;
  ms.waiting = false;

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
  S.drinkUsed = false;

  if (S.season.week > TOTAL_WEEKS) {
    finishSeason();
  }
  save();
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
      + ms.lines.map((l) => '<div class="logline">' + esc(l) + '</div>').join('')
      + '<div class="kv" style="margin-top:10px"><span class="muted small">Gol / Asist</span><b>' + ms.gol + ' / ' + ms.asist + '</b></div>'
      + '<div class="kv"><span class="muted small">Kazanç</span><b>€' + fmt(r.money) + '</b></div>'
      + '<div class="kv"><span class="muted small">Form</span><b>' + Math.round(S.form) + '</b></div>'
    + '</div>'
    + '<div class="card"><div class="card-title"><span>Maç istatistikleri</span><span class="tiny muted">reytingin ' + ms.rating.toFixed(1) + '</span></div>'
      + '<div class="live-stats">'
        + '<div class="ls"><b>' + Math.round(ms.poss || 50) + '%</b><span>Topla oynama</span></div>'
        + '<div class="ls"><b>' + ms.shotsMe + ' (' + ms.onMe + ')</b><span>Şut (isabet)</span></div>'
        + '<div class="ls"><b>' + ms.shotsOpp + ' (' + ms.onOpp + ')</b><span>Rakip şut</span></div>'
      + '</div>'
      + (function () {
        const gs = ms.events.filter((x) => x.kind === 'goal' || x.kind === 'oppgoal').slice().reverse();
        if (!gs.length) return '<div class="tiny muted" style="margin-top:2px">Bu maç gol yok.</div>';
        return '<div class="goals">' + gs.map((x) =>
          '<div class="fev ' + x.kind + '"><span class="fmin">' + x.min + "'</span><span>" + esc(x.text) + '</span></div>').join('') + '</div>';
      })()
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
  + '<div class="live-top">'
    + '<div class="live-teams">'
      + '<span class="lt-name">' + c.name + '</span>'
      + '<span class="live-score" id="m-score">' + ms.team + ' - ' + ms.oppGoals + '</span>'
      + '<span class="lt-name right">' + opp.name + '</span>'
    + '</div>'
    + '<div class="live-clock" id="m-clock">' + ms.minute + "'</div>"
    + '<div class="live-minbar"><i id="m-progress" style="width:' + clamp(ms.minute / 90 * 100, 0, 100) + '%"></i></div>'
    + '<div class="live-ticker" id="m-ticker">Maç başlamak üzere…</div>'
  + '</div>'
  + '<div class="pitch">'
    + '<div class="pitch-mid"></div>'
    + '<div class="pitch-circle"></div>'
    + '<div class="pitch-box left"></div>'
    + '<div class="pitch-box right"></div>'
    + '<span class="pdot mine" style="left:26%;top:38%"></span>'
    + '<span class="pdot mine" style="left:40%;top:64%"></span>'
    + '<span class="pdot mine" style="left:52%;top:30%"></span>'
    + '<span class="pdot mine" style="left:60%;top:70%"></span>'
    + '<span class="pdot opp" style="left:74%;top:36%"></span>'
    + '<span class="pdot opp" style="left:66%;top:62%"></span>'
    + '<span class="pdot opp" style="left:86%;top:52%"></span>'
    + '<span class="ball" id="m-ball" style="left:' + ms.ball.x + '%;top:' + ms.ball.y + '%"></span>'
    + '<div class="goal-flash" id="m-flash"></div>'
  + '</div>'
  + '<div class="live-stats">'
    + '<div class="ls"><b id="m-poss">' + Math.round(ms.poss) + '%</b><span>Topla oynama</span></div>'
    + '<div class="ls"><b id="m-shots">' + ms.shotsMe + '-' + ms.shotsOpp + '</b><span>Şut</span></div>'
    + '<div class="ls"><b id="m-mom">' + Math.round(ms.mom) + '</b><span>Momentum</span></div>'
  + '</div>'
  + '<div class="speedrow">'
    + [1, 2, 4].map((v) => '<button class="chip sbtn ' + (ms.speed === v ? 'on' : '') + '" data-act="speed" data-arg="' + v + '">' + v + '×</button>').join('')
    + '<button class="chip sbtn skip" data-act="skipMatch">⏩ Bitir</button>'
  + '</div>'
  + '<div id="m-moment">' + momentInner() + '</div>'
  + '<div class="card"><div class="card-title"><span>Canlı anlatım</span><span class="tiny muted" id="m-momentcount">Kritik an ' + Math.min(ms.idx + 1, 3) + '/3</span></div>'
    + '<div class="feed" id="m-feed"></div></div>'
  + '<div class="tiny muted center" style="line-height:1.6;margin-bottom:8px">Hızı istediğin an değiştir. Kritik anlarda maç durur, kararı sen verirsin. Taktiğin: ' + ms.focus + '.</div>';
}

function momentInner() {
  const ms = matchState;
  if (!ms || !ms.waiting || ms.idx >= ms.moments.length) return '';
  const mom = ms.moments[ms.idx];
  return '<div class="moment live">'
    + '<div class="mtag">KRİTİK AN ' + (ms.idx + 1) + '/3</div>'
    + '<p>' + mom.q + '</p>'
    + mom.opts.map((o, i) =>
        '<button class="opt" data-act="moment" data-arg="' + i + '">' + o.label
        + '<span class="meta">' + STAT_LABEL[o.stat] + ' ' + Math.round(S.stats[o.stat]) + ' · zorluk ' + o.diff + ' · başarı %' + Math.round(momentChance(o) * 100) + '</span></button>').join('')
  + '</div>';
}

function updateLiveUI() {
  const ms = matchState;
  if (!ms) return;
  const set = (id, txt) => { const el = document.getElementById(id); if (el) el.textContent = txt; };
  set('m-clock', ms.minute + "'");
  set('m-score', ms.team + ' - ' + ms.oppGoals);
  const pr = document.getElementById('m-progress');
  if (pr) pr.style.width = clamp(ms.minute / 90 * 100, 0, 100) + '%';
  set('m-poss', Math.round(ms.poss) + '%');
  const tick = document.getElementById('m-ticker');
  if (tick) {
    const ev = ms.events[0];
    tick.textContent = ev ? ev.min + "' · " + ev.text : 'Maç başlamak üzere…';
    tick.className = 'live-ticker ' + (ev ? ev.kind : '');
  }
  set('m-shots', ms.shotsMe + '-' + ms.shotsOpp);
  set('m-mom', Math.round(ms.mom));
  const ball = document.getElementById('m-ball');
  if (ball) {
    ball.style.transitionDuration = (ms.speed >= 4 ? 0.14 : 0.28) + 's';
    ball.style.left = ms.ball.x + '%';
    ball.style.top = ms.ball.y + '%';
  }
  const feed = document.getElementById('m-feed');
  if (feed) {
    feed.innerHTML = ms.events.slice(0, 10).map((e) =>
      '<div class="fev ' + e.kind + '"><span class="fmin">' + e.min + "'</span><span>" + esc(e.text) + '</span></div>').join('')
      || '<div class="fev"><span class="fmin">0\'</span><span>Maç başlamak üzere…</span></div>';
  }
  const mo = document.getElementById('m-moment');
  if (mo) mo.innerHTML = momentInner();
  set('m-momentcount', ms.idx >= ms.moments.length ? 'Kritik anlar bitti' : 'Kritik an ' + (ms.idx + 1) + '/3');
  const chips = document.querySelectorAll('[data-act="speed"]');
  chips.forEach((b) => b.classList.toggle('on', parseInt(b.getAttribute('data-arg'), 10) === ms.speed));
}

