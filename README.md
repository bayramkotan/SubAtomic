<div align="center">

<img src="web/icon.svg" width="96" alt="SubAtomic logo">

# Sub**Atomic**

### Learn particle physics by *seeing* it, not by memorising it.

Standard Model · Quark workshop · Feynman diagrams · Reaction lab · Detector

<br>

[![CI](https://github.com/bayramkotan/SubAtomic/actions/workflows/ci.yml/badge.svg)](https://github.com/bayramkotan/SubAtomic/actions/workflows/ci.yml)
[![Pages](https://github.com/bayramkotan/SubAtomic/actions/workflows/pages.yml/badge.svg)](https://github.com/bayramkotan/SubAtomic/actions/workflows/pages.yml)
[![Version](https://img.shields.io/github/v/tag/bayramkotan/SubAtomic?label=version&color=ff8a3d)](https://github.com/bayramkotan/SubAtomic/tags)
[![License](https://img.shields.io/badge/license-MIT-4fc3a1.svg)](LICENSE)
![Offline](https://img.shields.io/badge/works-offline-1b2447)
![Languages](https://img.shields.io/badge/UI-English%20%C2%B7%20T%C3%BCrk%C3%A7e-1b2447)

**[🌐 Live demo](https://bayramkotan.com/SubAtomic/?lang=en)** &nbsp;·&nbsp;
**[🐍 Python](python/)** &nbsp;·&nbsp;
**[🟩 Node.js](node/)** &nbsp;·&nbsp;
**[🦀 Rust](rust/)** &nbsp;·&nbsp;
**[📦 Releases](https://github.com/bayramkotan/SubAtomic/releases)**

🇬🇧 English &nbsp;|&nbsp; [🇹🇷 Türkçe](#-türkçe)

<br>

**Try a theme:**
[🌙 Bubble](https://bayramkotan.com/SubAtomic/?theme=bubble&lang=en) ·
[📜 Paper](https://bayramkotan.com/SubAtomic/?theme=paper&lang=en) ·
[🖥️ Classic](https://bayramkotan.com/SubAtomic/?theme=classic&lang=en) ·
[◐ High contrast](https://bayramkotan.com/SubAtomic/?theme=contrast&lang=en)

<sub>This page follows your GitHub theme: dark mode shows the Bubble theme, light mode shows Paper.</sub>

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/en/01-standart-model.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/en/00-hero-light.png">
  <img src="docs/screenshots/en/01-standart-model.png" alt="SubAtomic: the Standard Model page" width="940">
</picture>

</div>

<br>

## Contents

[Why SubAtomic](#-why-subatomic) ·
[Pages](#%EF%B8%8F-pages) ·
[Themes](#-themes-and-look) ·
[Install](#-install) ·
[Command line](#%EF%B8%8F-command-line) ·
[Physics model](#-physics-model) ·
[How it is built](#%EF%B8%8F-how-it-is-built) ·
[Roadmap](#-roadmap) ·
[Türkçe](#-türkçe)

---

## 💡 Why SubAtomic

Particle physics is usually taught through tables and formulas. SubAtomic turns that around: **touch first, understand after.**

| | |
|---|---|
| 🎓 **Everything is clickable** | Tap any underlined term: a 41-entry glossary opens with a definition and an example. |
| 🧒 **Plain explanations** | One switch rewrites the explanations in everyday language, no jargon. |
| 🧪 **A lab, not a calculator** | Type a reaction and it is tested against the conservation laws. If it is forbidden, you see *why*. |
| 🎬 **Playable** | Feynman diagrams and detector events: play, pause, step, scrub, change speed. |
| 🎨 **Four themes, three font sets** | Bubble, Paper, Classic and High contrast; editorial, technical or system fonts. |
| 📴 **Offline** | Fonts included. No network needed after install. |
| 🔁 **Four editions, one dataset** | Web, Python, Node.js and Rust read the same JSON and are tested to give identical verdicts. |
| 📱 **Phone friendly** | The layout adapts down to 390 px wide. |

---

## 🖼️ Pages

### ⚛️ Standard Model

All 17 elementary particles as a table, a logarithmic **mass ladder** and a discovery timeline. Pick a force and the particles that feel it light up. Each card links to the particle's decays.

<div align="center">
<img src="docs/screenshots/en/02-kutle-merdiveni.png" alt="Mass ladder" width="860">
</div>

<br>

### 🧩 Quark Workshop

Combine quarks and antiquarks to build a hadron. **Colour confinement** only allows colour-neutral combinations, and charge, baryon number and strangeness are computed live. Presets: proton, neutron, pion, kaon, Λ, Ω⁻, J/ψ and the pentaquark Pc⁺.

<div align="center">
<img src="docs/screenshots/en/03-kuark-atolyesi.png" alt="Quark workshop: Omega minus" width="860">
</div>

<br>

### 〰️ Feynman Diagrams

Seven diagrams: e⁺e⁻→μ⁺μ⁻, Møller, Compton, β⁻ decay, Drell–Yan, gg→H and a three-jet event. **Play, pause and step through time**, change the speed, and tap a line to learn what it is (photon, fermion, gluon…). Every diagram also has an ASCII version for the terminal.

<div align="center">
<img src="docs/screenshots/en/04-feynman.png" alt="Compton scattering" width="860">
</div>

<br>

### ⏱ Phase-by-phase simulation

Every one of the **7 Feynman diagrams, 30 library reactions and 14 decays** is split into phases you can step through (or play): initial four-momenta in the centre-of-mass frame, the conservation check, the vertex couplings, the virtual particle (mass, lifetime, range), final-state kinematics, the relative probability and cross-section, and what a detector would see. All numbers come from one generator, so the web, Python, Node.js and Rust editions print identical results.

<div align="center">
<img src="docs/screenshots/en/14-simulasyon.png" alt="Phase-by-phase simulation of gg to H" width="860">
</div>

```text
subatomic simulate list [feynman|reaction|decay]
subatomic simulate ee_mumu            all phases of the reaction (and the diagram)
subatomic simulate feynman:gg_higgs --phase 3
subatomic simulate mu- --step         press Enter between phases
```

<br>

### 🔬 Reaction Lab

Type a reaction. It is checked against **electric charge, baryon number, the three lepton numbers and the energy threshold**. When it fails you see which law broke, and the lab suggests what to add to balance it. Thirty ready-made reactions are one tap away.

<div align="center">
<img src="docs/screenshots/en/05-reaksiyon-lab.png" alt="p to e+ pi0 is forbidden" width="860">
</div>

<br>

The same page holds **decay chains** for 14 particles: branching ratios, lifetimes, and a randomly rolled chain down to stable products.

<div align="center">
<img src="docs/screenshots/en/06-bozunma-zincirleri.png" alt="Top quark decay chain" width="860">
</div>

<br>

### 📡 Detector

An LHC-style **event display** and **invariant-mass histogram**. Pile up H→γγ events and watch the Higgs peak grow out of a smooth background while the significance (σ) updates live. Also H→4μ, Z→μμ, W→eν and dijets.

<div align="center">
<img src="docs/screenshots/en/07-dedektor.png" alt="H to gamma gamma event and histogram" width="860">
</div>

---

## 🎨 Themes and look

The original look is kept, and you can switch any time from the ⚙ menu or with a link such as `?theme=paper&lang=en`.

<table>
<tr>
<td width="50%" align="center"><img src="docs/screenshots/en/08-tema-kagit.png" alt="Paper theme"><br><sub><b>Paper</b> · warm and easy to read</sub></td>
<td width="50%" align="center"><img src="docs/screenshots/en/09-tema-klasik.png" alt="Classic theme"><br><sub><b>Classic</b> · textbook terminal feel</sub></td>
</tr>
<tr>
<td width="50%" align="center"><img src="docs/screenshots/en/12-tema-kontrast.png" alt="High contrast theme"><br><sub><b>High contrast</b> · accessibility first</sub></td>
<td width="50%" align="center"><img src="docs/screenshots/en/01-standart-model.png" alt="Bubble theme"><br><sub><b>Bubble</b> · the default</sub></td>
</tr>
</table>

<table>
<tr>
<td width="68%" align="center"><img src="docs/screenshots/en/10-aciklama-penceresi.png" alt="Plain explanation dialog"><br><sub><b>Plain-explanation dialog</b> · short definition, jargon-free version, link to the related page</sub></td>
<td width="32%" align="center"><img src="docs/screenshots/en/11-telefon.png" alt="Phone layout"><br><sub><b>On a phone</b></sub></td>
</tr>
</table>

**Deep links** (handy for sharing): `?theme=bubble|paper|classic|contrast` · `?lang=en|tr` · `?font=editorial|teknik|system` · `?page=sm|quark|feyn|lab|det` · `?simple=1`

---

## 🚀 Install

All editions share the same data; pick whichever suits you.

| | Install | Run |
|---|---|---|
| 🌐 **Web** | nothing | [bayramkotan.com/SubAtomic](https://bayramkotan.com/SubAtomic/) or open `web/index.html` |
| 🐍 **Python** (window + library + CLI) | `pip install "subatomic[gui]"` | `subatomic` |
| 🟩 **Node.js** | `npm install -g @bayramkotan/subatomic-js` | `subatomic serve` |
| 🦀 **Rust** | `cargo install subatomic-rs` | `subatomic check "…"` |

> [!NOTE]
> The Python desktop window has a native menu bar, a settings dialog, About and an update check. If QtWebEngine is missing, the interface opens in your default browser instead.

<details>
<summary><b>The window opens blank</b></summary>

<br>

On Linux, software rendering is used by default. To try your GPU:

```bash
SUBATOMIC_GPU=1 subatomic
```

JavaScript errors from the interface are printed to the terminal as `[js] …` lines; please include them when you report a problem.

</details>

---

## ⌨️ Command line

```console
$ subatomic check "p -> e+ + pi0" --lang en
  Electric charge             +1 → +1    ✓
  Baryon number               +1 → 0     ✗
  Electron lepton number       0 → −1    ✗
  ...
FORBIDDEN: Baryon number is not conserved · Electron lepton number is not conserved
```

<details>
<summary><b>All commands</b></summary>

```text
subatomic list [quark|lepton|gauge|scalar]     Standard Model particles
subatomic show <id>                            a particle card
subatomic decay <id> [--roll]                  decay channels and a rolled chain
subatomic check "n -> p + e- + anti_nu_e"      test the conservation laws
subatomic reactions                            example reactions
subatomic feynman [id]                         ASCII Feynman diagram
subatomic simulate <id> [--phase N] [--step]   phase-by-phase simulation (51 processes)
subatomic event <higgs_gg|higgs_4l|z_mumu|w_enu|dijet> [n]
subatomic serve [--port 8080]                  serve the web interface
```

</details>

**As a Python library:**

```python
from subatomic import core

res = core.check_reaction(["n"], ["p", "e-", "anti_nu_e"])
print(res["allowed"])   # True
```

---

## 🧠 Physics model

- **Quantum numbers are integers** (charge and baryon number in thirds), so there is no rounding error anywhere.
- **Conservation checker:** electric charge, baryon number, electron/muon/tau lepton numbers and the energy threshold. Strangeness is shown as information and flagged as violable only by the weak interaction.
- **Hadron builder:** colour confinement decides which quark combinations can exist.
- **Detector:** two-body decay and Lorentz boost; tracks curve in a 3.8 T field with R = pT / (0.3·B); calorimeters, missing transverse momentum and an invariant-mass histogram.

> [!IMPORTANT]
> Masses, lifetimes and branching ratios are rounded from Particle Data Group (PDG) values and meant for teaching. Detector events are **not real data**: they are toy simulations with correct kinematics.

---

## 🏗️ How it is built

```text
data/      shared JSON, the single source of truth
web/       interface: HTML + CSS + JS, no dependencies, fonts included
python/    PySide6 desktop app + library + CLI
node/      @bayramkotan/subatomic-js: CLI, API, web server
rust/      subatomic-rs: dependency-free CLI and library
tools/     sync · verify · bump_version
docs/      screenshots
```

```bash
python3 tools/sync.py      # data/ and web/ -> every edition
python3 tools/verify.py    # data integrity + Python/Node/Rust parity (30 reactions)
python3 tools/bump_version.py 0.0.5
```

CI verifies the data and runs the tests of all three languages on every push; a `v*` tag builds the release packages (Python wheel, npm tarball, Rust crate).

---

## 🧭 Roadmap

- [ ] More interface languages
- [ ] Native Qt interface for the desktop edition (Standard Model and Reaction Lab first)
- [ ] Real detector events from CERN Open Data
- [x] Phase-by-phase simulation of all diagrams, reactions and decays (CLI and GUI)
- [x] Four themes, plain-explanation mode, bilingual interface
- [x] Web, Python, Node.js and Rust editions with identical results
- [x] Automatic Pages deploy and release pipeline

---

## 📜 License

MIT © [Bayram Kotan](https://bayramkotan.com). Fonts: Fraunces, IBM Plex, Syne, Inconsolata, Space Mono (SIL OFL 1.1).

<br>

---

<br>

<div align="center">

# 🇹🇷 Türkçe

### Parçacık fiziğini ezberleyerek değil, **görerek** öğrenin.

**[🌐 Canlı demo](https://bayramkotan.com/SubAtomic/?lang=tr)** · [⬆ English](#subatomic)

**Tema dene:**
[🌙 Bubble](https://bayramkotan.com/SubAtomic/?theme=bubble&lang=tr) ·
[📜 Kâğıt](https://bayramkotan.com/SubAtomic/?theme=paper&lang=tr) ·
[🖥️ Klasik](https://bayramkotan.com/SubAtomic/?theme=classic&lang=tr) ·
[◐ Yüksek karşıtlık](https://bayramkotan.com/SubAtomic/?theme=contrast&lang=tr)

<br>

<picture>
  <source media="(prefers-color-scheme: dark)" srcset="docs/screenshots/tr/01-standart-model.png">
  <source media="(prefers-color-scheme: light)" srcset="docs/screenshots/tr/00-hero-light.png">
  <img src="docs/screenshots/tr/01-standart-model.png" alt="SubAtomic: Standart Model sayfası" width="900">
</picture>

</div>

<br>

### 💡 Nedir?

SubAtomic, parçacık fiziğini tıklayarak, kurarak ve oynatarak öğreten çevrimdışı bir simülatördür. Her terim tıklanabilir, yanında bir de **sade anlatım** modu vardır. Hesap makinesi gibi değil laboratuvar gibi çalışır: reaksiyon yazarsınız, doğa yasalarına göre sınanır, yasaksa *neden* yasak olduğunu görürsünüz.

| Sayfa | Ne yapar? |
|---|---|
| ⚛️ **Standart Model** | 17 temel parçacık; tablo, logaritmik kütle merdiveni, keşif zaman çizelgesi |
| 🧩 **Kuark Atölyesi** | Kuarkları birleştirip hadron kurun; renk hapsi, yük, baryon sayısı, tuhaflık |
| 〰️ **Feynman** | 7 diyagram; oynat, duraklat, adım adım ilerlet, hızı ayarla |
| 🔬 **Reaksiyon Lab** | Yazdığınız reaksiyonu yük, baryon, lepton sayıları ve enerji eşiğine karşı sınar; 14 parçacığın bozunma zincirleri |
| ⏱ **Simülasyon** | 7 diyagram, 30 reaksiyon ve 14 bozunma faz faz: 4-momentum, korunum denetimi, köşe kuplajları, sanal parçacık, olasılık ve dedektörde görünüm; `subatomic simulate <id>` |
| 📡 **Dedektör** | LHC benzeri olay görüntüsü ve değişmez kütle histogramı; Higgs tepesini biriktirin |

<div align="center">

<img src="docs/screenshots/tr/03-kuark-atolyesi.png" alt="Kuark atölyesi" width="440">
<img src="docs/screenshots/tr/04-feynman.png" alt="Feynman diyagramı" width="440">
<img src="docs/screenshots/tr/05-reaksiyon-lab.png" alt="Reaksiyon laboratuvarı" width="440">
<img src="docs/screenshots/tr/14-simulasyon.png" alt="Faz faz simülasyon" width="440">
<img src="docs/screenshots/tr/07-dedektor.png" alt="Dedektör" width="440">

</div>

### 🎨 Temalar

<div align="center">

<img src="docs/screenshots/tr/08-tema-kagit.png" alt="Kâğıt teması" width="290">
<img src="docs/screenshots/tr/09-tema-klasik.png" alt="Klasik tema" width="290">
<img src="docs/screenshots/tr/12-tema-kontrast.png" alt="Yüksek karşıtlık teması" width="290">

<img src="docs/screenshots/tr/10-aciklama-penceresi.png" alt="Sade anlatım penceresi" width="590">
<img src="docs/screenshots/tr/11-telefon.png" alt="Telefon görünümü" width="170">

</div>

Bağlantıyla da seçebilirsiniz: `?theme=paper&lang=tr`, `?page=feyn`, `?simple=1`.

### 🚀 Kurulum

| | Kurulum | Çalıştırma |
|---|---|---|
| 🌐 **Web** | yok | [bayramkotan.com/SubAtomic](https://bayramkotan.com/SubAtomic/) veya `web/index.html` |
| 🐍 **Python** (pencere + kütüphane + CLI) | `pip install "subatomic[gui]"` | `subatomic` |
| 🟩 **Node.js** | `npm install -g @bayramkotan/subatomic-js` | `subatomic serve` |
| 🦀 **Rust** | `cargo install subatomic-rs` | `subatomic check "…"` |

```console
$ subatomic check "p -> e+ + pi0"
```

Masaüstü penceresi yerel menü çubuğu, ayarlar, Hakkında ve güncelleme denetimi içerir. Pencere boş açılırsa terminaldeki `[js] …` satırlarını bildirin. Linux'ta yazılım çizimi varsayılandır; ekran kartı için `SUBATOMIC_GPU=1 subatomic`.

### 🧠 Fizik hakkında bir not

Kütle, ömür ve dallanma oranları PDG değerlerinden yuvarlanmıştır; amaç öğretimdir. Dedektör olayları **gerçek veri değildir**, kinematiği doğru oyuncak simülasyonlardır.

### 🧭 Yol haritası

- [ ] Daha fazla arayüz dili
- [ ] Masaüstü için yerel Qt arayüzü (önce Standart Model ve Reaksiyon Lab)
- [ ] CERN Open Data'dan gerçek dedektör olayları
- [x] Tüm diyagram, reaksiyon ve bozunmaların faz faz simülasyonu (CLI ve GUI)
- [x] Dört tema, sade anlatım, Türkçe/İngilizce arayüz
- [x] Web, Python, Node.js ve Rust sürümleri, aynı sonuçlar

### 📜 Lisans

MIT © [Bayram Kotan](https://bayramkotan.com). Yazı tipleri: Fraunces, IBM Plex, Syne, Inconsolata, Space Mono (SIL OFL 1.1).
