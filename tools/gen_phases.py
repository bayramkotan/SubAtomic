#!/usr/bin/env python3
"""Generate data/phases.json: the phase-by-phase simulation of every process.

Covers the 7 Feynman diagrams, the 30 library reactions and the 14 decays.
Every number is computed here from data/species.json (masses, quantum numbers)
and data/decays.json (lifetimes, branching ratios), then written pre-formatted
for both languages, so the Python, Node, Rust and web editions only render it
and always show identical values.  Run before tools/sync.py.
"""
import json, math, os

ROOT = os.path.abspath(os.path.join(os.path.dirname(__file__), '..'))
J = lambda *p: os.path.join(ROOT, *p)
LOAD = lambda n: json.load(open(J('data', n + '.json'), encoding='utf-8'))
SPECIES, REACTIONS, DECAYS, FEYN, I18N = (LOAD(n) for n in ['species', 'reactions', 'decays', 'feynman', 'i18n'])
SP = {s['id']: s for s in SPECIES}

HBAR = 6.582119569e-25      # GeV s
CLIGHT = 2.99792458e8       # m/s
GEV2_NB = 0.3893794e6       # GeV^-2 -> nb
ALPHA = 1 / 137.036
FAC = {'em': math.sqrt(ALPHA), 'weak': 0.652, 'z': 0.372, 'strong': math.sqrt(4 * math.pi * 0.118), 'yuk': 0.992}
FACNAME = {'em': ('√α', '√α'), 'weak': ('g (zayıf)', 'g (weak)'), 'z': ('g/(2cosθ_W)', 'g/(2cosθ_W)'),
           'strong': ('g_s = √(4πα_s)', 'g_s = √(4πα_s)'), 'yuk': ('y_t = √2·m_t/v', 'y_t = √2·m_t/v')}

SUP = str.maketrans('0123456789-+', '⁰¹²³⁴⁵⁶⁷⁸⁹⁻⁺')


def B(tr, en=None):
    return {'tr': tr, 'en': tr if en is None else en}


def _trim(s):
    return s.rstrip('0').rstrip('.') if '.' in s else s


def fnum(x, sig=4):
    """Number string pair (tr uses a decimal comma, en a decimal point)."""
    if x == 0:
        return B('0')
    e = math.floor(math.log10(abs(x)))
    if -3 <= e < 5:
        s = _trim(f'{x:.{max(0, sig - 1 - e)}f}')
    else:
        m = _trim(f'{x / 10 ** e:.{sig - 1}f}')
        if m in ('10', '-10'):
            m = m[:-2] + '1'; e += 1
        s = f'{m}×10{str(e).translate(SUP)}'
    s = s.replace('-', '−')
    return B(s.replace('.', ','), s)


def join(*parts):
    """Concatenate B()/str pieces language by language."""
    out = {'tr': '', 'en': ''}
    for p in parts:
        for l in out:
            out[l] += p if isinstance(p, str) else p[l]
    return out


def Eg(x):
    """Energy/mass in GeV given, printed with an automatic unit."""
    a = abs(x)
    if a == 0: return B('0 GeV')
    if a >= 1000: return join(fnum(x / 1000), ' TeV')
    if a >= 1: return join(fnum(x), ' GeV')
    if a >= 1e-3: return join(fnum(x * 1e3), ' MeV')
    if a >= 1e-6: return join(fnum(x * 1e6), ' keV')
    return join(fnum(x * 1e9), ' eV')


def Tm(s):
    return join(fnum(s), ' s')


def Ln(m):
    a = abs(m)
    if a == 0: return B('0 m')
    for lim, f, u in [(1e3, 1e-3, ' km'), (1, 1, ' m'), (1e-3, 1e3, ' mm'), (1e-6, 1e6, ' μm'), (1e-9, 1e9, ' nm')]:
        if a >= lim: return join(fnum(m * f), u)
    return join(fnum(m * 1e15), ' fm')


def sym(i): return SP[i]['sym']
def side(ids): return ' + '.join(sym(i) for i in ids)
def mass(i): return SP[i]['m']
def msum(ids): return sum(mass(i) for i in ids)


def lam(a, b, c): return a * a + b * b + c * c - 2 * a * b - 2 * a * c - 2 * b * c


def pstar(M, m1, m2):
    v = lam(M * M, m1 * m1, m2 * m2)
    return math.sqrt(v) / (2 * M) if v > 0 else 0.0


def R(k, v, ok=None):
    return {'k': B(k) if isinstance(k, str) else k, 'v': B(v) if isinstance(v, str) else v, 'ok': ok}


def PH(pid, title_tr, title_en, text_tr, text_en, rows, ok=None):
    return {'id': pid, 'title': B(title_tr, title_en), 'text': B(text_tr, text_en), 'rows': rows, 'ok': ok}


def law(i, l): return I18N[l]['law_' + i]


LAWS = [('Q', 'q3', 3), ('B', 'b3', 3), ('Le', 'le', 1), ('Lmu', 'lmu', 1), ('Ltau', 'ltau', 1)]


def frac(n, div):
    if n == 0: return '0'
    if div == 1: return str(n).replace('-', '−')
    from math import gcd
    g = gcd(abs(n), div); a, b = n // g, div // g
    return (str(a) if b == 1 else f'{a}/{b}').replace('-', '−')


def cons_rows(ins, outs, energy_have, energy_label=('√s', '√s')):
    rows, bad = [], []
    for lid, key, div in LAWS:
        a = sum(SP[i][key] for i in ins); b = sum(SP[i][key] for i in outs)
        ok = a == b
        if not ok: bad.append(lid)
        rows.append(R(B(law('tr', lid) if False else I18N['tr']['law_' + lid], I18N['en']['law_' + lid]),
                      f'{frac(a, div)} → {frac(b, div)}', ok))
    sa = sum(SP[i]['S'] for i in ins); sb = sum(SP[i]['S'] for i in outs)
    rows.append(R(B('Tuhaflık S (yalnız güçlü/EM’de korunur)', 'Strangeness S (kept by strong/EM only)'), f'{sa} → {sb}',
                  None if sa != sb else True))
    ok = energy_have + 1e-9 >= msum(outs)
    if not ok: bad.append('E')
    rows.append(R(B(I18N['tr']['law_E'] + ' (' + energy_label[0] + ' ≥ Σm)', I18N['en']['law_E'] + ' (' + energy_label[1] + ' ≥ Σm)'),
                  join(Eg(energy_have), ' → ', Eg(msum(outs))), ok))
    return rows, bad


def _c(x):
    return B('0') if abs(x) < 1e-15 else Eg(x)


def vec(E, px, py, pz):
    return join('(', Eg(E), '; ', _c(px), ', ', _c(py), ', ', _c(pz), ')')


def beta_str(p, E):
    if E == 0: return B('0')
    g = E / math.sqrt(max(E * E - p * p, 1e-300))
    return fnum(p / E, 6) if g < 100 else join('1 − ', fnum(1 / (2 * g * g), 3))


# ---------------------------------------------------------------- kinematics phases

def initial_phase(ins, sqrt_s):
    s = sqrt_s ** 2
    rows = [R(B('Ağırlık merkezi enerjisi √s', 'Centre-of-mass energy √s'), Eg(sqrt_s)),
            R('s = (p₁+p₂)²', join(fnum(s), ' GeV²'))] if len(ins) == 2 else [R(B('Kütle M', 'Mass M'), Eg(mass(ins[0])))]
    if len(ins) == 2:
        a, b = ins
        ma, mb = mass(a), mass(b)
        p = pstar(sqrt_s, ma, mb)
        for idx, (i, m) in enumerate([(a, ma), (b, mb)]):
            E = math.sqrt(p * p + m * m)
            sg = 1 if idx == 0 else -1
            g = E / m if m > 0 else None
            rows.append(R(B(f'{sym(i)}: 4-momentum (KM)', f'{sym(i)}: four-momentum (CM)'), vec(E, 0, 0, sg * p)))
            if m > 0:
                rows.append(R(B(f'{sym(i)}: kütle, γ, β', f'{sym(i)}: mass, γ, β'),
                              join(Eg(m), ', γ = ', fnum(g, 4), ', β = ', beta_str(p, E))))
            else:
                rows.append(R(B(f'{sym(i)}: kütle, hız', f'{sym(i)}: mass, speed'), B('0 (kütlesiz), β = 1 (ışık hızı)', '0 (massless), β = 1 (speed of light)')))
        rows.append(R(B('Toplam 4-momentum', 'Total four-momentum'), vec(sqrt_s, 0, 0, 0)))
    else:
        i = ins[0]
        rows.append(R(B(f'{sym(i)}: 4-momentum (durgun)', f'{sym(i)}: four-momentum (at rest)'), vec(mass(i), 0, 0, 0)))
    return rows


