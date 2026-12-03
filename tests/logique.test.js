// Vérifie les calculs métier : node tests/logique.test.js
const fs = require('fs');
const path = require('path');
const vm = require('vm');
const assert = require('assert');

const js = (f) => fs.readFileSync(path.join(__dirname, '..', 'app', 'js', f), 'utf8');
const L = vm.runInNewContext(`${js('data.js')}\n${js('logic.js')}\n({ INSURERS, TIERS, DEMO_ACCOUNTS, floodScore, exposureFor, currentOffer, allOffers, sortOffers, contractWarnings, detectContract, riskLevel })`);

assert.strictEqual(L.floodScore(L.TIERS[0].garanties), 19);
assert.strictEqual(L.floodScore(L.TIERS[2].garanties), 100);

const maya = L.DEMO_ACCOUNTS[0].profile;
const cur = L.currentOffer(maya);
assert.strictEqual(cur.prix, 31.9);
assert.strictEqual(cur.score, 19);
assert.strictEqual(L.riskLevel(maya.exposition)[0], 'Très élevé');

const offers = L.allOffers(maya);
assert.strictEqual(offers.length, L.INSURERS.length * L.TIERS.length);
const reco = L.sortOffers(offers, 'reco', maya)[0];
assert.ok(reco.prix < cur.prix && reco.score > cur.score, 'la recommandation doit être moins chère et mieux couvrir');
const byPrice = L.sortOffers(offers, 'prix', maya);
assert.ok(byPrice.every((o, i) => i === 0 || byPrice[i - 1].prix <= o.prix));

const warns = L.contractWarnings(cur, maya).map((w) => w[0]);
assert.ok(warns.includes('Cave et sous-sol non couverts'));
assert.ok(warns.includes('Tarif au-dessus du marché'));

assert.strictEqual(L.detectContract('Contrat_Nuvea_Essentiel_Maya_Laurent.pdf').numero, 'NUV-HAB-2021-118734');
const rnd = L.detectContract('scan_0042.jpg');
assert.ok(L.INSURERS.some((i) => i.id === rnd.insurer) && L.TIERS.some((t) => t.id === rnd.tier));

for (const cp of ['75001', '13001', '94190', '69007']) {
  const e = L.exposureFor({ cp, ville: 'Test', niveau: 'etage', cave: false });
  assert.ok(e >= 15 && e <= 97);
}
console.log('OK : tous les tests passent');
