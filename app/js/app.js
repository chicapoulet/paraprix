'use strict';
/* Paraprix : navigation, écrans, alertes et comparateur. */

const $ = (s, r = document) => r.querySelector(s);
const $$ = (s, r = document) => [...r.querySelectorAll(s)];
const esc = (s) => String(s ?? '').replace(/[&<>"']/g, (c) => ({ '&': '&amp;', '<': '&lt;', '>': '&gt;', '"': '&quot;', "'": '&#39;' }[c]));
const ic = (id, cls = '') => `<svg class="ic ${cls}" aria-hidden="true"><use href="#i-${id}"/></svg>`;
const wait = (ms) => new Promise((r) => setTimeout(r, ms));
const REDUCE = matchMedia('(prefers-reduced-motion: reduce)').matches;
const play = (el, frames, ms = 400, fill = 'none') => (REDUCE || !el ? Promise.resolve()
  : el.animate(frames, { duration: ms, easing: 'cubic-bezier(.22,.8,.25,1)', fill }).finished.catch(() => {}));

const view = $('#view'), overlay = $('#overlay'), themeMeta = $('meta[name="theme-color"]');
const ALERT_DELAY = 5000;
const N_OFFERS = INSURERS.length * TIERS.length;
const N_CONSEILS = CONSEILS_INONDATION.flatMap((s) => s.items).length;
const NIVEAUX = { ssol: 'Sous-sol / semi-enterré', rdc: 'Rez-de-chaussée', etage: '1er étage ou plus' };
const LIGHT_SCREENS = ['splash', 'welcome', 'analyzing'];

const S = { screen: null, user: null, profile: null, draft: {}, tab: 'home', sort: 'reco', alert: false, alertAt: null, alertPending: false, checks: new Set() };
let current = null;

/* ---------- Comptes : seuls l'e-mail et le mot de passe haché sont enregistrés ---------- */
const ACCOUNTS_KEY = 'paraprix.comptes', SESSION_KEY = 'paraprix.session';
const sessionProfiles = {}; // profils des comptes créés : en mémoire seulement, jamais écrits sur le disque
const loadAccounts = () => { try { return JSON.parse(localStorage.getItem(ACCOUNTS_KEY)) || {}; } catch { return {}; } };
const saveAccounts = (a) => localStorage.setItem(ACCOUNTS_KEY, JSON.stringify(a));
async function hashPwd(email, pwd) {
  const buf = await crypto.subtle.digest('SHA-256', new TextEncoder().encode(`paraprix:${email}:${pwd}`));
  return [...new Uint8Array(buf)].map((b) => b.toString(16).padStart(2, '0')).join('');
}
function startSession(email) {
  S.user = { email };
  localStorage.setItem(SESSION_KEY, email); // reconnexion automatique au prochain lancement
}
const profileFor = (email) => {
  const demo = DEMO_ACCOUNTS.find((d) => d.email === email);
  return demo ? structuredClone(demo.profile) : sessionProfiles[email] || null;
};
async function seedDemo() {
  const acc = loadAccounts();
  for (const d of DEMO_ACCOUNTS) acc[d.email] = await hashPwd(d.email, d.password);
  saveAccounts(acc);
}

/* ---------- Petits morceaux d'interface ---------- */
const logo = (size) => `<div class="logo logo-${size}">${ic('umbrella')}</div>`;
const insBadge = (ins, cls = '') => `<span class="ins-badge ${cls}" style="background:${ins.color}" aria-hidden="true">${ins.name[0]}</span>`;
const steps = (n) => `<div class="steps" role="img" aria-label="Étape ${n} sur 3">${[1, 2, 3].map((i) => `<i class="${i < n ? 'on' : i === n ? 'on now' : ''}"></i>`).join('')}</div>`;
const topbar = (back, middle = '') => `<header class="topbar"><button class="icon-btn" data-back="${back}" aria-label="Retour">${ic('chev-left')}</button>${middle}</header>`;
const field = (id, label, attrs) => `<div class="field"><label for="${id}">${label}</label><input class="input" id="${id}" ${attrs}></div>`;
const seg = (name, label, options, value) => `<div class="field"><span class="field-label" id="lb-${name}">${label}</span><div class="seg" role="radiogroup" aria-labelledby="lb-${name}">${options.map(([v, l]) => `<label><input type="radio" name="${name}" value="${v}" ${v === value ? 'checked' : ''}><span>${l}</span></label>`).join('')}</div></div>`;
const initials = (p) => (p.prenom[0] + (p.nom[0] || '')).toUpperCase();
const greeting = () => (new Date().getHours() < 18 ? 'Bonjour' : 'Bonsoir');
const crueText = () => (S.profile.riviere ? `Crue de ${S.profile.riviere}` : "Crue des cours d'eau proches");
const statutText = (p) => (p.statut === 'locataire' ? 'Locataire' : p.type === 'appartement' ? 'Propriétaire en copropriété' : 'Propriétaire');
const capitalize = (s) => s.charAt(0).toUpperCase() + s.slice(1);

const GARANTIES = [
  ['Catastrophe naturelle (arrêté CatNat)', () => true, () => 'Inclus'],
  ['Inondation sans arrêté CatNat', (g) => g.horsCatnat, (g) => (g.horsCatnat ? 'Couvert' : 'Non couvert')],
  ['Frais de relogement', (g) => g.relogement > 0, (g) => (g.relogement ? `${g.relogement} mois` : 'Non couvert')],
  ['Plafond mobilier', (g) => g.mobilier >= 30000, (g) => eur(g.mobilier, 0)],
  ['Remboursement à neuf', (g) => g.neuf, (g) => (g.neuf ? 'Oui' : 'Vétusté déduite')],
  ['Cave, sous-sol et garage', (g) => g.sousSol, (g) => (g.sousSol ? 'Couvert' : 'Non couvert')],
  ['Pompage et nettoyage', (g) => g.pompage, (g) => (g.pompage ? 'Couvert' : 'Non couvert')],
  ['Assistance 24 h/24', (g) => g.assistance, (g) => (g.assistance ? 'Oui' : 'Heures de bureau')],
];

const HERO = `<svg viewBox="0 0 260 220" aria-hidden="true">
  <circle cx="130" cy="112" r="100" fill="#fff" opacity=".06"/><circle cx="130" cy="112" r="70" fill="#fff" opacity=".07"/>
  <g stroke="#9BE7DF" stroke-width="3" stroke-linecap="round">
    <path class="drop-fall" d="M44 40v10"/><path class="drop-fall" style="animation-delay:.5s" d="M70 14v10"/>
    <path class="drop-fall" style="animation-delay:1.1s" d="M200 22v10"/><path class="drop-fall" style="animation-delay:.8s" d="M224 60v10"/>
    <path class="drop-fall" style="animation-delay:.3s" d="M30 96v10"/><path class="drop-fall" style="animation-delay:1.3s" d="M232 104v10"/>
  </g>
  <path d="M130 44v-8" stroke="#fff" stroke-width="5" stroke-linecap="round"/>
  <path d="M66 108a64 64 0 0 1 128 0q-12.8-10-25.6 0q-12.8-10-25.6 0q-12.8-10-25.6 0q-12.8-10-25.6 0q-12.8-10-25.6 0z" fill="#fff"/>
  <path d="M100 174v-38l30-22 30 22v38z" fill="#fff" opacity=".95"/>
  <rect x="122" y="150" width="16" height="24" rx="2" fill="#0B7A75"/>
  <rect x="106" y="140" width="11" height="11" rx="2" fill="#0B7A75" opacity=".45"/><rect x="143" y="140" width="11" height="11" rx="2" fill="#0B7A75" opacity=".45"/>
  <g class="wave-move" fill="none" stroke="#6FD8CD" stroke-width="5" stroke-linecap="round">
    <path d="M10 180c13 0 13-7 26-7s13 7 26 7 13-7 26-7 13 7 26 7 13-7 26-7 13 7 26 7 13-7 26-7 13 7 26 7 13-7 26-7 13 7 26 7"/>
    <path d="M24 198c13 0 13-7 26-7s13 7 26 7 13-7 26-7 13 7 26 7 13-7 26-7 13 7 26 7 13-7 26-7 13 7 26 7" opacity=".5"/>
  </g>
</svg>`;

const MAP = `<svg viewBox="0 0 360 128" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
  <rect width="360" height="128" fill="#E9EEF2"/>
  <g fill="#DDE4EA"><rect x="8" y="6" width="80" height="28" rx="4"/><rect x="104" y="6" width="96" height="28" rx="4"/><rect x="214" y="6" width="80" height="28" rx="4"/><rect x="308" y="6" width="48" height="28" rx="4"/>
  <rect x="8" y="108" width="80" height="20" rx="4"/><rect x="214" y="108" width="80" height="20" rx="4"/></g>
  <path d="M0 40h360M0 102h360M96 0v128M206 0v128M300 0v128" stroke="#fff" stroke-width="9"/>
  <path d="M0 52C70 42 110 96 190 86S310 40 360 54V128H0Z" fill="#2E7DD6" opacity=".16"/>
  <path d="M0 70C70 60 110 112 190 102S310 58 360 72" stroke="#8DB9E8" stroke-width="12" fill="none"/>
  <circle class="pin-pulse" cx="160" cy="74" r="9" fill="#D63B3B" opacity=".45"/>
  <path d="M160 82s-11-9.6-11-18a11 11 0 0 1 22 0c0 8.4-11 18-11 18z" fill="#D63B3B"/><circle cx="160" cy="64" r="4" fill="#fff"/>
</svg>`;

/* ---------- Écrans ---------- */
const SCREENS = {
  splash: () => `<div class="splash">${logo('xl')}<div class="wordmark">Paraprix</div><p>Protégé, au juste prix.</p></div>`,

  welcome: () => `<div class="welcome">
    <div class="welcome-art">${HERO}</div>
    <div class="stagger">
      <h1 tabindex="-1">Votre logement protégé, au juste prix.</h1>
      <p>Paraprix surveille les risques climatiques autour de chez vous, analyse votre contrat et trouve la meilleure couverture.</p>
      <ul class="feat">
        <li>${ic('bell')}Alertes climatiques autour de chez vous</li>
        <li>${ic('shield')}Analyse de votre contrat d'assurance</li>
        <li>${ic('chart')}${N_OFFERS} offres comparées pour votre adresse</li>
      </ul>
      <div><button class="btn btn-light btn-block" data-go="signup1">Créer mon compte</button>
      <button class="btn btn-outline btn-block" data-go="login">J'ai déjà un compte</button></div>
    </div>
  </div>`,

  login: () => `${topbar('welcome')}
  <div class="scroll pad stagger">
    <h1 tabindex="-1" class="title">Bon retour parmi nous</h1>
    <p class="sub">Connectez-vous pour retrouver vos alertes et vos offres.</p>
    <form data-form="login" novalidate>
      ${field('l-email', 'Adresse e-mail', 'name="email" type="email" autocomplete="email" required')}
      ${field('l-pwd', 'Mot de passe', 'name="pwd" type="password" autocomplete="current-password" required')}
      <p class="form-error" role="alert"></p>
      <button class="btn btn-primary btn-block">Se connecter</button>
    </form>
    <p class="center muted small mt-lg">Pas encore de compte ? <button type="button" class="link" data-go="signup1">Créer un compte</button></p>
  </div>`,

  signup1: () => { const d = S.draft; return `${topbar('welcome', steps(1))}
  <div class="scroll pad stagger">
    <p class="eyebrow">Étape 1 sur 3</p>
    <h1 tabindex="-1" class="title">Créons votre compte</h1>
    <p class="sub">Quelques informations pour personnaliser votre espace.</p>
    <form data-form="signup1" novalidate>
      <div class="row">${field('s-prenom', 'Prénom', `name="prenom" autocomplete="given-name" value="${esc(d.prenom)}" required`)}${field('s-nom', 'Nom', `name="nom" autocomplete="family-name" value="${esc(d.nom)}" required`)}</div>
      ${field('s-email', 'Adresse e-mail', `name="email" type="email" autocomplete="email" value="${esc(d.email)}" required`)}
      ${field('s-pwd', 'Mot de passe (4 caractères minimum)', 'name="pwd" type="password" autocomplete="new-password" required')}
      <p class="form-error" role="alert"></p>
      <button class="btn btn-primary btn-block">Continuer</button>
    </form>
  </div>`; },

  signup2: () => { const d = S.draft; return `${topbar(d.relogin ? 'login' : 'signup1', steps(2))}
  <div class="scroll pad stagger">
    <p class="eyebrow">Étape 2 sur 3</p>
    <h1 tabindex="-1" class="title">Votre lieu de vie</h1>
    <p class="sub">Paraprix adapte vos alertes et vos offres aux risques de votre adresse.</p>
    ${d.relogin ? `<div class="notice">${ic('info')}<span>Confirmez votre logement pour retrouver des alertes adaptées à votre adresse.</span></div>` : ''}
    <form data-form="signup2" novalidate>
      ${field('s-adr', 'Adresse', `name="adresse" autocomplete="street-address" placeholder="12 rue de la République" value="${esc(d.adresse)}" required`)}
      <div class="row">
        <div class="w-35">${field('s-cp', 'Code postal', `name="cp" inputmode="numeric" maxlength="5" autocomplete="postal-code" value="${esc(d.cp)}" required`)}</div>
        ${field('s-ville', 'Ville', `name="ville" autocomplete="address-level2" value="${esc(d.ville)}" required`)}
      </div>
      ${seg('type', 'Type de logement', [['appartement', 'Appartement'], ['maison', 'Maison']], d.type || 'appartement')}
      <div class="row">
        <div class="field"><label for="s-niveau">Niveau du logement</label><select class="input" id="s-niveau" name="niveau">${Object.entries(NIVEAUX).map(([v, l]) => `<option value="${v}" ${v === (d.niveau || 'rdc') ? 'selected' : ''}>${l}</option>`).join('')}</select></div>
        <div class="w-35">${field('s-surf', 'Surface (m²)', `name="surface" type="number" inputmode="numeric" min="9" max="1000" value="${esc(d.surface ?? 60)}" required`)}</div>
      </div>
      ${seg('statut', 'Vous êtes', [['proprietaire', 'Propriétaire'], ['locataire', 'Locataire']], d.statut || 'proprietaire')}
      <label class="switch-row"><span>Cave, garage ou sous-sol<small>Les pièces les plus exposées en cas de crue</small></span><input type="checkbox" class="switch" name="cave" ${d.cave ? 'checked' : ''}></label>
      <p class="form-error" role="alert"></p>
      <button class="btn btn-primary btn-block">Continuer</button>
    </form>
  </div>`; },

  signup3: () => `${topbar('signup2', steps(3))}
  <div class="scroll pad stagger">
    <p class="eyebrow">Étape 3 sur 3</p>
    <h1 tabindex="-1" class="title">Votre contrat habitation</h1>
    <p class="sub">Nous l'analysons pour vérifier votre couverture face aux risques de votre adresse.</p>
    <div>
      <label class="upload"><input type="file" accept=".pdf,image/*" data-change="importContract"><span class="upload-ic">${ic('upload')}</span><span class="grow"><strong>Importer mon contrat</strong><small>PDF ou photo de vos conditions particulières</small></span></label>
      <div class="import-status" aria-live="polite"></div>
    </div>
    <div class="divider">ou renseignez-le</div>
    <form data-form="signup3" novalidate>
      <div class="field"><label for="s-ins">Assureur actuel</label><select class="input" id="s-ins" name="insurer">${INSURERS.map((i) => `<option value="${i.id}">${esc(i.name)}</option>`).join('')}</select></div>
      ${seg('tier', 'Formule', TIERS.map((t) => [t.id, t.label]), 'essentiel')}
      ${field('s-prix', 'Cotisation mensuelle (facultatif)', 'name="prix" inputmode="decimal" placeholder="ex. 24,90 €"')}
      <p class="form-error" role="alert"></p>
      <button class="btn btn-primary btn-block">Analyser mon logement</button>
    </form>
  </div>`,

  analyzing: () => { const p = S.profile; return `<div class="analyzing">
    <div class="radar"><span>${ic('pin')}</span></div>
    <h1 tabindex="-1" class="title">Adaptation à votre lieu de vie</h1>
    <p class="sub">${esc(p.adresse)}, ${esc(p.cp)} ${esc(p.ville)}</p>
    <ol class="steps-list">${['Localisation de votre logement', 'Analyse des zones inondables (PPRI)', 'Historique des catastrophes naturelles', 'Calcul de votre exposition aux risques', `Comparaison de ${N_OFFERS} offres d'assurance`]
      .map((t) => `<li><span class="st">${ic('check')}</span>${t}</li>`).join('')}</ol>
  </div>`; },

  main: () => `<div class="main-content" id="tab"></div>
  <nav class="tabbar" aria-label="Navigation principale">${[['home', 'Accueil', 'home'], ['alerts', 'Alertes', 'bell'], ['contract', 'Contrat', 'file'], ['compare', 'Comparer', 'chart'], ['profile', 'Profil', 'user']]
    .map(([id, label, icon]) => `<button class="tab" data-tab="${id}">${ic(icon)}<span>${label}</span>${id === 'alerts' ? '<i class="dot" hidden></i>' : ''}</button>`).join('')}</nav>`,
};

const ENTER = {
  async splash() {
    await wait(1700);
    if (S.screen !== 'splash') return;
    if (!S.user) return go('welcome', 'fade');
    if (S.profile) return go('main', 'fade');
    S.draft = { email: S.user.email, relogin: true };
    go('signup2', 'fade');
  },
  async analyzing(el) {
    for (const li of $$('li', el)) { li.classList.add('doing'); await wait(REDUCE ? 50 : 650); li.classList.replace('doing', 'done'); }
    await wait(450);
    if (!el.isConnected) return;
    S.tab = 'home';
    go('main', 'fade');
    toast(`Votre espace est adapté à ${S.profile.ville}`);
  },
  main() { renderTab(); openPendingAlert(); },
};

/* ---------- Navigation avec transitions ---------- */
function go(name, dir = 'push') {
  const el = document.createElement('section');
  el.className = `screen screen-${name}`;
  el.innerHTML = SCREENS[name]();
  const old = current;
  current = el;
  S.screen = name;
  view.append(el);
  syncLayers();
  const fade = dir === 'fade', back = dir === 'back';
  if (old) {
    old.style.pointerEvents = 'none';
    if (back) old.style.zIndex = 1;
    const out = fade ? [{ opacity: 1 }, { opacity: 0 }] : [{ transform: 'none', opacity: 1 }, { transform: `translateX(${back ? '100%' : '-30%'})`, opacity: back ? 1 : 0.6 }];
    play(old, out, 420, 'forwards').then(() => old.remove());
  }
  play(el, fade ? [{ opacity: 0, transform: 'scale(1.03)' }, { opacity: 1, transform: 'none' }]
    : [{ transform: `translateX(${back ? '-30%' : '100%'})`, opacity: back ? 0.6 : 1 }, { transform: 'none', opacity: 1 }], fade ? 520 : 420);
  ENTER[name]?.(el);
  $('h1', el)?.focus({ preventScroll: true });
}

// Couleur de la barre d'état du téléphone ; l'écran du dessous ne reçoit plus le focus quand une fenêtre est ouverte.
function syncLayers() {
  themeMeta.content = $('.alert-screen:not(.closing)') ? '#B42323' : LIGHT_SCREENS.includes(S.screen) ? '#0D8C86' : '#F3F5F8';
  view.inert = !!$('.sheet-wrap:not(.closing), .alert-screen:not(.closing)');
}

const TAB_VIEWS = { home: homeTab, alerts: alertsTab, contract: contractTab, compare: compareTab, profile: profileTab };
function renderTab() {
  const box = $('#tab', current);
  if (!box) return;
  box.innerHTML = `<div class="stagger">${TAB_VIEWS[S.tab]()}</div>`;
  box.scrollTop = 0;
  $$('.tab', current).forEach((b) => (b.dataset.tab === S.tab ? b.setAttribute('aria-current', 'page') : b.removeAttribute('aria-current')));
  $('.tab .dot', current).hidden = !S.alert;
}
function switchTab(id) {
  if (S.screen !== 'main') return;
  S.tab = id;
  renderTab();
  $('#tab h1', current)?.focus({ preventScroll: true });
}

/* ---------- Onglets ---------- */
const testCard = () => `<section class="card test-card"><div class="card-row"><span class="status-ic">${ic('bell')}</span><div class="grow"><strong>Tester les alertes</strong><p class="muted small">Vérifiez que vous recevez bien les notifications d'urgence sur cet appareil.</p></div></div><button class="btn btn-primary btn-sm btn-block" data-action="testAlert">Tester une alerte</button></section>`;
const alertCard = () => `<button class="card status-card alert-card" data-action="openAlert"><span class="status-ic">${ic('waves')}</span><div class="grow"><strong>Alerte inondation · vigilance rouge</strong><p class="muted small">${esc(crueText())} : voir les consignes</p></div>${ic('chev-right', 'chev')}</button>`;

function homeTab() {
  const p = S.profile, r = floodRisk(p), [lvl, tone] = riskLevel(p.exposition);
  const cur = currentOffer(p), [sLabel, sTone] = scoreLevel(cur.score);
  const best = sortOffers(allOffers(p).filter((o) => o.id !== cur.id), 'reco', p)[0];
  const gain = Math.round((cur.prix - best.prix) * 12);
  return `
  <header class="home-head">
    <div><p class="muted">${greeting()},</p><h1 tabindex="-1" class="title">${esc(p.prenom)}</h1></div>
    <button class="avatar" data-tab="profile" aria-label="Mon profil">${esc(initials(p))}</button>
  </header>
  ${S.alert ? alertCard() : `<div class="card status-card calm"><span class="status-ic">${ic('shield')}</span><div><strong>Aucune alerte en cours</strong><p class="muted small">Votre secteur est surveillé 24 h/24.</p></div></div>`}
  <section class="card map-card" aria-label="Risque inondation de votre logement">
    <div class="map">${MAP}<span class="map-tag"><i></i>Zone inondable</span></div>
    <div class="map-info">
      <div><p class="label">${ic('pin')}Votre logement</p><strong>${esc(p.adresse)}</strong><span class="muted small">${esc(p.cp)} ${esc(p.ville)}</span></div>
      <span class="pill pill-${tone}">${ic('drop')}${lvl}</span>
    </div>
    <div class="risk-grid">
      <div><span>Zone PPRI</span><strong>${esc(r.zone)}</strong></div>
      <div><span>Cours d'eau</span><strong>${esc(r.coursEau)}</strong></div>
      <div><span>Hauteur d'eau possible</span><strong>${esc(r.hauteur)}</strong></div>
      <div><span>Arrêtés CatNat inondation</span><strong>${r.arretes} depuis 1982</strong></div>
    </div>
  </section>
  <button class="card" data-tab="contract">
    <div class="card-row">${insBadge(cur.ins)}<div class="grow"><p class="label">Mon contrat</p><strong>${esc(cur.ins.name)} · ${cur.tier.label}</strong></div>${ic('chev-right', 'chev')}</div>
    <div class="score-line"><div class="between"><span class="muted">Couverture inondation</span><strong class="tone-${sTone}">${cur.score}/100 · ${sLabel}</strong></div><div class="bar tone-${sTone}"><i style="--w:${cur.score}%"></i></div></div>
  </button>
  <section class="card savings">
    <p class="label light">${ic('star')}Recommandé pour votre adresse</p>
    <div class="big">${gain > 0 ? `−${gain} € par an` : `${best.score}/100`}</div>
    <p>${gain > 0 ? `avec ${esc(best.ins.name)} ${best.tier.label}, ${best.score === cur.score ? `pour la même couverture inondation (${cur.score}/100)` : `et une couverture inondation de ${best.score}/100 au lieu de ${cur.score}/100`}.`
      : `de couverture inondation avec ${esc(best.ins.name)} ${best.tier.label}, pour ${eur(best.prix - cur.prix)} de plus par mois.`}</p>
    <button class="btn btn-light btn-sm" data-tab="compare">Comparer les ${N_OFFERS} offres</button>
  </section>
  ${testCard()}`;
}

function alertsTab() {
  const p = S.profile, [lvl] = riskLevel(p.exposition), calm = ['Vigilance verte', 'ok'];
  const events = [
    ['drop', 'Inondation', S.alert ? ['Vigilance rouge', 'danger'] : calm, `Exposition de votre logement : ${lvl.toLowerCase()}`],
    ['wind', 'Tempête', calm, 'Aucun phénomène prévu'],
    ['bolt', 'Orages', calm, 'Aucun phénomène prévu'],
    ['sun', 'Canicule', calm, 'Aucun phénomène prévu'],
    ['flame', 'Feux de forêt', calm, 'Aucun phénomène prévu'],
  ];
  return `
  <header class="tab-head"><h1 tabindex="-1" class="title">Alertes</h1><p class="muted">${esc(p.ville)} et ses environs</p></header>
  ${S.alert ? alertCard() : `<div class="card calm-big calm"><span class="status-ic">${ic('shield')}</span><strong>Aucune alerte en cours</strong><p class="muted small">Nous vous prévenons dès qu'un risque menace votre logement.</p></div>`}
  <h2 class="section-title">Surveillance de votre secteur</h2>
  <div class="card list">${events.map(([icon, label, [st, tone], sub]) => `<div class="list-item"><span class="ev-ic ${tone}">${ic(icon)}</span><div class="grow"><strong>${label}</strong><small>${sub}</small></div><span class="pill pill-${tone}">${st}</span></div>`).join('')}</div>
  ${testCard()}`;
}

function contractTab() {
  const p = S.profile, cur = currentOffer(p), r = floodRisk(p), [sLabel, sTone] = scoreLevel(cur.score), [lvl] = riskLevel(p.exposition);
  const warns = contractWarnings(cur, p);
  return `
  <header class="tab-head"><h1 tabindex="-1" class="title">Mon contrat</h1><p class="muted">Analyse face au risque inondation de votre adresse</p></header>
  <section class="card contract-head">
    <div class="card-row">${insBadge(cur.ins)}<div class="grow"><strong>${esc(cur.ins.name)} · ${cur.tier.label}</strong><p class="muted small">Multirisque habitation · N° ${esc(cur.numero)}</p></div></div>
    <div class="meta"><div><span>Cotisation</span><strong>${eur(cur.prix)}/mois</strong></div><div><span>Franchise CatNat</span><strong>380 €</strong></div></div>
  </section>
  <section class="card score-card">
    <div class="ring tone-${sTone}"><svg viewBox="0 0 104 104"><circle class="track" cx="52" cy="52" r="46"/><circle class="val" cx="52" cy="52" r="46" style="stroke-dashoffset:${(289 * (1 - cur.score / 100)).toFixed(1)}"/></svg><b>${cur.score}<small>/100</small></b></div>
    <div><p class="label">Couverture inondation</p><strong class="big tone-${sTone}">${sLabel}</strong><p class="muted small">Pour un logement à risque ${lvl.toLowerCase()} (zone ${esc(r.zone.toLowerCase())}).</p></div>
  </section>
  <h2 class="section-title">Garanties inondation</h2>
  <div class="card list">${GARANTIES.map(([label, ok, val]) => `<div class="list-item"><span class="g-ic ${ok(cur.g) ? 'yes' : 'no'}">${ic(ok(cur.g) ? 'check' : 'x')}</span><span class="grow">${label}</span><span class="val">${val(cur.g)}</span></div>`).join('')}</div>
  ${warns.length ? `<h2 class="section-title">Points d'attention (${warns.length})</h2>` : ''}
  ${warns.map(([t, d]) => `<div class="warn-item"><span class="w-ic">${ic('alert')}</span><div><strong>${t}</strong><p>${d}</p></div></div>`).join('')}
  <button class="btn btn-primary btn-block mt-lg" data-tab="compare">Voir les meilleures offres</button>`;
}

function compareTab() {
  const p = S.profile, cur = currentOffer(p), [lvl] = riskLevel(p.exposition);
  const others = allOffers(p).filter((o) => o.id !== cur.id);
  const best = { reco: sortOffers(others, 'reco', p)[0].id, cheapest: sortOffers(others, 'prix', p)[0].id, top: sortOffers(others, 'score', p)[0].id };
  return `
  <header class="tab-head"><h1 tabindex="-1" class="title">Comparer</h1><p class="muted">${N_OFFERS} offres analysées pour ${esc(p.cp)} ${esc(p.ville)}</p></header>
  <div class="tags"><span>${p.type === 'maison' ? 'Maison' : 'Appartement'} · ${p.surface} m²</span><span>${NIVEAUX[p.niveau]}</span>${p.cave ? '<span>Cave</span>' : ''}<span>${statutText(p)}</span><span>Risque inondation ${lvl.toLowerCase()}</span></div>
  <div class="chips" role="group" aria-label="Trier les offres">${[['reco', 'Recommandé'], ['prix', 'Moins cher'], ['score', 'Mieux couvert']]
    .map(([k, l]) => `<button class="chip" data-action="sort" data-k="${k}" aria-pressed="${S.sort === k}">${l}</button>`).join('')}</div>
  <div class="card current-mini card-row">${insBadge(cur.ins)}<div class="grow"><p class="label">Votre contrat actuel</p><strong>${esc(cur.ins.name)} · ${cur.tier.label}</strong></div><div class="price-col"><strong>${eur(cur.prix)}</strong><small>${cur.score}/100</small></div></div>
  <ul class="offers stagger">${sortOffers(others, S.sort, p).map((o) => offerCard(o, cur, best)).join('')}</ul>`;
}

function offerCard(o, cur, best) {
  const d = Math.round((o.prix - cur.prix) * 12), [, tone] = scoreLevel(o.score);
  const badges = [
    o.id === best.reco && `<span class="pill pill-brand">${ic('star')}Recommandé</span>`,
    o.id === best.cheapest && '<span class="pill pill-ok">Le moins cher</span>',
    o.id === best.top && '<span class="pill pill-warn">Couverture maximale</span>',
  ].filter(Boolean).join('');
  return `<li><button class="card offer ${o.id === best.reco ? 'reco' : ''}" data-action="openOffer" data-id="${o.id}">
    ${badges ? `<div class="badges">${badges}</div>` : ''}
    <div class="top">${insBadge(o.ins)}<div class="grow"><div class="name">${esc(o.ins.name)}</div><div class="tier">Formule ${o.tier.label}</div></div><div class="price"><strong>${eur(o.prix)}</strong><span>/mois</span></div></div>
    <div class="bottom"><span class="sc">Inondation ${o.score}/100</span><div class="bar tone-${tone}"><i style="--w:${o.score}%"></i></div><span class="delta ${d < 0 ? 'down' : 'up'}">${d < 0 ? '−' : '+'}${Math.abs(d)} €/an</span></div>
  </button></li>`;
}

function profileTab() {
  const p = S.profile, cur = currentOffer(p), [lvl, tone] = riskLevel(p.exposition);
  const item = (label, value) => `<div class="list-item"><span class="grow muted">${label}</span><span class="val">${value}</span></div>`;
  const toggle = (label, sub, on) => `<label class="switch-row list-item"><span>${label}<small>${sub}</small></span><input type="checkbox" class="switch" ${on ? 'checked' : ''}></label>`;
  return `
  <header class="profile-head"><div class="avatar lg">${esc(initials(p))}</div><h1 tabindex="-1" class="title">${esc(p.prenom)} ${esc(p.nom)}</h1><p class="muted">${esc(S.user.email)}</p></header>
  <h2 class="section-title">Mon logement</h2>
  <div class="card list">
    ${item('Adresse', `${esc(p.adresse)}<br><span class="muted small">${esc(p.cp)} ${esc(p.ville)}</span>`)}
    ${item('Logement', `${p.type === 'maison' ? 'Maison' : 'Appartement'} · ${p.surface} m²`)}
    ${item('Niveau', NIVEAUX[p.niveau])}
    ${item('Statut', statutText(p))}
    ${item('Risque inondation', `<span class="pill pill-${tone}">${lvl}</span>`)}
  </div>
  <h2 class="section-title">Mon contrat</h2>
  <div class="card list">${item('Assureur', esc(cur.ins.name))}${item('Formule', cur.tier.label)}${item('Cotisation', `${eur(cur.prix)}/mois`)}</div>
  <h2 class="section-title">Notifications</h2>
  <div class="card list">${toggle('Alertes climatiques', 'Inondation, tempête, canicule…', true)}${toggle('Alertes par SMS', 'En cas de vigilance rouge', true)}${toggle('Nouvelles offres', 'Quand une offre plus avantageuse apparaît', false)}</div>
  <button class="btn btn-quiet-danger btn-block mt-lg" data-action="logout">${ic('logout')}Se déconnecter</button>
  <p class="version">Paraprix · version 1.0</p>`;
}

/* ---------- Alerte inondation ---------- */
function protectPane() {
  let n = 0;
  return `<div class="stagger">
    <div class="progress-head"><span>Actions réalisées</span><span id="chk-count">${S.checks.size}/${N_CONSEILS}</span></div>
    <div class="bar tone-ok"><i id="chk-bar" style="--w:${(S.checks.size / N_CONSEILS) * 100}%"></i></div>
    ${CONSEILS_INONDATION.map((s) => `<h2 class="section-title">${s.titre}</h2><div class="card list">${s.items.map((txt) => { const id = n++; return `<label class="check"><input type="checkbox" data-change="check" value="${id}" ${S.checks.has(id) ? 'checked' : ''}><span>${txt}</span></label>`; }).join('')}</div>`).join('')}
  </div>`;
}

function insurancePane() {
  const p = S.profile, cur = currentOffer(p), g = cur.g;
  const etapes = [
    ['Photographiez et filmez les dégâts', "Avant tout nettoyage : chaque pièce, la hauteur d'eau sur les murs, les objets abîmés."],
    ["Ne jetez rien avant le passage de l'expert", 'Gardez les biens endommagés ou des échantillons (moquette, papier peint, parquet).'],
    ['Rassemblez vos justificatifs', 'Factures, photos et bons de garantie prouvent la valeur de vos biens.', !g.neuf && ['warn', 'Votre contrat déduit la vétusté : les factures récentes font la différence.']],
    ['Déclarez le sinistre', g.horsCatnat ? 'Dès que possible : votre contrat vous couvre même sans arrêté de catastrophe naturelle.'
      : "Au plus tard 30 jours après la publication de l'arrêté de catastrophe naturelle au Journal officiel.", !g.horsCatnat && ['warn', "Sans arrêté CatNat pour votre commune, votre contrat n'indemnise pas l'inondation."]],
    p.statut === 'locataire' ? ['Prévenez votre propriétaire', 'Les murs et équipements fixes relèvent de son assurance.']
      : p.type === 'appartement' && ['Prévenez votre syndic', "Hall, caves et parties communes relèvent de l'assurance de la copropriété : signalez les dégâts au syndic."],
    ['Limitez les dégâts', "Aérez, faites pomper l'eau et faites vérifier l'installation électrique avant de la remettre en route.", g.pompage ? ['ok', 'Pompage et nettoyage pris en charge : gardez les factures.'] : ['warn', 'Pompage et nettoyage restent à votre charge : demandez plusieurs devis.']],
    ['Organisez votre hébergement', "Si votre logement est inhabitable, gardez tous les reçus d'hébergement.", g.relogement ? ['ok', `Relogement pris en charge pendant ${g.relogement} mois.`] : ['warn', "Votre contrat ne couvre pas le relogement : l'hébergement reste à vos frais."]],
  ].filter(Boolean);
  return `<div class="stagger">
    <div class="cover-box ${g.horsCatnat ? 'ok' : 'warn'}">${ic(g.horsCatnat ? 'shield' : 'alert')}<div><strong>${g.horsCatnat ? 'Votre contrat vous couvre, même sans arrêté CatNat' : "Votre contrat ne vous couvre que si l'état de catastrophe naturelle est reconnu"}</strong><p>${esc(cur.ins.name)} · ${cur.tier.label} · franchise légale de 380 € par sinistre.</p></div></div>
    ${!g.sousSol && p.cave ? `<div class="cover-box warn">${ic('alert')}<div><strong>Votre cave n'est pas couverte</strong><p>Remontez ce qui s'y trouve uniquement avant l'arrivée de l'eau et si c'est sans danger. N'y descendez plus ensuite.</p></div></div>` : ''}
    <h2 class="section-title">Pour être indemnisé</h2>
    <ol class="timeline">${etapes.map(([t, d, tip]) => `<li><strong>${t}</strong><p>${d}</p>${tip ? `<span class="tip ${tip[0]}">${tip[1]}</span>` : ''}</li>`).join('')}</ol>
    <button class="btn btn-soft btn-block" data-action="improve">${ic('chart')}Améliorer ma couverture</button>
  </div>`;
}

function alertHTML() {
  const p = S.profile, r = floodRisk(p), t = S.alertAt;
  const hm = (d) => d.toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
  const zone = r.zone.startsWith('Hors') ? 'Hors zone' : r.zone.split(' — ')[0];
  return `
  <div class="alert-hero">
    <div class="alert-top"><span class="pill pill-white">${ic('alert')}Vigilance rouge crues</span><button class="icon-btn light" data-action="closeAlert" aria-label="Fermer l'alerte">${ic('x')}</button></div>
    <div class="alert-sign">${ic('waves')}</div>
    <h1 id="alert-title" tabindex="-1">Alerte inondation</h1>
    <p>${esc(crueText())} · ${esc(p.ville)} · émise à ${hm(t)}</p>
    <div class="alert-stats">
      <div><span>Pic de crue</span><strong>vers ${hm(new Date(t.getTime() + 6 * 3600e3))}</strong></div>
      <div><span>Zone PPRI</span><strong>${esc(zone)}</strong></div>
      <div><span>Hauteur max.</span><strong>${esc(r.hauteur.match(/[\d,]+ m/)?.[0] || '—')}</strong></div>
    </div>
  </div>
  <div class="seg alert-tabs" role="tablist">
    <button role="tab" aria-selected="true" data-action="alertView" data-v="protect">${ic('shield')}Se protéger</button>
    <button role="tab" aria-selected="false" data-action="alertView" data-v="insurance">${ic('file')}Mon assurance</button>
  </div>
  <div class="alert-content scroll" role="tabpanel">${protectPane()}</div>
  <div class="alert-foot"><button class="btn btn-danger btn-block" data-action="call112">${ic('phone')}Urgence : appeler le 112</button></div>`;
}

function showNotif() {
  $('.notif')?.remove();
  const n = document.createElement('button');
  n.className = 'notif';
  n.dataset.action = 'openAlert';
  n.innerHTML = `${logo('sm')}<span class="notif-body"><span class="notif-top"><span>PARAPRIX</span><span>maintenant</span></span><strong>Alerte inondation · vigilance rouge</strong><span class="muted">${esc(crueText())} à ${esc(S.profile.ville)}. Mettez-vous en sécurité et consultez vos garanties.</span></span>`;
  overlay.append(n);
  play(n, [{ transform: 'translateY(-150%)' }, { transform: 'translateY(6px)', offset: 0.7 }, { transform: 'none' }], 700);
  setTimeout(() => hideNotif(n), 8000);
}
async function hideNotif(n) {
  if (!n?.isConnected || n.classList.contains('closing')) return;
  n.classList.add('closing');
  await play(n, [{ transform: 'none', opacity: 1 }, { transform: 'translateY(-150%)', opacity: 0 }], 350, 'forwards');
  n.remove();
}

function alarm() {
  navigator.vibrate?.([300, 120, 300]);
  try {
    const ctx = new AudioContext(), o = ctx.createOscillator(), g = ctx.createGain(), t = ctx.currentTime;
    o.frequency.value = 880;
    o.connect(g).connect(ctx.destination);
    g.gain.value = 0;
    for (const s of [0, 0.3, 0.6]) { g.gain.setValueAtTime(0, t + s); g.gain.linearRampToValueAtTime(0.18, t + s + 0.03); g.gain.linearRampToValueAtTime(0, t + s + 0.22); }
    o.onended = () => ctx.close();
    o.start(t); o.stop(t + 0.9);
  } catch { /* pas de son disponible : la notification visuelle suffit */ }
}

/* ---------- Bottom sheet ---------- */
let lastFocus = null;
function openSheet(html, labelId) {
  lastFocus = document.activeElement;
  const w = document.createElement('div');
  w.className = 'sheet-wrap';
  w.innerHTML = `<div class="backdrop" data-action="closeSheet"></div><div class="sheet" role="dialog" aria-modal="true" aria-labelledby="${labelId}" tabindex="-1"><div class="grab"></div><div class="sheet-body">${html}</div></div>`;
  overlay.append(w);
  syncLayers();
  play($('.backdrop', w), [{ opacity: 0 }, { opacity: 1 }], 300);
  play($('.sheet', w), [{ transform: 'translateY(100%)' }, { transform: 'none' }], 460);
  $('.sheet', w).focus({ preventScroll: true });
}
async function closeSheet() {
  const w = $('.sheet-wrap:not(.closing)');
  if (!w) return false;
  w.classList.add('closing');
  syncLayers();
  await Promise.all([play($('.backdrop', w), [{ opacity: 1 }, { opacity: 0 }], 260, 'forwards'), play($('.sheet', w), [{ transform: 'none' }, { transform: 'translateY(100%)' }], 320, 'forwards')]);
  w.remove();
  lastFocus?.focus({ preventScroll: true });
  return true;
}

let toastTimer;
function toast(msg) {
  const t = $('#toast');
  t.textContent = msg;
  t.classList.add('show');
  clearTimeout(toastTimer);
  toastTimer = setTimeout(() => t.classList.remove('show'), 2800);
}

/* ---------- Actions ---------- */
const ACTIONS = {
  sort(t) { S.sort = t.dataset.k; renderTab(); },

  openOffer(t) {
    const p = S.profile, cur = currentOffer(p), o = allOffers(p).find((x) => x.id === t.dataset.id);
    const d = Math.round((o.prix - cur.prix) * 12);
    const cell = (ok, v) => `<span class="${ok ? 'yes' : 'no'}">${v}</span>`;
    openSheet(`
      <div class="sheet-head">${insBadge(o.ins, 'lg')}<div><h2 id="sheet-title">${esc(o.ins.name)}</h2><p class="muted">Multirisque habitation · ${o.tier.label}</p></div></div>
      <div class="price-big"><strong>${eur(o.prix)}</strong><span>/mois</span></div>
      <p class="delta ${d < 0 ? 'down' : 'up'}">${d < 0 ? `${-d} € d'économie par an` : `${d} € de plus par an`} par rapport à votre contrat actuel</p>
      <div class="ct">
        <div class="ct-row ct-head"><span>Garantie</span><span>Actuel</span><span>Offre</span></div>
        ${GARANTIES.map(([label, ok, val]) => `<div class="ct-row"><span>${label}</span>${cell(ok(cur.g), val(cur.g))}${cell(ok(o.g), val(o.g))}</div>`).join('')}
        <div class="ct-row total"><span>Score inondation</span><span>${cur.score}/100</span><span>${o.score}/100</span></div>
      </div>
      <button class="btn btn-primary btn-block" data-action="subscribe" data-id="${o.id}">Choisir cette offre</button>`, 'sheet-title');
  },

  subscribe(t) {
    const o = allOffers(S.profile).find((x) => x.id === t.dataset.id), body = $('.sheet-body');
    body.innerHTML = `<div class="success"><div class="success-ic">${ic('check')}</div><h2 tabindex="-1">Demande envoyée</h2><p>Un conseiller ${esc(o.ins.name)} vous contacte sous 24 h pour finaliser votre contrat ${o.tier.label}. Nous nous occupons de résilier votre ancien contrat.</p><button class="btn btn-primary btn-block" data-action="closeSheet">Terminer</button></div>`;
    $('h2', body).focus({ preventScroll: true });
  },

  closeSheet,

  async testAlert() {
    if (S.alertPending) return;
    S.alertPending = true;
    const reg = await notifReady();
    toast("Test lancé : l'alerte arrive dans 5 secondes");
    reg?.active.postMessage({
      type: 'alerte', delay: ALERT_DELAY, title: 'Alerte inondation · vigilance rouge',
      options: { body: `${crueText()} à ${S.profile.ville}. Mettez-vous en sécurité et consultez vos garanties.`, icon: 'icons/icon-192.png', badge: 'icons/badge-96.png', tag: 'paraprix-alerte', renotify: true, requireInteraction: true, vibrate: [300, 120, 300] },
    });
    await wait(ALERT_DELAY);
    S.alertPending = false;
    if (S.profile) raiseAlert(!reg);
  },

  openAlert() {
    hideNotif($('.notif'));
    if ($('.alert-screen')) return;
    closeSheet();
    const el = document.createElement('section');
    el.className = 'alert-screen';
    el.setAttribute('role', 'dialog');
    el.setAttribute('aria-modal', 'true');
    el.setAttribute('aria-labelledby', 'alert-title');
    el.innerHTML = alertHTML();
    overlay.append(el);
    syncLayers();
    play(el, [{ transform: 'translateY(100%)' }, { transform: 'none' }], 500);
    $('h1', el).focus({ preventScroll: true });
  },

  async closeAlert() {
    const el = $('.alert-screen:not(.closing)');
    if (!el) return false;
    el.classList.add('closing');
    syncLayers();
    await play(el, [{ transform: 'none' }, { transform: 'translateY(100%)' }], 380, 'forwards');
    el.remove();
    return true;
  },

  alertView(t) {
    const el = $('.alert-screen'), box = $('.alert-content', el);
    $$('[role="tab"]', el).forEach((b) => b.setAttribute('aria-selected', String(b === t)));
    box.innerHTML = t.dataset.v === 'protect' ? protectPane() : insurancePane();
    box.scrollTop = 0;
  },

  check(input) {
    input.checked ? S.checks.add(+input.value) : S.checks.delete(+input.value);
    $('#chk-count').textContent = `${S.checks.size}/${N_CONSEILS}`;
    $('#chk-bar').style.setProperty('--w', `${(S.checks.size / N_CONSEILS) * 100}%`);
  },

  async improve() { await ACTIONS.closeAlert(); switchTab('compare'); },
  call112() { toast('Appel du 112 en cours…'); },

  async importContract(input) {
    const file = input.files[0];
    if (!file) return;
    input.value = '';
    const scr = current, box = $('.import-status', scr);
    box.innerHTML = `<div class="import-line"><i class="spinner"></i><div><strong>Lecture du contrat…</strong><span>${esc(file.name)}</span><div class="bar"><i class="indeterminate"></i></div></div></div>`;
    await wait(2000);
    if (!scr.isConnected) return;
    const c = detectContract(file.name), ins = findInsurer(c.insurer), tier = findTier(c.tier), f = $('form', scr);
    f.elements.insurer.value = ins.id;
    $(`input[name="tier"][value="${tier.id}"]`, f).checked = true;
    f.elements.prix.value = c.prix ? c.prix.toFixed(2).replace('.', ',') : '';
    S.draft.detected = c;
    box.innerHTML = `<div class="import-line ok">${ic('check')}<div><strong>Contrat reconnu : ${esc(ins.name)} · ${tier.label}</strong><span>${c.numero ? `N° ${esc(c.numero)} · ` : ''}garanties importées</span></div></div>`;
  },

  logout() {
    localStorage.removeItem(SESSION_KEY);
    Object.assign(S, { user: null, profile: null, draft: {}, tab: 'home', sort: 'reco', alert: false, alertAt: null });
    S.checks.clear();
    go('welcome', 'back');
  },
};

/* ---------- Formulaires ---------- */
const EMAIL_RE = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
function formError(f, msg) {
  $('.form-error', f).textContent = msg;
  f.classList.remove('shake');
  void f.offsetWidth; // relance l'animation
  f.classList.add('shake');
}

const FORMS = {
  async login(f) {
    const email = f.elements.email.value.trim().toLowerCase(), pwd = f.elements.pwd.value;
    if (!email || !pwd) return formError(f, 'Renseignez votre e-mail et votre mot de passe.');
    if (loadAccounts()[email] !== await hashPwd(email, pwd)) return formError(f, 'E-mail ou mot de passe incorrect.');
    startSession(email);
    S.profile = profileFor(email);
    if (S.profile) return go('analyzing');
    S.draft = { email, relogin: true };
    go('signup2');
  },

  signup1(f) {
    const v = Object.fromEntries(new FormData(f));
    const d = { prenom: v.prenom.trim(), nom: v.nom.trim(), email: v.email.trim().toLowerCase(), pwd: v.pwd };
    if (!d.prenom || !d.nom) return formError(f, 'Indiquez votre prénom et votre nom.');
    if (!EMAIL_RE.test(d.email)) return formError(f, 'Adresse e-mail invalide.');
    if (d.pwd.length < 4) return formError(f, 'Le mot de passe doit contenir au moins 4 caractères.');
    if (loadAccounts()[d.email]) return formError(f, 'Un compte existe déjà avec cette adresse : connectez-vous.');
    Object.assign(S.draft, d, { relogin: false });
    go('signup2');
  },

  signup2(f) {
    const v = Object.fromEntries(new FormData(f));
    const d = { adresse: v.adresse.trim(), cp: v.cp.trim(), ville: v.ville.trim(), type: v.type, niveau: v.niveau, surface: Number(v.surface), statut: v.statut, cave: v.cave === 'on' };
    if (!d.adresse || !d.ville) return formError(f, 'Indiquez votre adresse complète.');
    if (!/^\d{5}$/.test(d.cp)) return formError(f, 'Le code postal doit contenir 5 chiffres.');
    if (!(d.surface >= 9 && d.surface <= 1000)) return formError(f, 'Indiquez une surface entre 9 et 1000 m².');
    Object.assign(S.draft, d);
    go('signup3');
  },

  async signup3(f) {
    const d = S.draft, v = Object.fromEntries(new FormData(f));
    const prixSaisi = parseFloat(v.prix.replace(',', '.').replace(/[^\d.]/g, ''));
    if (v.prix.trim() && !(prixSaisi > 0 && prixSaisi < 500)) return formError(f, 'Cotisation invalide : indiquez un montant en euros par mois.');
    const p = { prenom: d.prenom || capitalize(d.email.split('@')[0]), nom: d.nom || '', adresse: d.adresse, cp: d.cp, ville: d.ville, type: d.type, niveau: d.niveau, surface: d.surface, statut: d.statut, cave: d.cave };
    p.exposition = exposureFor(p);
    const ins = findInsurer(v.insurer), tier = findTier(v.tier), c = d.detected;
    p.contrat = {
      insurer: ins.id, tier: tier.id,
      prix: prixSaisi || Math.round(offerOf(ins, tier, p).prix * 112) / 100, // sans montant saisi : tarif du marché + 12 %
      numero: c && c.insurer === ins.id && c.tier === tier.id && c.numero ? c.numero : `${ins.id.slice(0, 3).toUpperCase()}-HAB-${new Date().getFullYear()}-${String(Math.floor(Math.random() * 1e6)).padStart(6, '0')}`,
    };
    if (!d.relogin) {
      const acc = loadAccounts();
      acc[d.email] = await hashPwd(d.email, d.pwd);
      saveAccounts(acc);
    }
    sessionProfiles[d.email] = p;
    startSession(d.email);
    S.profile = p;
    S.draft = {};
    go('analyzing');
  },
};

/* ---------- Événements ---------- */
document.addEventListener('click', (e) => {
  const t = e.target.closest('[data-go],[data-back],[data-tab],[data-action]');
  if (!t) return;
  if (t.dataset.go) go(t.dataset.go);
  else if (t.dataset.back) go(t.dataset.back, 'back');
  else if (t.dataset.tab) switchTab(t.dataset.tab);
  else ACTIONS[t.dataset.action]?.(t);
  armBack();
});
// Bouton retour du téléphone : une entrée d'historique, posée pendant un clic pour que le navigateur la respecte.
let backArmed = false;
function armBack() { if (!backArmed) { history.pushState(null, ''); backArmed = true; } }
addEventListener('popstate', async () => {
  backArmed = false;
  const back = $('[data-back]', current);
  if (await closeSheet() || await ACTIONS.closeAlert()) armBack();
  else if (back) { back.click(); armBack(); }
  else if (S.screen === 'main' && S.tab !== 'home') { switchTab('home'); armBack(); }
  // sinon rien à fermer : le prochain retour quitte l'app
});
document.addEventListener('change', (e) => { const a = e.target.dataset?.change; if (a) ACTIONS[a](e.target); });
document.addEventListener('submit', (e) => { e.preventDefault(); FORMS[e.target.dataset.form]?.(e.target); });
document.addEventListener('keydown', async (e) => { if (e.key === 'Escape' && !(await closeSheet())) ACTIONS.closeAlert(); });
document.addEventListener('contextmenu', (e) => { if (!e.target.closest('input')) e.preventDefault(); });

/* ---------- Notifications système (app installée ou site en https) ---------- */
// Autorisation demandée au premier test, pendant le clic. Sans elle : bannière dans l'app.
async function notifReady() {
  if (!('Notification' in window) || !navigator.serviceWorker?.controller) return null;
  const perm = Notification.permission === 'default' ? await Notification.requestPermission() : Notification.permission;
  return perm === 'granted' ? navigator.serviceWorker.ready : null;
}
function raiseAlert(inApp) {
  if (!S.alert) { S.alert = true; S.alertAt = new Date(); }
  if (inApp) { alarm(); showNotif(); }
  if (S.screen === 'main') ['home', 'alerts'].includes(S.tab) ? renderTab() : ($('.tab .dot', current).hidden = false);
}
function openPendingAlert() {
  if (!S.pendingAlert || S.screen !== 'main') return;
  S.pendingAlert = false;
  raiseAlert(false);
  ACTIONS.openAlert();
}
if ('serviceWorker' in navigator && location.protocol.startsWith('http')) {
  navigator.serviceWorker.register('sw.js').catch(console.error);
  navigator.serviceWorker.addEventListener('message', (e) => {
    if (e.data?.type === 'ouvrir-alerte') { S.pendingAlert = true; openPendingAlert(); }
  });
}
if (new URLSearchParams(location.search).has('alerte')) { // ouverture depuis la notification, app fermée
  S.pendingAlert = true;
  history.replaceState(null, '', location.pathname);
}

seedDemo().catch(console.error).finally(() => {
  const email = localStorage.getItem(SESSION_KEY);
  if (email && loadAccounts()[email]) { S.user = { email }; S.profile = profileFor(email); }
  go('splash', 'fade');
});