ANGLES = [0, 30, 60, 90, 180]


def final_rows(outs, sqrt_s, ang=None):
    n = len(outs)
    sm = msum(outs)
    rows = [R(B('Çıkan parçacık sayısı', 'Number of final-state particles'), str(n)),
            R(B('Σ m (kütle toplamı)', 'Σ m (sum of masses)'), Eg(sm)),
            R(B('Serbest kalan enerji Q = √s − Σm', 'Free energy Q = √s − Σm'), Eg(sqrt_s - sm))]
    if n == 1:
        o = outs[0]
        rows.append(R(B('Kütle kabuğuna uzaklık √s − m', 'Distance from the mass shell √s − m'), Eg(sqrt_s - mass(o))))
        rows.append(R(B(f'{sym(o)} 4-momentum', f'{sym(o)} four-momentum'), vec(sqrt_s, 0, 0, 0)))
        d = DECAYS.get(o)
        if d:
            G = HBAR / d['lifetime_s']
            rows.append(R(B('Genişlik Γ = ħ/τ', 'Width Γ = ħ/τ'), Eg(G)))
            rows.append(R(B('Rezonans tepesi: Breit–Wigner', 'Resonance peak: Breit–Wigner'),
                           join('1 / [ (√s−m)² + Γ²/4 ] → ', fnum(1 / ((sqrt_s - mass(o)) ** 2 + G * G / 4), 3), ' GeV⁻²')))
    elif n == 2:
        a, b = outs
        p = pstar(sqrt_s, mass(a), mass(b))
        for idx, i in enumerate(outs):
            m = mass(i)
            E = math.sqrt(p * p + m * m)
            sg = 1 if idx == 0 else -1
            rows.append(R(B(f'{sym(i)}: E, p (KM)', f'{sym(i)}: E, p (CM)'), join(Eg(E), ', ', Eg(p))))
            rows.append(R(B(f'{sym(i)}: 4-momentum, θ=90°', f'{sym(i)}: four-momentum, θ=90°'), vec(E, sg * p, 0, 0)))
        rows.append(R(B('Σ E', 'Σ E'), Eg(math.sqrt(p * p + mass(a) ** 2) + math.sqrt(p * p + mass(b) ** 2)), True))
        rows.append(R(B('Σ p⃗ (açıdan bağımsız)', 'Σ p⃗ (independent of angle)'), '0', True))
        for th in (30, 60, 90):
            rows.append(R(B(f'Enine momentum, θ={th}°', f'Transverse momentum, θ={th}°'), Eg(p * math.sin(math.radians(th)))))
        if ang:
            rows.append(R(B('Açısal dağılım dσ/dΩ', 'Angular distribution dσ/dΩ'), B(*ang)))
    else:
        for i in outs[:5]:
            others = sm - mass(i)
            pm = pstar(sqrt_s, mass(i), others)
            rows.append(R(B(f'{sym(i)}: en büyük momentum', f'{sym(i)}: maximum momentum'),
                          join(Eg(pm), ' (geri kalanlar tek küme)')))
        rows.append(R(B('Faz uzayı', 'Phase space'),
                      B(f'{n} cisim: 3n−4 = {3 * n - 4} serbest değişken', f'{n} bodies: 3n−4 = {3 * n - 4} free variables')))
    return rows


def kin_check(outs, sqrt_s):
    return sqrt_s + 1e-9 >= msum(outs)


# ---------------------------------------------------------------- curated physics

INTER = {
    'em': (B('Elektromanyetik etkileşim: aracı foton, kuplaj √α ≈ 0,0854 (α ≈ 1/137).', 'Electromagnetic interaction: the photon mediates, coupling √α ≈ 0.0854 (α ≈ 1/137).')),
    'weak': (B('Zayıf etkileşim: aracı W ya da Z, kuplaj g ≈ 0,65; düşük enerjide etkin güç G_F ≈ 1,166×10⁻⁵ GeV⁻².', 'Weak interaction: W or Z mediates, coupling g ≈ 0.65; at low energy the effective strength is G_F ≈ 1.166×10⁻⁵ GeV⁻².')),
    'strong': (B('Güçlü etkileşim: aracı gluon, α_s ≈ 0,118 (kuplaj g_s ≈ 1,22).', 'Strong interaction: the gluon mediates, α_s ≈ 0.118 (coupling g_s ≈ 1.22).')),
    'higgs': (B('Higgs alanı: kuplaj kütle ile orantılı (y_t ≈ 0,99).', 'Higgs field: the coupling is proportional to mass (y_t ≈ 0.99).')),
}

