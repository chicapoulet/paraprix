'use strict';
/* Calculs métier sans interface : exposition, tarifs, score de couverture, classement, analyse de contrat. */

const eur = (n, d = 2) => n.toLocaleString('fr-FR', { style: 'currency', currency: 'EUR', minimumFractionDigits: d, maximumFractionDigits: d });
const findInsurer = (id) => INSURERS.find((i) => i.id === id);
const findTier = (id) => TIERS.find((t) => t.id === id);

function hashText(s) {
  let h = 0;
  for (const c of s) h = (h * 31 + c.charCodeAt(0)) >>> 0;
  return h;
}

// Exposition inondation 0-100 d'une adresse (les profils de démo ont la leur).
function exposureFor(p) {
  const niveau = { ssol: 12, rdc: 8, etage: -15 }[p.niveau] ?? 0;
  const e = 45 + (hashText((p.cp + p.ville).toLowerCase()) % 41) + niveau + (p.cave ? 4 : 0);
  return Math.max(15, Math.min(97, e));
}

function floodRisk(p) {
  if (p.risque) return p.risque;
  const e = p.exposition;
  return {
    zone: e >= 80 ? 'Rouge — aléa fort' : e >= 60 ? 'Bleue — aléa modéré' : 'Hors zone réglementée',
    coursEau: `Cours d'eau le plus proche à ${Math.max(150, Math.round((1600 - e * 15) / 50) * 50)} m`,
    hauteur: e >= 60 ? `jusqu'à ${(e / 60).toFixed(2).replace('.', ',')} m` : 'moins de 0,50 m',
    arretes: Math.round(e / 11),
  };
}

const riskLevel = (e) => (e >= 80 ? ['Très élevé', 'danger'] : e >= 65 ? ['Élevé', 'danger'] : e >= 45 ? ['Modéré', 'warn'] : ['Faible', 'ok']);
const scoreLevel = (s) => (s >= 70 ? ['Très bonne', 'ok'] : s >= 40 ? ['Correcte', 'warn'] : ['Insuffisante', 'danger']);

function envFactor(p) {
  return (1 + p.exposition / 400)
    * (p.type === 'maison' ? 1.1 : 0.92)
    * Math.pow(p.surface / 80, 0.4)
    * (p.cave ? 1.04 : 1)
    * (p.niveau === 'etage' ? 0.95 : 1.06)
    * (p.statut === 'locataire' ? 0.85 : 1);
}

function floodScore(g) {
  return Math.round(15
    + (g.horsCatnat ? 20 : 0)
    + 15 * Math.min(g.relogement, 12) / 12
    + 15 * Math.min(g.mobilier, 60000) / 60000
    + (g.neuf ? 10 : 0) + (g.sousSol ? 10 : 0) + (g.pompage ? 7 : 0) + (g.assistance ? 8 : 0));
}

function offerOf(ins, tier, p) {
  const g = { ...tier.garanties, ...(ins.perks?.[tier.id] || {}) };
  const prix = Math.round(ins.base * tier.mult * envFactor(p) * 100) / 100;
  return { id: `${ins.id}-${tier.id}`, ins, tier, g, prix, score: floodScore(g) };
}

const allOffers = (p) => INSURERS.flatMap((ins) => TIERS.map((t) => offerOf(ins, t, p)));

function currentOffer(p) {
  const market = offerOf(findInsurer(p.contrat.insurer), findTier(p.contrat.tier), p);
  return { ...market, prix: p.contrat.prix, marche: market.prix, numero: p.contrat.numero };
}

// Plus le logement est exposé, plus la couverture pèse face au prix.
function sortOffers(offers, by, p) {
  const key = {
    reco: (o) => o.prix - o.score * (0.5 + p.exposition / 100),
    prix: (o) => o.prix,
    score: (o) => o.prix - o.score * 1000,
  }[by];
  return [...offers].sort((a, b) => key(a) - key(b));
}

function contractWarnings(o, p) {
  const g = o.g, w = [];
  if (!g.horsCatnat) w.push(['Aucune couverture sans arrêté CatNat', "Si l'état de catastrophe naturelle n'est pas reconnu pour votre commune, les dégâts ne sont pas indemnisés."]);
  if (!g.relogement) w.push(['Pas de relogement', "Si votre logement devient inhabitable, l'hébergement reste entièrement à votre charge."]);
  if (!g.sousSol && (p.cave || p.niveau === 'ssol')) w.push(['Cave et sous-sol non couverts', "Le contenu de votre cave n'est pas assuré, alors qu'elle est la première touchée par une crue."]);
  if (!g.neuf) w.push(['Vétusté déduite', "Vos biens sont remboursés à leur valeur d'usage, pas au prix du neuf."]);
  if (g.mobilier < p.surface * 400) w.push(['Plafond mobilier trop bas', `${eur(g.mobilier, 0)} pour ${p.surface} m² : insuffisant pour remplacer meubles et électroménager.`]);
  if (!g.pompage) w.push(['Pompage et nettoyage à vos frais', "L'évacuation de l'eau et l'assèchement du logement ne sont pas pris en charge."]);
  if (!g.assistance) w.push(['Assistance aux heures de bureau', 'Personne ne répond la nuit ni le week-end, quand la crue survient.']);
  const surcout = Math.round((o.prix - o.marche) * 12);
  if (surcout > 24) w.push(['Tarif au-dessus du marché', `Vous payez environ ${surcout} € de plus par an que le prix actuel de cette même formule.`]);
  return w;
}

// Reconnaît un contrat importé à partir du nom de fichier.
function detectContract(fileName) {
  const n = fileName.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase();
  const known = CONTRATS_TEST.find((c) => n.includes(c.insurer) && n.includes(c.tier));
  if (known) return known;
  const ins = INSURERS.find((i) => n.includes(i.id)) || INSURERS[hashText(n) % INSURERS.length];
  const tier = TIERS.find((t) => n.includes(t.id)) || TIERS[hashText(n) % 2];
  return { insurer: ins.id, tier: tier.id };
}
