# File Integrity Checker

Application web de comparaison de deux fichiers par empreintes SHA-256. PHP calcule les deux empreintes et les compare. La page affiche le résultat ainsi que les deux valeurs hexadécimales.

**Prérequis** — PHP 8 avec envoi de fichiers activé et navigateur avec JavaScript. Aucune base de données, dépendance externe ou compilation.

## Structure

| Fichier | Rôle |
| --- | --- |
| `index.html` | Sélection des deux fichiers et affichage du verdict |
| `style.css` | Présentation sur ordinateur et mobile |
| `script.js` | Validation de la sélection, envoi des fichiers et affichage de la réponse |
| `comparer.php` | Contrôle des envois, calcul SHA-256 et comparaison |
| `README.md` | Guide d’installation et de vérification |

## Installation sur InfinityFree

1. Décompressez le ZIP et sauvegardez l’ancienne version du site.
2. Ouvrez le dossier `htdocs` associé au domaine. Placez-y les quatre fichiers ci-dessous, sans créer de sous-dossier. Gardez le README avec les sources.

```text
htdocs/
├── index.html
├── style.css
├── script.js
└── comparer.php
```

3. Remplacez l’ancienne page de redirection vers `/public/`. Si un ancien `index.php` prend la priorité, conservez-en une copie hors du dossier public puis retirez-le de la racine du site.
4. Ouvrez le domaine en HTTPS, actualisez avec **Ctrl + F5** et essayez deux petits fichiers de test. Aucun paramètre MySQL n’est nécessaire.

Après la migration, vérifiez que les anciennes pages PHP, les fichiers de configuration et les sauvegardes ne restent pas accessibles dans le répertoire public.

## Essai sur ordinateur

Depuis le dossier contenant `index.html`, lancez le serveur de développement de PHP.

```sh
php -d upload_max_filesize=10M -d post_max_size=22M -S 127.0.0.1:8734
```

Ouvrez [la page locale](http://127.0.0.1:8734/). Sous Windows avec XAMPP, remplacez `php` par `C:\xampp\php\php.exe` si la commande est introuvable. Pour arrêter le serveur, utilisez **Ctrl + C**. Un double-clic sur le HTML seul ne lance pas PHP.

## Utilisation et tests

Déposez deux fichiers dans une zone ou choisissez un fichier de chaque côté. Cliquez sur **Comparer les fichiers**. Utilisez **Réinitialiser** pour effacer la sélection et le verdict.

| Test | Résultat attendu |
| --- | --- |
| Un fichier et sa copie renommée | Contenus identiques |
| Une copie dont un caractère a changé | Contenus différents |
| Deux fichiers vides | Contenus identiques |
| Un seul fichier sélectionné | Demande de sélectionner deux fichiers |
| Plus de deux fichiers ou un fichier de plus de 10 Mo | Sélection refusée |

## Fonctionnement et confidentialité

Le navigateur envoie les fichiers par une requête POST à `comparer.php`, sous les noms génériques `premier.bin` et `second.bin`. Les noms d’origine restent dans le navigateur. PHP vérifie les deux fichiers temporaires, calcule chaque empreinte avec `hash_file('sha256', ...)` puis compare les empreintes avec `hash_equals()`.

Le serveur reçoit le contenu des fichiers. Utilisez HTTPS et évitez les documents confidentiels sur un hébergement public. L’application ne conserve aucune copie permanente et ne crée aucun historique. PHP nettoie normalement ses fichiers temporaires à la fin de la requête. Réinitialiser l’affichage ne peut pas annuler un envoi déjà effectué.

Une empreinte identique indique une correspondance de contenu. Pour vérifier l’intégrité d’une copie, choisissez une référence fiable. Cette comparaison ne vérifie ni l’identité de l’auteur ni la présence de logiciels malveillants.

## Dépannage

| Symptôme | Vérification |
| --- | --- |
| Erreur 403 à l’accueil | Vérifiez le nom en minuscules et le chemin `htdocs/index.html`. |
| Réponse inattendue | Vérifiez que `comparer.php` est à côté de `index.html` et que PHP est actif. Utilisez la page d’accueil pour lancer la comparaison. |
| Échec pour les gros fichiers | L’application accepte 10 Mo par fichier. Les limites de l’hébergeur peuvent être inférieures. Vérifiez `upload_max_filesize` pour chaque fichier et `post_max_size` pour l’envoi complet. |