# collisions: interaction, vertex factors, cross-section note, detector note, angular note
COLL = {
    'annihilation': dict(inter='em', fac=['em', 'em'], t=('s', 'virtual elektron (t-kanalı)', 'virtual electron (t-channel)'),
        sig=B('Düşük hızda σ ≈ π r_e² c/v (Dirac); r_e = 2,818 fm → ~10⁻²⁵ cm² ölçeği.', 'At low speed σ ≈ π r_e² c/v (Dirac); r_e = 2.818 fm → ~10⁻²⁵ cm² scale.'),
        det=B('İki zıt yönlü 511 keV foton (PET görüntülemenin dayanağı): iki kalorimetre kümesi, 180° ters.', 'Two back-to-back 511 keV photons (the basis of PET imaging): two calorimeter clusters, 180° apart.'),
        ang=('Dirac: durgun halde izotropik, γγ ters yönlü', 'Dirac: isotropic at rest, γγ back to back')),
    'ee_mumu': dict(inter='em', fac=['em', 'em'], sig=None,
        det=B('Karşılıklı iki müon izi: iç izleyicide zıt bükülme, dış müon odasında geçiş; m_μμ = √s tepesi.', 'Two opposite muon tracks: opposite curvature in the tracker, hits in the outer muon chambers; m_μμ = √s peak.'),
        ang=('1 + cos²θ (ileri-geri simetrik, saf foton)', '1 + cos²θ (forward–backward symmetric, pure photon)')),
    'pair_production': dict(inter='em', fac=['em', 'em'], t=('s', 'virtual elektron (t-kanalı)', 'virtual electron (t-channel)'),
        sig=B('Breit–Wheeler: eşikten hemen sonra σ ≈ 0,26 σ_T ≈ 1,7×10⁻²⁵ cm² tepe değerine yükselir.', 'Breit–Wheeler: just above threshold σ rises to a peak ≈ 0.26 σ_T ≈ 1.7×10⁻²⁵ cm².'),
        det=B('Bir noktadan çıkan e⁻ ve e⁺ izleri, zıt yönde kıvrılan “V” biçimi.', 'An e⁻ and an e⁺ track from one point, curling in opposite directions as a “V”.'),
        ang=('Eşiğe yakın izotropik', 'Near threshold: isotropic')),
    'pp_pi0': dict(inter='strong', fac=['strong', 'strong'], sig=B('Eşik yakınında σ ≈ 0,01–0,1 mb (π⁰ üretimi, p p → p p π⁰).', 'Near threshold σ ≈ 0.01–0.1 mb (π⁰ production, p p → p p π⁰).'),
        det=B('π⁰ hemen iki fotona bozunur: kalorimetrede m_γγ ≈ 135 MeV tepesi; iki proton izi.', 'The π⁰ decays at once into two photons: an m_γγ ≈ 135 MeV peak in the calorimeter; two proton tracks.'),
        ang=None),
    'pp_npi': dict(inter='strong', fac=['strong', 'strong'], sig=B('σ ≈ 0,1–1 mb, Δ(1232) rezonansı yakınında tepe yapar.', 'σ ≈ 0.1–1 mb, peaking near the Δ(1232) resonance.'),
        det=B('Bir proton izi, bir yüklü π⁺ izi ve izsiz bir nötron (hadron kalorimetrede enerji bırakır).', 'One proton track, one charged π⁺ track and a trackless neutron (it leaves energy in the hadron calorimeter).'),
        ang=None),
    'antiproton_creation': dict(inter='strong', fac=['strong', 'strong'], sig=B('Eşik √s = 4 m_p ≈ 3,75 GeV; eşiğin hemen üstünde σ ≈ 0,01 mb (Bevatron, 1955).', 'Threshold √s = 4 m_p ≈ 3.75 GeV; just above it σ ≈ 0.01 mb (Bevatron, 1955).'),
        det=B('Yük korunumu için dört barionun üçü p, biri p̄: p̄ izi manyetik alanda protonun tersine bükülür ve durunca yok olur (bir yıldız patlaması).', 'Four baryons: three p and one p̄; the p̄ track bends opposite to protons and, when it stops, annihilates in a star-like burst.'),
        ang=None),
    'inverse_beta': dict(inter='weak', fac=['weak', 'weak'], t=('w', 'W⁺ (zayıf akım)', 'W⁺ (weak current)'),
        sig=B('σ ≈ 9,5×10⁻⁴⁴ cm² (E_ν/MeV)²; bu yüzden nötrino 1 ışık yılı kurşunu geçebilir.', 'σ ≈ 9.5×10⁻⁴⁴ cm² (E_ν/MeV)²; that is why a neutrino can cross light-years of lead.'),
        det=B('Reaktör nötrinosu algısı: pozitron anında yok olup 2×511 keV verir, nötron ~200 μs sonra yakalanıp ikinci bir flaş verir (gecikmeli çakışma).', 'Reactor-neutrino detection: the positron annihilates at once (2×511 keV), the neutron is captured ~200 μs later giving a second flash (delayed coincidence).'),
        ang=None),
    'ppbar_pipi': dict(inter='strong', fac=['strong', 'strong'], sig=B('σ ≈ 0,1–1 mb; proton–karşıt proton yok oluşunun kolay kanallarından biri.', 'σ ≈ 0.1–1 mb; one of the easy proton–antiproton annihilation channels.'),
        det=B('Bir noktadan çıkan, zıt yüklü ve ters yönlü iki π izi (π⁺ ve π⁻).', 'Two oppositely charged pion tracks (π⁺ and π⁻) leaving one point back to back.'),
        ang=None),
    'ep_elastic': dict(inter='em', fac=['em', 'em'], t=('t', 'foton (t-kanalı)', 'photon (t-channel)'),
        sig=B('Rutherford/Mott: dσ/dΩ ∝ 1/sin⁴(θ/2); küçük açıda çok büyük.', 'Rutherford/Mott: dσ/dΩ ∝ 1/sin⁴(θ/2); very large at small angles.'),
        det=B('Elektron saçılır, proton geri tepme izi bırakır; saçılma açısı ve enerji protonun yarıçapını verir (Hofstadter).', 'The electron scatters and the proton recoils; angle and energy give the proton radius (Hofstadter).'),
        ang=('Rutherford ∝ 1/sin⁴(θ/2)', 'Rutherford ∝ 1/sin⁴(θ/2)')),
    'drell_yan': dict(inter='weak', fac=['z', 'z'], sig=B('Z tepesinde u ū → μ⁺μ⁻ kısmi kesiti ~ nb mertebesinde; pp çarpışmasında parton dağılımı ile çarpılır.', 'At the Z peak the u ū → μ⁺μ⁻ partial cross-section is ~nb; in pp collisions it is folded with parton densities.'),
        det=B('İki yüksek enine momentumlu zıt yüklü müon; m_μμ ≈ 91 GeV’de keskin Z tepesi.', 'Two high-p_T opposite-charge muons; a sharp Z peak at m_μμ ≈ 91 GeV.'),
        ang=('1 + cos²θ + A_FB·cosθ', '1 + cos²θ + A_FB·cosθ')),
    'z_resonance': dict(inter='weak', fac=['z'], sig=B('Tepede σ ≈ 41 nb (LEP); ışınlık 10³² cm⁻²s⁻¹ ile saniyede ~4 Z.', 'At the peak σ ≈ 41 nb (LEP); at 10³² cm⁻²s⁻¹ luminosity ~4 Z per second.'),
        det=B('Z anında bozunur: %70 hadron jetleri, %10 yüklü lepton çifti, %20 görünmez (nötrino). LEP bu yüzden 3 nötrino ailesi saptadı.', 'The Z decays at once: 70% hadron jets, 10% charged-lepton pairs, 20% invisible (neutrinos). This is how LEP counted 3 neutrino families.'),
        ang=None),
    'gg_higgs': dict(inter='higgs', fac=['strong', 'strong', 'yuk'], loop=True, sig=B('Tepede çok büyük (rezonans); pp @13 TeV’de gg→H toplam σ ≈ 48 pb (tüm üretimle ≈ 55 pb).', 'Very large on resonance; at pp @13 TeV gg→H total σ ≈ 48 pb (≈ 55 pb with all production modes).'),
        det=B('H→γγ: iki yüksek enerjili foton kümesi, m_γγ = 125 GeV tepesi; H→ZZ*→4ℓ: dört lepton.', 'H→γγ: two high-energy photon clusters, m_γγ = 125 GeV peak; H→ZZ*→4ℓ: four leptons.'),
        ang=('Skaler: izotropik', 'Scalar: isotropic')),
    'pp_higgs': dict(inter='higgs', fac=['strong', 'strong', 'yuk'], loop=True, sig=B('13 TeV’de σ(pp→H+X) ≈ 55 pb; toplam pp σ ≈ 80 mb’ın ~10⁻⁹’u kadar: ~10⁹ çarpışmada bir Higgs.', 'At 13 TeV σ(pp→H+X) ≈ 55 pb; about 10⁻⁹ of the ~80 mb total pp cross-section: one Higgs in ~10⁹ collisions.'),
        det=B('Yüz binlerce iz içinde iki foton ya da dört lepton arayarak ayıklanır; arka plan çok büyüktür.', 'Picked out of hundreds of tracks by looking for two photons or four leptons; the background is huge.'),
        ang=None),
}

FORB = {
    'proton_decay': dict(why=B('Baryon sayısı 1 → 0: proton ömrü > 10³⁴ yıl, hiç gözlenmedi (Süper-Kamiokande). Büyük Birleşik kuramlar kırılmaya izin verir; doğa vermiyor görünüyor.', 'Baryon number 1 → 0: proton lifetime > 10³⁴ yr, never seen (Super-Kamiokande). Grand Unified Theories allow the violation; nature seems not to.'),
        det=B('Dedektörde “e⁺ + iki foton” halkası aranır; bugüne kadar sinyal yok.', 'Detectors look for an “e⁺ plus two photon” ring pattern; so far no signal.')),
    'mu_e_gamma': dict(why=B('Lepton aile sayıları: μ → e γ için Lμ 1 → 0, Le 0 → 1. Nötrino salınımı küçük bir ihlale izin verir ama oran ~10⁻⁵⁴; deney sınırı < 1,5×10⁻¹³ (MEG II).', 'Lepton family numbers: for μ → e γ, Lμ 1 → 0 and Le 0 → 1. Neutrino oscillation allows a tiny violation, ~10⁻⁵⁴; the experimental limit is < 1.5×10⁻¹³ (MEG II).'),
        det=B('Durgun müondan 52,8 MeV’lik bir e⁺/e⁻ ile zıt yönde 52,8 MeV foton aranır.', 'A 52.8 MeV electron and an opposite 52.8 MeV photon from a muon at rest are searched for.')),
    'neutron_no_neutrino': dict(why=B('Elektron lepton sayısı: 0 → +1. Nötrino eksiktir; beta bozunumunda elektron enerjisi sürekli bir spektrum çıkardığı için Pauli 1930’da nötrinoyu önerdi.', 'Electron lepton number: 0 → +1. The neutrino is missing; because beta-decay electron energies form a continuous spectrum, Pauli proposed the neutrino in 1930.'),
        det=B('Gözlenen: elektron enerjisi 0–0,78 MeV sürekli dağılım, tek çizgi değil.', 'Observed: electron energy spreads over 0–0.78 MeV, not a single line.')),
    'electron_decay': dict(why=B('Yük korunmuyor (−1 → 0). Elektron bildiğimiz en hafif yüklü parçacıktır; yükü taşıyabilecek daha hafif bir şey yok. Ömür > 6×10²⁸ yıl.', 'Charge is not conserved (−1 → 0). The electron is the lightest charged particle; nothing lighter can carry its charge. Lifetime > 6×10²⁸ yr.'),
        det=B('Dedektörde tek bir 255 keV foton hattı aranır; hiç görülmedi.', 'A single 255 keV photon line is searched for; never seen.')),
    'muon_wrong_neutrino': dict(why=B('Müon bozunumunda ν_μ ve ν̄ₑ çıkar. Burada ν_e ve ν_μ var: Le = +2 ve Lμ = +1 olur; her ikisi de bozulur.', 'Muon decay yields ν_μ and ν̄ₑ. Here ν_e and ν_μ appear: Le becomes +2 and Lμ +1, breaking both.'),
        det=B('Gözlenen elektron spektrumu (Michel) yalnızca doğru nötrino çiftiyle uyumludur.', 'The observed electron (Michel) spectrum matches only the correct neutrino pair.')),
    'three_protons': dict(why=B('Baryon sayısı 2 → 3: enerji ne kadar çok olursa olsun, proton sayısı tek başına artamaz. Baryon yaratılması karşıt baryonla çiftlenir (p p → p p p p̄).', 'Baryon number 2 → 3: however much energy there is, the proton count cannot grow alone. Baryons are created together with an antibaryon (p p → p p p p̄).'),
        det=B('Çarpışmada ne kadar enerji verilirse verilsin, üç protonlu son durum hiç görülmez.', 'No matter how much energy is supplied, a three-proton final state is never seen.')),
    'higgs_to_tops': dict(why=B('Enerji: m_H = 125,2 GeV < 2 m_t ≈ 345 GeV. Higgs kütlesi top çiftine yetmez; Higgs top’a bozunamaz, yalnızca sanal top döngüsünden geçer.', 'Energy: m_H = 125.2 GeV < 2 m_t ≈ 345 GeV. The Higgs mass is not enough for a top pair; the Higgs cannot decay to tops, it only runs through a virtual-top loop.'),
        det=B('Bunun yerine H → b b̄ (%58), WW*, gg, ττ, γγ gözlenir.', 'Instead H → b b̄ (58%), WW*, gg, ττ, γγ are observed.')),
}

