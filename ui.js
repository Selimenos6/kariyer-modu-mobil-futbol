/* ============================================================
   EKRANLAR 1 — kariyer, maç, transfer görünümleri
   ============================================================ */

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
    '<div class="logline ' + (l.k || '') + '">' + esc(l.t) + '</div>'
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

  + '<div class="card"><div class="card-title"><span>Grafik ve performans</span><span class="tiny muted">cihazına göre</span></div>'
    + '<div class="chips">'
      + [['yuksek', 'Yüksek'], ['dengeli', 'Dengeli'], ['performans', 'Performans']].map((q) =>
          '<button class="chip ' + ((S.settings || {}).quality === q[0] ? 'on' : '') + '" data-act="quality" data-arg="' + q[0] + '">' + q[1] + '</button>').join('')
    + '</div>'
    + '<div class="chips" style="margin-top:8px">'
      + '<button class="chip ' + ((S.settings || {}).fx !== false ? 'on' : '') + '" data-act="toggleFx">✨ Hareket efektleri</button>'
      + '<button class="chip ' + ((S.settings || {}).fps ? 'on' : '') + '" data-act="toggleFps">📈 FPS göstergesi</button>'
    + '</div>'
    + '<div class="tiny muted" style="margin-top:8px;line-height:1.6">Düşük güçlü cihazlarda "Performans" seç: animasyonlar ve parlama efektleri kapanır. "Dengeli" varsayılandır.</div>'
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
  + '<div class="card"><div class="card-title"><span>Enerji içeceği</span><span class="tiny muted">maç başına 1</span></div>'
    + '<div class="row"><span class="small muted">Enerji +18 · €3.500</span>'
      + '<button class="chip" data-act="drink"' + ((S.drinkUsed || S.stamina >= 100 || S.money < 3500) ? ' disabled style="opacity:.45"' : '') + '>'
      + (S.drinkUsed ? 'İçildi' : S.stamina >= 100 ? 'Enerji dolu' : 'İç') + '</button>'
    + '</div>'
    + '<div class="tiny muted" style="margin-top:7px">Enerjisi düşük oyuncu kritik anlarda daha çok kaçırır. Maçtan önce toparlan.</div>'
  + '</div>'
  + '<button class="btn" data-act="startMatch">MAÇA ÇIK ⚽</button>'
  + '<div class="tiny muted center" style="margin-top:10px;line-height:1.5">Maç dakika dakika canlı oynanır: skor, rakip atakları ve momentum akar. 3 kritik anda oyun durur, kararı sen verirsin. Hızı 1× / 2× / 4× ile değiştirebilirsin.</div>';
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

