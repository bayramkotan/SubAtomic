<div align="center">

# Sub**Atomic**

**Parçacık fiziğini görerek öğrenin.** · *Learn particle physics by seeing it.*

Standart Model · Kuark atölyesi · Feynman diyagramları · Reaksiyon ve bozunma laboratuvarı · Dedektör olayları

[Web](https://bayramkotan.github.io/SubAtomic/) · [Python](python/) · [Node.js](node/) · [Rust](rust/)

</div>

---

## Ne yapar? / What is it?

SubAtomic, parçacık fiziğini ezberletmeden, tıklayarak ve oynatarak öğreten bir simülatördür. Her terim tıklanabilir, her kavramın yanında **sade anlatım** vardır. Tamamen çevrimdışı çalışır.

SubAtomic teaches particle physics by letting you poke at it. Every term is clickable and has a plain-language explanation. It runs fully offline.

| Sayfa / Page | İçerik / What you can do |
|---|---|
| **Standart Model** | 17 temel parçacık: tablo, logaritmik kütle merdiveni, keşif zaman çizelgesi; kuvvete göre vurgulama |
| **Kuark Atölyesi** | Kuarkları birleştirin; renk hapsi, yük, baryon sayısı, tuhaflık; proton, nötron, pyon, Ω⁻, J/ψ, pentakuark Pc |
| **Feynman** | 7 diyagram (e⁺e⁻→μ⁺μ⁻, Møller, Compton, β⁻, Drell–Yan, gg→H, üç jet); oynat, duraklat, adım adım ilerlet |
| **Reaksiyon Lab** | Yazdığınız reaksiyonu yük, baryon, lepton sayısı ve enerji eşiğine karşı sınar; 14 parçacığın bozunma zincirleri |
| **Dedektör** | LHC benzeri enine kesit olay görüntüsü; H→γγ, H→4μ, Z→μμ, W→eν, çift jet; değişmez kütle histogramı |

Dört tema (**Bubble**, **Kâğıt**, **Klasik**, **Yüksek karşıtlık**), üç yazı tipi seti ve Türkçe/İngilizce arayüz vardır.

## Sürümler / Editions

Tüm sürümler aynı veri dosyalarını (`data/*.json`) paylaşır; `tools/sync.py` bunları her yere dağıtır, `tools/verify.py` hepsinin aynı sonucu verdiğini doğrular.

| | Kurulum | Çalıştırma |
|---|---|---|
| **Web** | — | [bayramkotan.github.io/SubAtomic](https://bayramkotan.github.io/SubAtomic/) ya da `web/index.html` dosyasını açın |
| **Python** (masaüstü + kütüphane) | `pip install "subatomic[gui]"` | `subatomic` (pencere) · `subatomic check "n -> p + e- + anti_nu_e"` |
| **Node.js** | `npm install -g subatomic-js` | `subatomic serve` · `subatomic check "…"` |
| **Rust** | `cargo install subatomic-rs` | `subatomic check "…"` |

```console
$ subatomic check "p -> e+ + pi0" --lang en
  Electric charge             +1 → +1    ✓
  Baryon number               +1 → 0     ✗
  Electron lepton number       0 → −1    ✗
  ...
FORBIDDEN: Baryon number is not conserved · Electron lepton number is not conserved
```

Masaüstü uygulaması yerel menü çubuğu, ayarlar penceresi, Hakkında ve güncelleme denetimi içerir. QtWebEngine bulunamazsa web arayüzünü varsayılan tarayıcıda açar.

## Geliştirme / Development

```bash
python3 tools/sync.py      # data/ ve web/ -> tüm sürümler
python3 tools/verify.py    # veri bütünlüğü + Python/Node/Rust eşdeğerliği
python3 tools/bump_version.py 2.1.0
```

```
data/      ortak JSON verisi (tek doğruluk kaynağı)
web/       arayüz (HTML + CSS + JS, bağımlılık yok, yazı tipleri dahil)
python/    PySide6 masaüstü uygulaması + kütüphane + CLI
node/      subatomic-js: CLI, API, web sunucusu
rust/      subatomic-rs: bağımlılıksız CLI ve kütüphane
tools/     sync / verify / bump_version
```

## Fizik hakkında bir not

Kütle, ömür ve dallanma oranları Parçacık Veri Grubu (PDG) değerlerinden yuvarlanmıştır; öğretim amaçlıdır. Dedektör olayları gerçek veri değil, kinematiği doğru (iki cisim bozunması, manyetik alanda eğrilme) oyuncak simülasyonlardır.

## Lisans / Credits

MIT. Yazı tipleri: Fraunces, IBM Plex, Syne, Inconsolata, Space Mono (SIL Open Font License 1.1).