# parent -> mechanism, detector (decays.json parents)
DEC = {
    'n': dict(mech=B('Kuark düzeyi: d → u + W⁻*, W⁻* → e⁻ + ν̄ₑ. W sanaldır; kütle farkı yalnız 1,29 MeV olduğu için W⁻ kütlesinin 10⁻⁵’inden azı kullanılır, bozunum bu yüzden yavaş (≈ 15 dk).', 'Quark level: d → u + W⁻*, W⁻* → e⁻ + ν̄ₑ. The W is virtual; with a mass difference of only 1.29 MeV the decay is very slow (≈ 15 min).'),
        det=B('Elektron 0–0,78 MeV sürekli spektrum; proton geri tepmesi ≤ 0,75 keV; nötrino görünmez.', 'Electron with a continuous 0–0.78 MeV spectrum; proton recoil ≤ 0.75 keV; the neutrino is invisible.'), pref=0.01),
    'mu-': dict(mech=B('μ⁻ → ν_μ + W⁻*, W⁻* → e⁻ + ν̄ₑ. Saf zayıf bozunum; ömür G_F² m_μ⁵ ile ters orantılıdır.', 'μ⁻ → ν_μ + W⁻*, W⁻* → e⁻ + ν̄ₑ. A purely weak decay; the lifetime goes as 1/(G_F² m_μ⁵).'),
        det=B('Elektron 0–52,8 MeV (Michel spektrumu); iki nötrino görünmez, eksik enine enerji olarak kalır.', 'Electron with 0–52.8 MeV (Michel spectrum); the two neutrinos are invisible, appearing as missing energy.'), pref=10),
    'mu+': dict(mech=B('μ⁺ → ν̄_μ + W⁺*, W⁺* → e⁺ + νₑ. μ⁻’nin ayna görüntüsü (CP eşleniği).', 'μ⁺ → ν̄_μ + W⁺*, W⁺* → e⁺ + νₑ. The mirror (CP conjugate) of μ⁻.'),
        det=B('Pozitron 0–52,8 MeV; maddede μ⁺ durup bozunur, μ⁻ ise atom çekirdeğince yakalanabilir.', 'Positron with 0–52.8 MeV; in matter μ⁺ stops and decays, while μ⁻ may be captured by a nucleus.'), pref=10),
    'tau-': dict(mech=B('τ⁻ → ν_τ + W⁻*; W⁻* ya lepton çifti ya da kuark çiftine (π⁻, π⁻π⁰ …) gider. τ hadronlara bozunabilen tek leptondur.', 'τ⁻ → ν_τ + W⁻*; the W⁻* goes to a lepton pair or a quark pair (π⁻, π⁻π⁰ …). The τ is the only lepton heavy enough to decay to hadrons.'),
        det=B('Birincil çarpışma noktasından ~87 μm uzakta ikinci bir tepe noktası; nötrino eksik enine enerji bırakır.', 'A secondary vertex ~87 μm from the primary collision point; the neutrino leaves missing transverse energy.'), pref=10),
    'pi+': dict(mech=B('u d̄ → W⁺* → μ⁺ + ν_μ. Pion skaler olduğu için helisite bastırması: e⁺ν_e kanalı m_e²/m_μ² ile ezilir (%0,012).', 'u d̄ → W⁺* → μ⁺ + ν_μ. Because the pion is spin-0, helicity suppression crushes the e⁺ν_e channel by m_e²/m_μ² (0.012%).'),
        det=B('Pion izinde ~7,8 m sonra bir “kırılma”: μ izi 29,8 MeV/c ile ayrılır, nötrino görünmez.', 'A “kink” in the pion track after ~7.8 m: the muon leaves with 29.8 MeV/c; the neutrino is invisible.'), pref=10),
    'pi-': dict(mech=B('d ū → W⁻* → μ⁻ + ν̄_μ. π⁺’nın CP eşleniği; aynı helisite bastırması.', 'd ū → W⁻* → μ⁻ + ν̄_μ. The CP conjugate of π⁺; same helicity suppression.'),
        det=B('π⁺ gibi kırılmış iz; maddede π⁻ durunca çekirdek tarafından yakalanabilir.', 'A kinked track like π⁺; in matter a stopped π⁻ may be captured by a nucleus.'), pref=10),
    'pi0': dict(mech=B('π⁰ → γγ: elektromanyetik (anomali), ağır W yok; bu yüzden ömür 10⁻¹⁷ s mertebesinde (π⁺’dan 10⁹ kat kısa).', 'π⁰ → γγ: electromagnetic (anomaly), no heavy W; so the lifetime is ~10⁻¹⁷ s (10⁹ times shorter than π⁺).'),
        det=B('İki foton kalorimetre kümesi; birleşik kütle m_γγ = 135 MeV’de keskin tepe.', 'Two photon clusters in the calorimeter; a sharp peak at invariant mass m_γγ = 135 MeV.'), pref=10),
    'K+': dict(mech=B('s ū → W⁺* → μ⁺ν_μ ya da π⁺π⁰ (ΔS = 1: tuhaflık yalnız zayıf etkileşimle değişir).', 's ū → W⁺* → μ⁺ν_μ or π⁺π⁰ (ΔS = 1: strangeness changes only through the weak interaction).'),
        det=B('Kaon izi ~ 7,5 m sonra kırılır; μ⁺ (236 MeV/c) ya da π⁺ ile π⁰→γγ.', 'The kaon track kinks after ~7.5 m; μ⁺ (236 MeV/c) or π⁺ with π⁰→γγ.'), pref=10),
    'Lambda': dict(mech=B('s → u + W⁻*, W⁻* → d ū: tuhaflık değişir (ΔS = 1), zayıf bozunum; yüksek hızda ~8 cm uçar.', 's → u + W⁻*, W⁻* → d ū: strangeness changes (ΔS = 1), a weak decay; it flies ~8 cm at relativistic speed.'),
        det=B('“V⁰” topolojisi: görünmez Λ’dan başlayan bir p ve bir π⁻ izi çifti, birincil noktadan koparak uzakta.', 'A “V⁰” topology: a p and a π⁻ track pair starting displaced from the primary point, from an invisible Λ.'), pref=10),
    'W+': dict(mech=B('W⁺ → ℓ⁺ν ya da u d̄: ayar bozonu gerçek (kabuk üstü) bozunur; ömür yaklaşık 3×10⁻²⁵ s.', 'W⁺ → ℓ⁺ν or u d̄: the gauge boson decays on shell; the lifetime is about 3×10⁻²⁵ s.'),
        det=B('Lepton + eksik enine enerji: lepton p_T ~ 40 GeV; kütle yeniden kurulamaz, enine kütle m_T kullanılır.', 'A lepton plus missing transverse energy: lepton p_T ~ 40 GeV; the mass cannot be rebuilt, the transverse mass m_T is used.'), pref=None),
    'Z': dict(mech=B('Z → f f̄ (yük 0): lepton, kuark ya da nötrino çiftleri; Γ = 2,495 GeV.', 'Z → f f̄ (charge 0): lepton, quark or neutrino pairs; Γ = 2.495 GeV.'),
        det=B('Zıt yüklü lepton çifti m_ℓℓ = 91,19 GeV tepesi; ya da iki jet; nötrino çifti görünmez.', 'An opposite-charge lepton pair with m_ℓℓ = 91.19 GeV; or two jets; a neutrino pair is invisible.'), pref=None),
    'H': dict(mech=B('H → b b̄ (en büyük), WW*, gg, ττ, cc̄, ZZ*, γγ: bağlaşım kütle ile orantılı; γγ W ve top döngüsünden geçer. Γ ≈ 4,1 MeV çok dar.', 'H → b b̄ (largest), WW*, gg, ττ, cc̄, ZZ*, γγ: the coupling is proportional to mass; γγ runs through W and top loops. Γ ≈ 4.1 MeV, very narrow.'),
        det=B('b b̄ → iki b-jeti (ikincil tepe noktası); γγ ya da 4ℓ ile 125 GeV tepesi.', 'b b̄ → two b-jets (secondary vertices); γγ or 4ℓ gives a peak at 125 GeV.'), pref=None),
    't': dict(mech=B('t → W⁺ + b: top, hadronlaşma süresi (~10⁻²⁴ s) dolmadan bozunur; hadron yapmayan tek kuark.', 't → W⁺ + b: the top decays before the hadronisation time (~10⁻²⁴ s); the only quark that never forms a hadron.'),
        det=B('b-jeti + W (lepton + ν ya da iki jet); t t̄ olaylarında dört jete kadar.', 'A b-jet plus a W (lepton + ν or two jets); up to four jets in t t̄ events.'), pref=None),
    'anti_t': dict(mech=B('t̄ → W⁻ + b̄: t’nin CP eşleniği.', 't̄ → W⁻ + b̄: the CP conjugate of t.'),
        det=B('b̄-jeti + W⁻; t ile birlikte çifter üretilir.', 'A b̄-jet plus a W⁻; produced together with t.'), pref=None),
}
DEC_BY_REACTION = {'beta_minus': 'n', 'muon_decay': 'mu-', 'pion_decay': 'pi+', 'pion0_decay': 'pi0', 'tau_decay': 'tau-', 'w_decay': 'W+',
                   'top_decay': 't', 'lambda_decay': 'Lambda', 'kaon_decay': 'K+', 'higgs_gammagamma': 'H'}


