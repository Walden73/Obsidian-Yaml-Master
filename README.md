<img src="https://raw.githubusercontent.com/Walden73/Obsidian-Yaml-Master/HEAD/.github/readme/icon.png" width="112" alt="YAML Master">

# YAML Master (Obsidian Plugin)

Un plugin **gratuit et open source** pour [Obsidian](https://obsidian.md) permettant de visualiser, filtrer, ajouter, modifier, transférer et supprimer les propriétés (en-têtes YAML / *frontmatter*) de toutes les notes de votre coffre depuis un panneau latéral dédié.

![YAML Master – démo](https://raw.githubusercontent.com/Walden73/Obsidian-Yaml-Master/HEAD/.github/readme/demo.gif)

## Fonctionnalités

- **Vue globale des propriétés YAML** : liste toutes les clés présentes dans le coffre avec le nombre de fichiers concernés et leurs valeurs.
- **Recherche en direct** : filtrage instantané par **nom de clé** et/ou par **valeur**.
- **Modes d'affichage** : bascule entre *Listes entières* et *Valeurs séparées* (utile pour les clés à valeurs multiples séparées par des virgules).
- **Pastilles de couleur** : classement visuel (rouge, jaune, vert, bleu) avec filtres rapides et mémorisation des clés repliées.
- **Actions sûres sur le coffre** :
  - Ajouter une clé sur tout le coffre ou uniquement sur la note active (avec détection automatique des nombres et booléens).
  - Éditer ou transférer une valeur vers une autre clé (gestion adaptée des `tags` : espaces remplacés par `-`, mise en tableau sans doublons).
  - Supprimer une clé ou une valeur via l'API officielle `processFrontMatter` d'Obsidian (ne touche jamais au corps de la note).
- **Icône dédiée** dans le ruban et commande `Ouvrir YAML Master`.

## Installation manuelle dans Obsidian

1. Téléchargez les fichiers `main.js`, `manifest.json` et `styles.css` depuis ce dépôt (ou une release GitHub).
2. Placez-les dans le dossier de votre coffre :
   ```text
   <VotreCoffre>/.obsidian/plugins/yaml-master/
   ```
3. Dans Obsidian, ouvrez **Paramètres → Plugins communautaires**, rechargez la liste puis activez **YAML Master**.

## Développement & Tests

Prérequis : **Node.js 20+** (pour le lanceur de tests intégré).

```bash
# Compiler main.ts -> main.js
npm run build

# Vérifier les types TypeScript
npm run typecheck

# Lancer les tests automatiques
npm test
```

## Auteur

**FluXart Studio** — [https://fluxart.fr/](https://fluxart.fr/)  
Dépôt : [https://github.com/Walden73/Obsidian-Yaml-Master](https://github.com/Walden73/Obsidian-Yaml-Master)

## Licence

Ce projet est distribué sous licence **MIT**. Voir le fichier [LICENSE](LICENSE) pour plus de détails.
