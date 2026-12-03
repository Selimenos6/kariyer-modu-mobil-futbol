# Kariyer Modu — Mobil Futbol

Tarayıcıda çalışan, telefona uygun bir futbol kariyer oyunu. Kurulum yok: `index.html` dosyasını açman yeterli.

## Oyna

Canlı sürüm: https://kariyer-modu-mobil-futbol-n9d65w.freebuff.site

Yerelde denemek için `index.html` dosyasına çift tıkla.

## Özellikler

- 12 haftalık sezonlar, maç başına 3 kritik an (şut / pas / çalım), taktik seçimi (savunma / dengeli / hücum).
- Reyting, form, moral, enerji, piyasa değeri, haftalık maaş, kulüp sadakati.
- Beta hata sistemi: 7 hata oynanışı gerçekten etkiler, her maç bir hatayı kapatır, sürüm numarası yükselir; ilerleyen sezonlarda regresyon olarak geri gelebilirler.
- Transfer hedefleri: her kulübün OVR, sezon golü ve moral şartı var; şartları tamamlamazsan kulüp teklif vermez.
- Sezon sonu: lig tablosu, ödüller, OVR gelişimi, transfer teklifleri.
- İlişki sekmesi: mesaj, sinema, çiçek, hafta sonu kaçamağı; yüksek ilişki puanı maçlarda küçük başarı bonusu verir (yetişkin içerik yoktur).

## Dosyalar

- `index.html` — oyun iskeleti
- `styles.css` — mobil öncelikli arayüz
- `game.js` — oyun mantığı (maç, kariyer, transfer, hata sistemi), kayıt localStorage'da

## Not

Oyun tek sayfa HTML/JS. Derleme adımı, bağımlılık veya sunucu tarafı yok.