# ---------------------------------------------------------------- decay phases

def sigfig_unit_len(m): return Ln(m)


def decay_phases(parent, products, br=None, label=None):
    sp = SP[parent]; M = sp['m']; d = DECAYS.get(parent); info = DEC.get(parent)
    ph = []
    rows = [R(B('Kütle M', 'Mass M'), Eg(M)), R(B('4-momentum (durgun)', 'Four-momentum (at rest)'), vec(M, 0, 0, 0))]
    if d:
        tau = d['lifetime_s']; G = HBAR / tau; ctau = tau * CLIGHT
        rows += [R(B('Ortalama ömür τ', 'Mean lifetime τ'), Tm(tau)), R(B('Genişlik Γ = ħ/τ', 'Width Γ = ħ/τ'), Eg(G)),
                 R(B('Uçuş uzunluğu cτ', 'Decay length cτ'), Ln(ctau)),
                 R(B('Yarı ömür τ·ln2', 'Half-life τ·ln2'), Tm(tau * math.log(2)))]
        if info and info.get('pref'):
            p = info['pref']; bg = p / M
            rows.append(R(B(f'p = {p} GeV/c iken ortalama yol βγcτ', f'Mean path βγcτ at p = {p} GeV/c'), Ln(bg * ctau)))
    ph.append(PH('parent', 'Ebeveyn parçacık', 'Parent particle',
                 f'{sym(parent)} durgun çerçevede incelenir. Ömrü, bozunma genişliği Γ ile ters orantılıdır: ne kadar çok yol varsa o kadar kısa yaşar.',
                 f'{sym(parent)} is studied in its rest frame. Its lifetime is inversely proportional to the decay width Γ: the more paths, the shorter it lives.', rows))
    if info:
        ph.append(PH('mech', 'Mekanizma ve araç', 'Mechanism and mediator', info['mech']['tr'], info['mech']['en'],
                     [R(B('Etkileşim', 'Interaction'), B('zayıf' if parent not in ('pi0',) else 'elektromanyetik', 'weak' if parent not in ('pi0',) else 'electromagnetic'))]))
    # channel table
    if d:
        crow = []
        for c in d['channels']:
            ps = c['products']
            q = M - msum(ps)
            crow.append(R(B(f"{str(c['br']).replace('.', ',')} %  {side(ps)}", f"{c['br']}%  {side(ps)}"), join('Q = ', Eg(q)), q >= -1e-12 or c.get('virtual', False)))
        ph.append(PH('channels', 'Dallanma oranları', 'Branching ratios',
                     'Her kanalın payı olasılığıdır. Q = M − Σm kalan enerjidir; negatifse kanal (gerçek parçacıklarla) kapalıdır.',
                     'A channel’s share is its probability. Q = M − Σm is the leftover energy; if negative the channel is closed (for real particles).', crow))
    # selected channel
    ps = products
    vflag = bool(d and any(c['products'] == ps and c.get('virtual') for c in d['channels']))
    q = M - msum(ps)
    rows = cons_rows([parent], ps, M if not vflag else M + 1e9, ('M', 'M'))[0]
    ph.append(PH('conserve', f'Korunum denetimi: {side([parent])} → {side(ps)}', f'Conservation check: {side([parent])} → {side(ps)}',
                 'Bozunum yalnız yük, baryon ve lepton sayıları korunuyorsa ve kütle yeterliyse olur.',
                 'A decay happens only if charge, baryon and lepton numbers are conserved and there is enough mass.', rows))
    n = len(ps)
    rows = [R(B('Çıkan sayısı', 'Products'), str(n)), R(B('Q = M − Σm', 'Q = M − Σm'), Eg(q))]
    if vflag:
        rows.append(R(B('Not', 'Note'), B('bir ürün sanal (kabuk dışı): en az bir W/Z kütle kabuğunun altında', 'one product is virtual (off shell): at least one W/Z is below its mass shell')))
    elif n == 2:
        a, b = ps
        p = pstar(M, mass(a), mass(b))
        for idx, i in enumerate(ps):
            E = math.sqrt(p * p + mass(i) ** 2)
            rows.append(R(B(f'{sym(i)}: E, p', f'{sym(i)}: E, p'), join(Eg(E), ', ', Eg(p))))
            rows.append(R(B(f'{sym(i)}: 4-momentum', f'{sym(i)}: four-momentum'), vec(E, (1 if idx == 0 else -1) * p, 0, 0)))
        rows.append(R(B('Σ E = M, Σ p⃗ = 0', 'Σ E = M, Σ p⃗ = 0'), B('sağlanır', 'satisfied'), True))
        rows.append(R(B('Açı', 'Angle'), B('ters yönlü (180°), yönü rastgele (izotropik)', 'back to back (180°), direction random (isotropic)')))
    elif n == 3 or n > 3:
        for i in ps[:4]:
            others = msum(ps) - mass(i)
            Emax = (M * M + mass(i) ** 2 - others ** 2) / (2 * M)
            rows.append(R(B(f'{sym(i)}: en büyük enerji', f'{sym(i)}: maximum energy'), Eg(Emax)))
        rows.append(R(B('Enerji dağılımı', 'Energy spectrum'), B('sürekli (Dalitz alanı): her ürün 0 ile bir üst sınır arasında', 'continuous (Dalitz plot): each product between 0 and an upper limit')))
    ph.append(PH('kin', 'Son durum kinematiği', 'Final-state kinematics',
                 'Durgun parçacığın momentumu 0’dır; ürünlerin momentumları toplamda sıfır olmalıdır.',
                 'A particle at rest has zero momentum; the products’ momenta must sum to zero.', rows))
    if info:
        ph.append(PH('detector', 'Dedektörde görünüm', 'In the detector', info['det']['tr'], info['det']['en'], []))
    bad = []
    ok = all(r['ok'] is not False for r in cons_rows([parent], ps, M if not vflag else M + 1e9, ('M', 'M'))[0])
    ph.append(PH('verdict', 'Sonuç', 'Verdict', 'Bozunum kuralları sağlıyor: doğa buna izin verir.' if ok else 'Bozunum bir kuralı bozuyor: doğa buna izin vermez.',
                 'The decay obeys the rules: nature allows it.' if ok else 'The decay breaks a rule: nature forbids it.', [], ok))
    return ph


# ---------------------------------------------------------------- collisions

