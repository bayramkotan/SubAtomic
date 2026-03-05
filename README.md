# ⚛ SubAtomic

> **İnteraktif Parçacık Fiziği Eğitim Platformu**  
> Standart Model · Feynman Diyagramları · Bozunma Zincirleri · LHC Simülatörü

<div align="center">

![SubAtomic Banner](https://img.shields.io/badge/SubAtomic-v1.0-60a5fa?style=for-the-badge&logo=atom&logoColor=white)
&nbsp;
![Vanilla JS](https://img.shields.io/badge/Vanilla_JS-ES6+-f7df1e?style=for-the-badge&logo=javascript&logoColor=black)
&nbsp;
![HTML5 Canvas](https://img.shields.io/badge/HTML5_Canvas-E34F26?style=for-the-badge&logo=html5&logoColor=white)
&nbsp;
![License](https://img.shields.io/badge/License-MIT-22c55e?style=for-the-badge)

[![Deploy](https://github.com/bayramkotan/subatomic/actions/workflows/deploy.yml/badge.svg)](https://github.com/bayramkotan/subatomic/actions/workflows/deploy.yml)

**[🌐 Canlı Demo](https://bayramkotan.github.io/subatomic)**

</div>

---

## 📖 Hakkında

**SubAtomic**, parçacık fiziğini görsel ve etkileşimli biçimde öğrenmek için tasarlanmış, sıfır bağımlılıklı (pure HTML/CSS/JS) bir eğitim platformudur. LHC'nin keşfettiği Higgs bozonundan beta bozunmasına, QED'nin temel vertex'inden Feynman diyagramlarına kadar modern parçacık fiziğini dört modülde kapsar.

Dış kütüphane, framework veya build adımı gerektirmez. Tek HTML dosyası olarak ya da modüler kaynak yapısıyla çalışır.

---

## ✨ Özellikler

### 1 — Standart Model Tablosu
- Tüm **17 temel parçacık**: 6 kuark, 6 lepton, 4 gauge bozon, Higgs bozonu
- **Nesil bazlı gruplandırma** (1. / 2. / 3. nesil fermionlar + bozonlar)
- **Tip filtresi**: Kuark · Lepton · Gauge · Skaler
- **Canlı arama** (ad veya sembol)
- Her parçacık için detay paneli:
  - Kütle, elektrik yük, spin, antiparçacık
  - Hangi temel kuvvetlere katıldığı
  - Kısa Türkçe açıklama
  - **Tarihsel keşif notu** (Nobel ödülleri, deney detayları)

### 2 — Feynman Diyagramları
- **6 etkileşim** tam Canvas çizimli:
  - `e⁺e⁻ → μ⁺μ⁻` (QED, sanal foton)
  - Kuark–Gluon vertex (QCD)
  - Beta bozunması β⁻ (W bozon aracılı)
  - Higgs üretimi ggH (top kuark döngüsü)
  - Compton saçılması
  - Çift üretimi `γγ → e⁺e⁻`
- **Çizgi kodlaması**: düz=fermion, dalgalı=foton/W/Z, halkalı=gluon, kesik=Higgs
- **Vertex noktaları** altın rengi ile vurgulanmış
- Bağlaşım sabiti ve matematiksel denklem paneli

### 3 — Bozunma Zincirleri
- **6 parçacık** için tam bozunma ağacı:
  - Müon · Nötron · Tau Leptonu · Higgs Bozonu · Pyon π⁺ · W⁺ Bozonu
- **Dallanma oranları** (branching ratios) ile birlikte — örn. H⁰ → bb̄ (%58.2)
- **Çok adımlı zincirler** — π⁺ → μ⁺ → e⁺ gibi cascade bozunmalar
- Koruma yasaları listesi (enerji-momentum, yük, baryon sayısı...)

### 4 — LHC Simülatörü
- **Gerçekçi demet seçimi**: Proton / Pb Nükleus / Elektron (Demet 1) ve Proton / Pb Nükleus / Antiproton (Demet 2)
- **1–14 TeV** enerji aralığı (gerçek LHC tasarım sınırı)
- Parçacıklar 27 km LHC halkasında zıt yönlerde döner
- **Dinamik çarpışma tespiti**: jet saçılması animasyonu, çarpışma sayacı
- **Enerjiye bağlı gerçekçi süreçler**:
  - ≥1.8 TeV → W/Z bozon üretimi
  - ≥2.0 TeV → Top kuark çifti (tt̄)
  - ≥5.0 TeV (pp) → Higgs üretimi (ggH)
  - ≥10 TeV → Yüksek-pT jet üretimi
  - Pb demeti → Quark–Gluon Plazması (QGP)
- ATLAS, CMS, ALICE, LHCb dedektör noktaları
- Canlı **dedektör günlüğü**

---

## 🚀 Hızlı Başlangıç

### Tek dosya (en basit)
```bash
# Çift tıkla veya:
open SubAtomic.html
```

### Modüler kaynak yapısı
```bash
git clone https://github.com/bayramkotan/subatomic.git
cd subatomic
npx serve . --listen 3000
# http://localhost:3000 adresini aç
```

### npm ile geliştirme
```bash
npm install
npm run dev       # yerel sunucu
npm run lint      # ESLint
npm run validate  # HTML doğrulama
```

---

## 📁 Proje Yapısı

```
subatomic/
├── index.html                  # Ana giriş noktası
├── SubAtomic.html              # Tek-dosya dağıtım versiyonu
│
├── src/
│   ├── css/
│   │   ├── base.css            # CSS değişkenleri, reset, tipografi
│   │   ├── layout.css          # Header, sayfa grid, sidebar boyutları
│   │   ├── components.css      # Kartlar, butonlar, etiketler, girişler
│   │   └── pages.css           # Sayfa özel stilleri, responsive
│   │
│   ├── js/
│   │   ├── main.js             # Bootstrap — DOMContentLoaded
│   │   ├── nav.js              # Sekme navigasyonu, resize handler
│   │   ├── standardmodel.js    # SM tablosu, filtre, arama, detay
│   │   ├── feynman.js          # Feynman canvas renderer
│   │   ├── decay.js            # Bozunma ağacı canvas renderer
│   │   └── lhc.js              # LHC simülasyon döngüsü
│   │
│   └── data/
│       ├── particles.js        # 17 temel parçacık verisi
│       ├── feynman.js          # Feynman diyagram tanımları
│       └── decays.js           # Bozunma zinciri ağaçları
│
├── .github/
│   └── workflows/
│       └── deploy.yml          # GitHub Pages otomatik dağıtım
│
├── package.json
├── .gitignore
└── README.md
```

---

## 🔬 Fizik İçeriği

| Konu | Kaynak |
|------|--------|
| Parçacık kütleleri & özellikleri | PDG 2024 (Particle Data Group) |
| Feynman diyagram kuralları | Griffiths, *Introduction to Elementary Particles* |
| Bozunma oranları | PDG Review of Particle Physics 2024 |
| LHC parametreleri | CERN Yellow Reports; CMS & ATLAS teknik dökümanları |
| Standart Model gruplaması | Weinberg-Salam-Glashow elektrozayıf birleşimi |

---

## 🛠 Teknik Detaylar

| Özellik | Detay |
|---------|-------|
| Dil | Vanilla ES6+ JavaScript |
| Render | HTML5 Canvas 2D API |
| Stil | Saf CSS (CSS Custom Properties) |
| Font | Space Mono · Syne · Inconsolata (Google Fonts) |
| Build | Yok — sıfır build adımı |
| Bağımlılık | Sıfır (runtime) |
| Tarayıcı | Chrome 90+ · Firefox 88+ · Safari 14+ · Edge 90+ |
| Ekran | 1280px+ önerilir |

---

## 🤝 Katkı

Katkılar memnuniyetle karşılanır:

1. **Fork** edin
2. Feature branch açın: `git checkout -b feature/yeni-diyagram`
3. Değişikliklerinizi commit edin: `git commit -m 'feat: muon neutrino feynman diyagramı eklendi'`
4. Branch'i push edin: `git push origin feature/yeni-diyagram`
5. **Pull Request** açın

### Katkı alanları
- Yeni Feynman diyagramları (örn. Z bozon bozunması, Drell-Yan)
- Daha fazla bozunma zinciri (örn. kaon, B mezon)
- İngilizce çeviri
- Mobil responsive iyileştirmeleri
- Animasyon iyileştirmeleri

---

## 📄 Lisans

MIT © 2025 Bayram — Detaylar için [`LICENSE`](LICENSE) dosyasına bakın.

---

## 🔗 İlgili Kaynaklar

- [CERN Parçacık Fiziği Tanıtımı](https://home.cern/science/physics)
- [Particle Data Group](https://pdg.lbl.gov/)
- [Feynman Diyagramları — Wikipedia TR](https://tr.wikipedia.org/wiki/Feynman_diyagram%C4%B1)
- [LHC Hızlandırıcı Kompleksi](https://home.cern/science/accelerators/large-hadron-collider)

---

<div align="center">

**SubAtomic** · Made with ⚡ by Bayram

*"The universe is not only queerer than we suppose, but queerer than we can suppose."*  
— J.B.S. Haldane

</div>
