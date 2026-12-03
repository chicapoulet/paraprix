'use strict';
/* Données de l'application : assureurs, formules, contrats de test, compte de démonstration, conseils. */

const INSURERS = [
  { id: 'nuvea',    name: 'Nuvéa Assurances',    color: '#3D63DD', base: 16.9 },
  { id: 'kerlys',   name: 'Kerlys Mutuelle',     color: '#0E9F6E', base: 15.4, perks: { confort: { relogement: 9 } } },
  { id: 'ardeane',  name: 'Ardéane',             color: '#C2410C', base: 17.8, perks: { confort: { horsCatnat: true } } },
  { id: 'solvane',  name: 'Solvane',             color: '#B4235A', base: 14.6, perks: { essentiel: { assistance: true }, serenite: { mobilier: 50000 } } },
  { id: 'orelia',   name: 'Orélia',              color: '#0369A1', base: 12.9, perks: { essentiel: { mobilier: 10000 }, serenite: { relogement: 3, mobilier: 40000 } } },
  { id: 'celestan', name: 'Célestan Assurances', color: '#4D7C0F', base: 16.2, perks: { essentiel: { relogement: 3, pompage: true } } },
  { id: 'marevia',  name: 'Marévia',             color: '#0F766E', base: 14.2, perks: { confort: { horsCatnat: true, relogement: 12 } } },
  { id: 'vauclair', name: 'Vauclair Mutuelle',   color: '#9A3412', base: 18.9, perks: { serenite: { mobilier: 80000 } } },
  { id: 'talysse',  name: 'Talysse',             color: '#6D28D9', base: 13.8, perks: { confort: { neuf: false, sousSol: false } } },
  { id: 'brevan',   name: 'Brévan Assurances',   color: '#1D4ED8', base: 15.9, perks: { essentiel: { neuf: true } } },
  { id: 'lorvane',  name: 'Lorvane',             color: '#BE123C', base: 17.2, perks: { confort: { relogement: 12, mobilier: 40000 } } },
  { id: 'opaline',  name: 'Opaline Assurances',  color: '#0891B2', base: 13.4, perks: { serenite: { relogement: 6 } } },
];

// Garanties inondation de chaque formule (un assureur peut en améliorer certaines via "perks").
const TIERS = [
  { id: 'essentiel', label: 'Essentiel', mult: 1,    garanties: { horsCatnat: false, relogement: 0,  mobilier: 15000, neuf: false, sousSol: false, pompage: false, assistance: false } },
  { id: 'confort',   label: 'Confort',   mult: 1.3,  garanties: { horsCatnat: false, relogement: 6,  mobilier: 30000, neuf: true,  sousSol: true,  pompage: true,  assistance: true } },
  { id: 'serenite',  label: 'Sérénité',  mult: 1.65, garanties: { horsCatnat: true,  relogement: 12, mobilier: 60000, neuf: true,  sousSol: true,  pompage: true,  assistance: true } },
];

// Contrats de test : les PDF du dossier "contrats-test" sont générés à partir de cette liste.
const CONTRATS_TEST = [
  { insurer: 'nuvea',   tier: 'essentiel', prix: 31.9, numero: 'NUV-HAB-2021-118734', titulaire: 'Maya Laurent', logement: 'Appartement T3 · 62 m² · rez-de-chaussée · cave · propriétaire occupant (copropriété)', adresse: '14 avenue Anatole France, 94190 Villeneuve-Saint-Georges', depuis: '01/03/2021' },
  { insurer: 'kerlys',  tier: 'confort',   prix: 31.5, numero: 'KER-MRH-2023-004512', titulaire: 'Lucas Martin', logement: 'Appartement T2 · 48 m² · 3e étage · locataire', adresse: '3 rue des Lilas, 69007 Lyon', depuis: '15/09/2023' },
  { insurer: 'ardeane', tier: 'serenite',  prix: 44.2, numero: 'ARD-2022-77810-H',    titulaire: 'Inès Morel', logement: 'Maison · 110 m² · garage · propriétaire occupant', adresse: '27 chemin du Moulin, 30000 Nîmes', depuis: '02/01/2022' },
];

const DEMO_ACCOUNTS = [{
  email: 'maya14@gmail.com',
  password: 'maya',
  profile: {
    prenom: 'Maya', nom: 'Laurent',
    adresse: '14 avenue Anatole France', cp: '94190', ville: 'Villeneuve-Saint-Georges',
    type: 'appartement', niveau: 'rdc', surface: 62, cave: true, statut: 'proprietaire',
    exposition: 92,
    riviere: "l'Yerres",
    risque: {
      zone: 'Rouge — aléa fort',
      coursEau: "L'Yerres à 250 m · la Seine à 900 m",
      hauteur: "jusqu'à 1,60 m au rez-de-chaussée",
      arretes: 9,
    },
    contrat: { insurer: 'nuvea', tier: 'essentiel', prix: 31.9, numero: 'NUV-HAB-2021-118734' },
  },
}];

const CONSEILS_INONDATION = [
  { titre: "Avant l'arrivée de l'eau", items: [
    "Préparez un kit d'urgence : eau, lampe, radio à piles, médicaments, chargeur",
    "Rangez papiers d'identité, contrat d'assurance et factures dans un sac étanche",
    "Montez en hauteur les objets de valeur, appareils électriques et produits dangereux",
    'Obturez portes, fenêtres basses et soupiraux (batardeaux, sacs de sable)',
    'Déplacez votre véhicule vers un point haut, hors zone inondable',
    "Coupez l'électricité et le gaz si l'eau approche",
  ] },
  { titre: "Pendant l'inondation", items: [
    'Ne descendez jamais dans une cave, un sous-sol ou un parking souterrain',
    "Ne circulez pas en voiture : 30 cm d'eau suffisent à emporter un véhicule",
    "N'allez pas chercher vos enfants à l'école : ils y sont mis en sécurité",
    'Réfugiez-vous dans les étages et suivez les consignes des autorités (radio, Vigicrues)',
  ] },
];