def coupling_rows(fac):
    prod = 1.0
    rows = []
    for i, f in enumerate(fac, 1):
        prod *= FAC[f]
        rows.append(R(B(f'Köşe {i}: {FACNAME[f][0]}', f'Vertex {i}: {FACNAME[f][1]}'), fnum(FAC[f], 4)))
    rows.append(R(B('Genlik ∝ çarpım', 'Amplitude ∝ product'), fnum(prod, 4)))
    rows.append(R(B('Göreli olasılık ölçeği = genlik²', 'Relative probability scale = amplitude²'), fnum(prod ** 2, 3)))
    return rows


def collision_phases(rid, ins, outs, sqrt_s):
    c = COLL[rid]
    ph = []
    rows = initial_phase(ins, sqrt_s)
    ph.append(PH('initial', 'Başlangıç durumu', 'Initial state',
                 f'{side(ins)} ağırlık merkezi çerçevesinde karşılaşır: toplam momentum sıfırdır, tüm enerji √s olarak kullanılabilir.',
                 f'{side(ins)} meet in the centre-of-mass frame: total momentum is zero and all of √s is available.', rows))
    crow, bad = cons_rows(ins, outs, sqrt_s)
    ph.append(PH('conserve', 'Korunum denetimi', 'Conservation check',
                 'Yük, baryon ve lepton sayıları ile enerji eşiği sınanır.',
                 'Charge, baryon and lepton numbers and the energy threshold are checked.', crow, not bad))
    inter = INTER[c['inter']]
    ph.append(PH('interaction', 'Etkileşim ve aracı parçacık', 'Interaction and mediator', inter['tr'], inter['en'],
                 [R(B('Köşe sayısı', 'Number of vertices'), str(len(c['fac'])))] + coupling_rows(c['fac'])))
    if len(outs) == 1:
        o = outs[0]
        rows = [R(B('Sanal/ara durum', 'Intermediate state'), B(f'{sym(o)} (gerçek, kabuk üstü)', f'{sym(o)} (real, on shell)')),
                R(B('Ara durum kütlesi', 'Intermediate mass'), Eg(sqrt_s)),
                R(B('Ömrü Δt ≈ ħ/Γ', 'Lifetime Δt ≈ ħ/Γ'), Tm(DECAYS[o]['lifetime_s']) if o in DECAYS else B('—'))]
    else:
        rows = [R(B('Ara durum kütlesi √(q²)', 'Intermediate mass √(q²)'), Eg(sqrt_s)),
                R(B('Belirsizlik süresi Δt ≈ ħ/√s', 'Time scale Δt ≈ ħ/√s'), Tm(HBAR / sqrt_s)),
                R(B('Menzil ≈ cΔt', 'Range ≈ cΔt'), Ln(CLIGHT * HBAR / sqrt_s))]
    ph.append(PH('virtual', 'Ara durum (sanal parçacık)', 'Intermediate state (virtual particle)',
                 'Ara durum çok kısa yaşar; enerji–zaman belirsizliği bunu mümkün kılar. Kütle kabuğundan ne kadar uzaksa o kadar bastırılır.',
                 'The intermediate state lives very briefly; the energy–time uncertainty allows it. The farther from its mass shell, the more it is suppressed.', rows))
    ph.append(PH('final', 'Son durum kinematiği', 'Final-state kinematics',
                 'Enerji ve momentum korunur; çıkan parçacıkların paylaşımı kinematikten gelir.',
                 'Energy and momentum are conserved; how the outgoing particles share them follows from kinematics.',
                 final_rows(outs, sqrt_s, c.get('ang'))))
    if rid == 'ee_mumu':
        sig = ((4 * math.pi * ALPHA ** 2) / (3 * sqrt_s ** 2)) * GEV2_NB
        sigr = [R(B('Formül', 'Formula'), 'σ = 4πα² / (3 s)'), R(B('Hesap', 'Value'), join(fnum(sig, 4), ' nb')),
                R(B('Karşılaştırma', 'Comparison'), join('R = σ(hadron)/σ(μμ) ≈ 3 Σ Q_q² = ', fnum(3 * (4 / 9 * 2 + 1 / 9 * 3), 3), ' (u,c + d,s,b)'))]
        sigtxt = B(f'Saf QED hesabı: kesit enerjinin karesiyle azalır, çarpışma sıklığı olasılığın ölçüsüdür.', 'Pure QED calculation: the cross-section falls with the square of the energy; the collision rate measures probability.')
    else:
        sigr = [R(B('Mertebe', 'Order of magnitude'), c['sig'])]
        sigtxt = B('Kesit, çarpışmada bu sürecin ne sıklıkla olduğunun ölçüsüdür (1 barn = 10⁻²⁴ cm²). Aşağıdaki değer kaba bir mertebedir.',
                   'The cross-section measures how often this process happens in a collision (1 barn = 10⁻²⁴ cm²). The value below is a rough order of magnitude.')
    ph.append(PH('xsec', 'Olasılık ve tesir kesiti', 'Probability and cross-section', sigtxt['tr'], sigtxt['en'], sigr))
    ph.append(PH('detector', 'Dedektörde görünüm', 'In the detector', c['det']['tr'], c['det']['en'], []))
    ph.append(PH('verdict', 'Sonuç', 'Verdict',
                 'Süreç izinli: tüm korunum yasaları sağlanıyor.' if not bad else 'Süreç yasak.',
                 'The process is allowed: every conservation law holds.' if not bad else 'The process is forbidden.', [], not bad))
    return ph


def forbidden_phases(rid, ins, outs, sqrt_s, violates):
    f = FORB[rid]
    ph = []
    have = sqrt_s if sqrt_s is not None else msum(ins)
    ph.append(PH('initial', 'Başlangıç durumu', 'Initial state', f'Başlangıç: {side(ins)}.', f'Start: {side(ins)}.',
                 initial_phase(ins, have) if len(ins) == 2 else initial_phase(ins, have)))
    crow, bad = cons_rows(ins, outs, have, ('√s' if len(ins) > 1 else 'M', '√s' if len(ins) > 1 else 'M'))
    assert set(bad) == set(violates), (rid, bad, violates)
    ph.append(PH('conserve', 'Korunum denetimi', 'Conservation check', 'Denetim ilk kuralda takılır: kırmızı satırlar bozulan korunumlardır.',
                 'The check stops at the first rule: the red rows are the broken conservation laws.', crow, False))
    diff = []
    for lid, key, div in LAWS:
        a = sum(SP[i][key] for i in ins); b = sum(SP[i][key] for i in outs)
        if a != b: diff.append(R(B(I18N['tr']['law_' + lid], I18N['en']['law_' + lid]), join('eksik/fazla: ', frac(b - a, div)) if False else B(f'çıkış − giriş = {frac(b - a, div)}', f'out − in = {frac(b - a, div)}')))
    if 'E' in bad: diff.append(R(B('Enerji açığı', 'Energy shortfall'), Eg(msum(outs) - have)))
    ph.append(PH('why', 'Neden yasak?', 'Why is it forbidden?', f['why']['tr'], f['why']['en'], diff))
    ph.append(PH('detector', 'Doğa ne yapıyor?', 'What does nature do?', f['det']['tr'], f['det']['en'], []))
    ph.append(PH('verdict', 'Sonuç', 'Verdict', 'Süreç yasak: simülasyon burada durur.', 'The process is forbidden: the simulation stops here.', [], False))
    return ph


# ---------------------------------------------------------------- feynman diagrams

