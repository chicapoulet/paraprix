# Paraprix — prototype de présentation

Application mobile de démonstration (assurance habitation et alertes inondation).
Tout est fictif : assureurs, offres, contrats, risques et alertes. Aucune donnée n'est envoyée sur Internet.

## Lancer l'application

Double-cliquer sur **`Lancer Paraprix.bat`**.
L'app s'ouvre dans sa propre fenêtre, au format téléphone. Il faut Microsoft Edge (présent sur tout Windows 10/11) ou Google Chrome. Rien à installer.
Pour la déplacer sur une clé USB ou un autre PC, copier tout le dossier.

## Installer l'app sur un téléphone

Adresse : **https://chicapoulet.github.io/paraprix/**

- **Android (Chrome)** : ouvrir l'adresse, menu ⋮ → **Ajouter à l'écran d'accueil** (ou **Installer l'application**).
- **iPhone (Safari)** : ouvrir l'adresse, bouton Partager → **Sur l'écran d'accueil**. Les notifications ne marchent qu'une fois l'app ajoutée à l'écran d'accueil (iOS 16.4 ou plus).

L'app s'ouvre alors en plein écran comme une vraie app. Au premier « Tester une alerte », accepter les notifications : l'alerte arrive en vraie notification du téléphone, même si l'app est en arrière-plan. La session reste ouverte : l'app se reconnecte toute seule jusqu'à « Se déconnecter ».

## Compte de démonstration

| E-mail | Mot de passe | Profil |
|---|---|---|
| `maya14@gmail.com` | `maya` | Maya Laurent, appartement au rez-de-chaussée avec cave, propriétaire en copropriété, 14 avenue Anatole France, 94190 Villeneuve-Saint-Georges (zone rouge, crue de l'Yerres), contrat Nuvéa Essentiel à 31,90 €/mois |

Les nouveaux comptes : seuls l'e-mail et le mot de passe (haché) sont enregistrés pour se reconnecter. L'adresse et le contrat restent en mémoire le temps de la session ; à la reconnexion suivante, l'app redemande le logement.

## Déroulé conseillé pour la présentation

1. Se connecter avec Maya → écran « Adaptation à votre lieu de vie ».
2. Accueil : risque inondation précis du logement (zone PPRI, cours d'eau, hauteur d'eau).
3. **Tester une alerte** (accueil ou onglet Alertes) → la notification arrive 5 s plus tard → la toucher.
4. Alerte : onglet « Se protéger » (check-list) puis « Mon assurance » (conseils selon le contrat).
5. Onglet Contrat : score de couverture et points faibles.
6. Onglet Comparer : 36 offres classées pour l'adresse, détail d'une offre, « Choisir cette offre ».
7. Inscription : à l'étape 3, « Importer mon contrat » et choisir un PDF du dossier `contrats-test`.

## Fichiers

- `app/` : l'application (`index.html`, `css/style.css`, `js/data.js` données fictives, `js/logic.js` calculs, `js/app.js` interface).
- `contrats-test/` : 3 contrats PDF fictifs à importer dans l'app.
- `outils/generer-contrats.bat` : régénère ces PDF depuis `outils/contrat.html` et `app/js/data.js`.
- `tests/logique.test.js` : vérifie les calculs (`node tests/logique.test.js`, Node.js requis uniquement pour ce test).

Pour changer le compte de démo, les assureurs ou les conseils : modifier `app/js/data.js`.