FEY = {
    'ee_mumu': dict(ins=['e-', 'e+'], outs=['mu-', 'mu+'], sqrt_s=10.0, fac=['em', 'em'], inter='em',
        steps=[('v', ['e-', 'e+'], ['gamma'], 'em', B('Elektron ve pozitron buluşur ve yok olur; yükleri toplanıp 0 olur ve tek bir sanal foton çıkar.', 'The electron and positron meet and annihilate; their charges add to 0 and a single virtual photon emerges.')),
               ('p', 's', 'γ*/Z', B('Sanal foton ya da Z', 'Virtual photon or Z')),
               ('v', ['gamma'], ['mu-', 'mu+'], 'em', B('Sanal foton bir müon–karşıt müon çiftine dönüşür; ikinci kez aynı kuplaj çarpılır.', 'The virtual photon turns into a muon–antimuon pair; the same coupling is multiplied a second time.'))],
        det=COLL['ee_mumu']['det'], sig=None, mx=mass('Z')),
    'moller': dict(ins=['e-', 'e-'], outs=['e-', 'e-'], sqrt_s=1.0, fac=['em', 'em'], inter='em',
        steps=[('v', ['e-'], ['e-', 'gamma'], 'em', B('Birinci elektron bir sanal foton yayar ve yön/enerji değiştirir.', 'The first electron emits a virtual photon and changes direction and energy.')),
               ('p', 't', 'γ*', B('Sanal foton (t-kanalı: momentum aktarımı)', 'Virtual photon (t-channel: momentum transfer)')),
               ('v', ['e-', 'gamma'], ['e-'], 'em', B('İkinci elektron bu fotonu soğurur ve itilir.', 'The second electron absorbs this photon and is pushed away.'))],
        det=B('İki elektron izi, saçılma açısına göre zıt bükülmeden ters yönlü uzaklaşır; Møller saçılması elektron demeti polarizasyonunu ölçmek için kullanılır.', 'Two electron tracks leaving at an angle; Møller scattering is used to measure electron-beam polarisation.'),
        sig=B('σ ≈ 4πα²/s mertebesi; 1 GeV’de ~ 0,1 μb × (açı fonksiyonu); Coulomb itmesi.', 'σ of order 4πα²/s; ~0.1 μb × (angle function) at 1 GeV; Coulomb repulsion.'), mx=0.0),
    'compton': dict(ins=['e-', 'gamma'], outs=['e-', 'gamma'], sqrt_s=0.002, fac=['em', 'em'], inter='em',
        steps=[('v', ['e-', 'gamma'], ['e-'], 'em', B('Elektron fotonu soğurur: sanal (kabuk dışı) bir elektron olur.', 'The electron absorbs the photon and becomes a virtual (off-shell) electron.')),
               ('p', 's', 'e⁻*', B('Sanal elektron (s-kanalı)', 'Virtual electron (s-channel)')),
               ('v', ['e-'], ['e-', 'gamma'], 'em', B('Sanal elektron yeni bir foton yayar; foton enerjisinin bir kısmını kaybeder.', 'The virtual electron emits a new photon; the photon has lost part of its energy.'))],
        det=B('Saçılan foton ve geri tepen elektron; foton dalga boyu Δλ = h/(m_e c)(1−cosθ) kadar uzar.', 'A scattered photon and a recoiling electron; the photon wavelength grows by Δλ = h/(m_e c)(1−cosθ).'),
        sig=B('Düşük enerjide Thomson: σ_T = 6,65×10⁻²⁵ cm²; yüksek enerjide Klein–Nishina ile azalır.', 'At low energy Thomson: σ_T = 6.65×10⁻²⁵ cm²; at high energy it falls (Klein–Nishina).'), mx=mass('e-')),
    'beta_minus': dict(ins=['d'], outs=['u', 'e-', 'anti_nu_e'], sqrt_s=None, fac=['weak', 'weak'], inter='weak', extra=[('V_ud', 0.974)],
        steps=[('v', ['d'], ['u', 'W-'], 'weak', B('Aşağı kuark yukarı kuarka dönüşür ve bir sanal W⁻ yayar; yük −1/3 → +2/3 + (−1).', 'A down quark turns into an up quark and emits a virtual W⁻; charge −1/3 → +2/3 + (−1).')),
               ('p', 'w', 'W⁻', B('Sanal W⁻', 'Virtual W⁻')),
               ('v', ['W-'], ['e-', 'anti_nu_e'], 'weak', B('W⁻ bir elektron ve elektron karşıt nötrinoya bozunur.', 'The W⁻ decays into an electron and an electron antineutrino.'))],
        det=COLL and DEC['n']['det'], sig=B('Nötron ömrü 878 s; etkin güç G_F ve V_ud ile belirlenir.', 'The neutron lifetime of 878 s is set by G_F and V_ud.'), mx=mass('W+')),
    'drell_yan': dict(ins=['u', 'anti_u'], outs=['mu-', 'mu+'], sqrt_s=91.2, fac=['z', 'z'], inter='weak',
        steps=[('v', ['u', 'anti_u'], ['Z'], 'z', B('Bir kuark ve karşıt kuark yok olur; yük 0, renk beyaz ve Z (ya da γ*) oluşur.', 'A quark and an antiquark annihilate; charge 0, colour white, and a Z (or γ*) forms.')),
               ('p', 's', 'Z/γ*', B('Z / sanal foton', 'Z / virtual photon')),
               ('v', ['Z'], ['mu-', 'mu+'], 'z', B('Z bir müon çiftine bozunur.', 'The Z decays into a muon pair.'))],
        det=COLL['drell_yan']['det'], sig=COLL['drell_yan']['sig'], mx=mass('Z')),
    'gg_higgs': dict(ins=['g', 'g'], outs=['H'], sqrt_s=125.2, fac=['strong', 'strong', 'yuk'], inter='higgs',
        steps=[('v', ['g', 't'], ['t'], 'strong', B('Birinci gluon, sanal bir top kuarkına bağlanır (gluonlar kütlesizdir, Higgs’e doğrudan bağlanamaz).', 'The first gluon couples to a virtual top quark (gluons are massless and cannot couple to the Higgs directly).')),
               ('p', 'l', 't', B('Top döngüsü: bir üçgen halkada dolaşan sanal top kuarkları', 'Top loop: virtual top quarks circling a triangle')),
               ('v', ['g', 't'], ['t'], 'strong', B('İkinci gluon aynı döngüye bağlanır.', 'The second gluon attaches to the same loop.')),
               ('v', ['t'], ['t', 'H'], 'yuk', B('Döngü bir Higgs yayar; bağlaşım top kütlesiyle orantılıdır (y_t ≈ 1).', 'The loop emits a Higgs; the coupling is proportional to the top mass (y_t ≈ 1).'))],
        det=COLL['gg_higgs']['det'], sig=COLL['gg_higgs']['sig'], mx=mass('t')),
    'three_jet': dict(ins=['e-', 'e+'], outs=['u', 'anti_u', 'g'], sqrt_s=91.2, fac=['em', 'em', 'strong'], inter='strong', facq=[None, 2 / 3, None],
        steps=[('v', ['e-', 'e+'], ['gamma'], 'em', B('e⁺e⁻ yok olur ve sanal foton (burada Z ile karışmış) doğar.', 'e⁺e⁻ annihilate and a virtual photon (mixed with the Z here) forms.')),
               ('p', 's', 'γ*', B('Sanal foton', 'Virtual photon')),
               ('v', ['gamma'], ['u', 'anti_u'], 'em', B('Foton bir kuark–karşıt kuark çiftine dönüşür (yük Q_u = +2/3 ile çarpılır).', 'The photon becomes a quark–antiquark pair (multiplied by the charge Q_u = +2/3).')),
               ('v', ['u'], ['u', 'g'], 'strong', B('Kuarklardan biri bir gluon yayar; üç jet oluşur: q, q̄ ve g (PETRA 1979).', 'One quark radiates a gluon; three jets form: q, q̄ and g (PETRA 1979).'))],
        det=B('Düzlemde üç jet; üçüncü jet gluon kanıtıdır. Jet açıları ve enerjileri 3-cisim kinematiğiyle bağlıdır.', 'Three jets in a plane; the third is evidence for the gluon. Jet angles and energies are tied by three-body kinematics.'),
        sig=B('Üç jetli olay oranı ≈ α_s/π ≈ %4 (iki jete göre).', 'The three-jet rate ≈ α_s/π ≈ 4% (relative to two jets).'), mx=0.0),
}


def feynman_phases(fid):
    F = FEY[fid]
    ph = []
    ins, outs = F['ins'], F['outs']
    sqrt_s = F['sqrt_s']
    if sqrt_s is not None:
        ph.append(PH('initial', 'Gelen parçacıklar', 'Incoming particles', 'Diyagramın solu: kabuk üstü, gerçek parçacıklar.', 'The left of the diagram: real, on-shell particles.', initial_phase(ins, sqrt_s)))
    else:
        ph.append(PH('initial', 'Gelen parçacık', 'Incoming particle', 'Serbest nötronun içindeki bir aşağı kuark.', 'A down quark inside a free neutron.',
                     [R(B('d kuark kütlesi (akım)', 'd quark mass (current)'), Eg(mass('d'))), R(B('Nötron kütlesi', 'Neutron mass'), Eg(mass('n'))), R(B('Bozunum Q değeri', 'Decay Q value'), Eg(mass('n') - mass('p') - mass('e-')))]))
    prod = 1.0
    nvtx = 0
    allv_ok = True
    for st in F['steps']:
        if st[0] == 'v':
            nvtx += 1
            _, vi, vo, fk, txt = st
            fac = FAC[fk]
            if F.get('extra') and nvtx == 1: fac *= F['extra'][0][1]
            if F.get('facq') and F['facq'][nvtx - 1]: fac *= F['facq'][nvtx - 1]
            prod *= fac
            rows = []
            vrows, bad = [], []
            for lid, key, div in LAWS:
                a = sum(SP[i][key] for i in vi); b = sum(SP[i][key] for i in vo)
                if a != b: bad.append(lid)
                if lid in ('Q', 'B') or a != 0 or b != 0:
                    vrows.append(R(B(I18N['tr']['law_' + lid], I18N['en']['law_' + lid]), f'{frac(a, div)} → {frac(b, div)}', a == b))
            allv_ok = allv_ok and not bad
            rows += [R(B('Giren', 'In'), side(vi)), R(B('Çıkan', 'Out'), side(vo))] + vrows
            rows.append(R(B(f'Köşe çarpanı {FACNAME[fk][0]}', f'Vertex factor {FACNAME[fk][1]}'), fnum(fac, 4)))
            rows.append(R(B('Şu ana kadar genlik', 'Amplitude so far'), fnum(prod, 4)))
            ph.append(PH(f'v{nvtx}', f'Köşe {nvtx}', f'Vertex {nvtx}', txt['tr'], txt['en'], rows, not bad))
        else:
            _, kind, lab, txt = st
            rows = []
            if kind == 's':
                rows += [R('q² = s', join(fnum(sqrt_s ** 2, 4), ' GeV²')), R(B('Sanal kütle √q²', 'Virtual mass √q²'), Eg(sqrt_s))]
                if F['mx'] > 0:
                    rows.append(R(B('En yakın gerçek kütle', 'Nearest real mass'), Eg(F['mx'])))
                    rows.append(R(B('Kabuktan uzaklık √q² − M', 'Off-shell distance √q² − M'), Eg(sqrt_s - F['mx'])))
                rows.append(R(B('Yaşam süresi Δt ≈ ħ/√q²', 'Lifetime Δt ≈ ħ/√q²'), Tm(HBAR / sqrt_s)))
            elif kind == 't':
                t = -sqrt_s ** 2 / 2
                rows += [R(B('q² = t (θ=90°)', 'q² = t (θ=90°)'), join(fnum(t, 4), ' GeV²')), R(B('Momentum aktarımı √|t|', 'Momentum transfer √|t|'), Eg(math.sqrt(-t))),
                         R(B('Yaşam süresi Δt ≈ ħ/√|t|', 'Lifetime Δt ≈ ħ/√|t|'), Tm(HBAR / math.sqrt(-t))), R(B('Menzil', 'Range'), Ln(CLIGHT * HBAR / math.sqrt(-t)))]
            elif kind == 'w':
                Qv = mass('n') - mass('p') - mass('e-')
                rows += [R(B('En büyük q² (nötron)', 'Maximum q² (neutron)'), join(fnum(Qv ** 2, 3), ' GeV²')), R(B('M_W²', 'M_W²'), join(fnum(mass('W+') ** 2, 4), ' GeV²')),
                         R(B('Bastırma q²/M_W²', 'Suppression q²/M_W²'), fnum(Qv ** 2 / mass('W+') ** 2, 3)),
                         R(B('Etkin güç G_F/√2 = g²/(8 M_W²)', 'Effective strength G_F/√2 = g²/(8 M_W²)'), join(fnum(FAC['weak'] ** 2 / (8 * mass('W+') ** 2), 4), ' GeV⁻²')),
                         R(B('Menzil ħ/(M_W c)', 'Range ħ/(M_W c)'), Ln(CLIGHT * HBAR / mass('W+')))]
            elif kind == 'l':
                rows += [R(B('Döngüdeki parçacık', 'Loop particle'), 't (sanal)'), R(B('Top kütlesi', 'Top mass'), Eg(mass('t'))), R(B('Higgs kütlesi', 'Higgs mass'), Eg(mass('H'))),
                         R(B('Eşik 2 m_t', 'Threshold 2 m_t'), Eg(2 * mass('t'))), R(B('Higgs top çiftine bozunabilir mi?', 'Can the Higgs decay to a top pair?'), B('hayır: yalnız sanal', 'no: only virtually'), False)]
            ph.append(PH('p' + kind, f'Ara durum: {lab}', f'Intermediate state: {lab}', txt['tr'], txt['en'], rows))
    ph.append(PH('amp', 'Genlik ve olasılık', 'Amplitude and probability',
                 'Her köşenin çarpanı çarpılır; olasılık genliğin karesidir. Köşe sayısı arttıkça süreç nadirleşir.',
                 'The factor of every vertex is multiplied; probability is the square of the amplitude. The more vertices, the rarer the process.',
                 [R(B('Köşe sayısı', 'Vertices'), str(nvtx)), R(B('Genlik ∝', 'Amplitude ∝'), fnum(prod, 4)), R(B('Göreli olasılık ölçeği (genlik²)', 'Relative probability scale (amplitude²)'), fnum(prod ** 2, 3))]
                 + ([R(B('Tesir kesiti', 'Cross-section'), B(*[ ((F['sig'] or COLL['ee_mumu'].get('sig')) or B('', ''))[l] for l in ('tr', 'en')]))] if F['sig'] else
                    [R(B('Tesir kesiti', 'Cross-section'), join(fnum(((4 * math.pi * ALPHA ** 2) / (3 * sqrt_s ** 2)) * GEV2_NB, 4), ' nb (σ = 4πα²/3s)'))])))
    if sqrt_s is not None and len(outs) >= 1:
        ph.append(PH('final', 'Giden parçacıklar', 'Outgoing particles', 'Diyagramın sağı: kabuk üstü gerçek parçacıklar; enerji ve momentum korunur.',
                     'The right of the diagram: real on-shell particles; energy and momentum are conserved.', final_rows(outs, sqrt_s)))
    else:
        Qv = mass('n') - mass('p') - mass('e-')
        ph.append(PH('final', 'Giden parçacıklar', 'Outgoing particles', 'Serbest nötron protona, elektrona ve karşıt nötrinoya dönüşmüştür.', 'The free neutron has become a proton, an electron and an antineutrino.',
                     [R(B('Elektron en büyük kinetik enerji', 'Electron maximum kinetic energy'), Eg(Qv)), R(B('Proton geri tepme (en çok)', 'Proton recoil (max)'), Eg(Qv ** 2 / (2 * mass('p')))),
                      R(B('Nötrino enerjisi', 'Neutrino energy'), B('0 … 0,782 MeV (eksik enerji)', '0 … 0.782 MeV (missing energy)'))]))
    ph.append(PH('detector', 'Dedektörde görünüm', 'In the detector', F['det']['tr'], F['det']['en'], []))
    ph.append(PH('verdict', 'Sonuç', 'Verdict', 'Her köşede yük, baryon ve lepton sayısı korunuyor.' if allv_ok else 'Bir köşe bir kuralı bozuyor.',
                 'Charge, baryon and lepton number are conserved at every vertex.' if allv_ok else 'A vertex breaks a rule.', [], allv_ok))
    return ph


# ---------------------------------------------------------------- assemble

def build():
    procs = []
    byid = {f['id']: f for f in FEYN}
    for f in FEYN:
        procs.append({'key': 'feynman:' + f['id'], 'kind': 'feynman', 'id': f['id'], 'title': f['title'], 'eq': B(f['eq'], f['eq_en']), 'phases': feynman_phases(f['id'])})
    for r in REACTIONS:
        rid = r['id']
        if r['kind'] == 'decay':
            ph = decay_phases(r['in'][0], r['out'])
        elif r['kind'] == 'forbidden':
            ph = forbidden_phases(rid, r['in'], r['out'], r.get('sqrt_s'), r.get('violates', []))
        else:
            ph = collision_phases(rid, r['in'], r['out'], r['sqrt_s'])
        procs.append({'key': 'reaction:' + rid, 'kind': 'reaction', 'id': rid, 'title': r['title'], 'eq': B(side(r['in']) + ' → ' + side(r['out'])), 'phases': ph})
    for pid, d in DECAYS.items():
        best = max(d['channels'], key=lambda c: c['br'])
        sp = SP[pid]
        procs.append({'key': 'decay:' + pid, 'kind': 'decay', 'id': pid,
                      'title': {'tr': sp['name']['tr'] + ' bozunması', 'en': sp['name']['en'] + ' decay'},
                      'eq': B(sym(pid) + ' → ' + side(best['products'])), 'phases': decay_phases(pid, best['products'])})
    return {'version': 1, 'processes': procs}


if __name__ == '__main__':
    out = build()
    with open(J('data', 'phases.json'), 'w', encoding='utf-8', newline='\n') as f:
        json.dump(out, f, ensure_ascii=False, indent=1)
        f.write('\n')
    n = sum(len(p['phases']) for p in out['processes'])
    print(f"phases.json: {len(out['processes'])} processes, {n} phases")
