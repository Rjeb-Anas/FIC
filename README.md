# File Integrity Checker

Une application web locale pour savoir si le contenu d’un fichier correspond à une version de confiance. Le projet utilise HTML, Tailwind CSS, JavaScript, PHP et, en option, MySQL.

## Lancer le projet sous Windows

1. Clone le dépôt ou extrais le ZIP de GitHub, puis ouvre le dossier qui contient `Lancer.bat`.
2. Double-clique sur **Lancer.bat**. Le lanceur utilise le PHP de XAMPP installé dans `C:\xampp`, ou celui du PATH.
3. Garde la fenêtre du serveur ouverte. Si le navigateur ne s’ouvre pas, va sur [la page locale](http://127.0.0.1:8734/).
4. Ferme la fenêtre du serveur pour l’arrêter.

Apache et MySQL peuvent rester arrêtés pour la première démonstration. Ouvrir directement le fichier HTML ne lance pas PHP.

Pour démarrer depuis un terminal, place-toi dans le dossier du projet et utilise PHP 8 avec cette commande.

```sh
php -d upload_max_filesize=10M -d post_max_size=22M -S 127.0.0.1:8734 -t public
```

## Comparer deux fichiers directement

1. Ouvre le dossier `exemples`. Maintiens **Ctrl** pour sélectionner `original.txt` et `modifie.txt` ensemble, puis glisse-les dans la zone de dépôt. Tu peux aussi les sélectionner dans la fenêtre de choix des fichiers.
2. Clique sur **Comparer les fichiers**. Les deux empreintes SHA-256 apparaissent sous leurs noms. Le message **Contenus différents** signale le changement de montant de 150 DH à 950 DH.
3. Pour tester deux fichiers de dossiers différents, choisis le premier, puis clique sur **Ajouter un deuxième fichier**. Le bouton **Retirer** permet de remplacer un seul des deux fichiers.

Cette comparaison directe ne nécessite aucune référence enregistrée. PHP calcule les deux empreintes avec `calculerEmpreinte` et les compare avec `hash_equals`. La limite est de 10 Mo par fichier.

## Vérifier un seul fichier avec une référence

1. Choisis `exemples/original.txt`. Il contient une commande de **150 DH**. Laisse la référence vide et clique sur **Calculer l’empreinte**.
2. Clique sur **Enregistrer la référence**, puis sur **original.txt** dans « Mes références ». L’empreinte apparaît dans le champ de comparaison.
3. Garde le même fichier et clique sur **Comparer les empreintes**. Le résultat vert indique que les empreintes sont identiques.
4. Conserve la référence et sélectionne `exemples/modifie.txt`. Le montant est passé à **950 DH**. Clique à nouveau sur **Comparer les empreintes**. Le résultat indique que le contenu diffère.

**Exercice.** Fais une copie de l’original, change uniquement son nom et vérifie-la avec la même référence. Le résultat reste vert. Le programme lit les octets du fichier, sans inclure son nom dans le calcul.

## Comprendre le code

Commence par `public/api.php`. Les deux opérations essentielles sont les suivantes.

```php
$hash = hash_file('sha256', $fichier['tmp_name']);
$identique = hash_equals(strtolower($reference), $hash);
```

1. Le navigateur envoie le fichier au serveur local. PHP le place temporairement dans un fichier dont le chemin est fourni par `tmp_name`.
2. `hash_file` lit les octets et produit une empreinte de 256 bits. Comme un caractère hexadécimal représente 4 bits, l’affichage contient 64 caractères.
3. Quand une référence est donnée, le programme vérifie son format et la convertit en minuscules. `hash_equals` renvoie vrai si les deux chaînes sont identiques. Sans référence, le serveur renvoie uniquement le résultat du calcul et laisse le verdict à `null`.
4. JavaScript lit la réponse JSON et affiche le verdict. Le fichier temporaire est supprimé par PHP à la fin de la requête.

| Fichier | Rôle |
| --- | --- |
| `public/index.html` | Formulaire, résultat et liste des références |
| `public/app.js` | Événements, contrôles de saisie, requêtes avec fetch et affichage |
| `public/api.php` | Calcul, comparaison et enregistrement des références |
| `public/style.css` | Couleurs, tailles et adaptation aux petits écrans |
| `public/tailwind.css` | Classes Tailwind déjà compilées, utilisables hors ligne |
| `config.example.php` et `base.sql` | Modèle de configuration et création de la base facultative |

## Garder les références avec MySQL

Par défaut, les références sont temporaires et liées à la session PHP. Pour les retrouver après expiration de la session, active la base de données.

1. Dans XAMPP, démarre **MySQL** et **Apache** pour accéder à phpMyAdmin.
2. Dans [phpMyAdmin](http://localhost/phpmyadmin/), ouvre **Importer**, choisis `base.sql` et lance l’importation. Le script crée la base `integrite_fichiers` et la table `empreintes`.
3. Copie `config.example.php` sous le nom `config.php` si ce dernier n’existe pas. Dans `config.php`, remplace `$utiliserMySQL = false;` par `$utiliserMySQL = true;`. Adapte le port, le nom d’utilisateur et le mot de passe à ta configuration locale. Git ignore ce fichier pour garder tes identifiants privés.
4. Recharge la page. La mention **MySQL** apparaît dans « Mes références ». Enregistre une empreinte et retrouve-la dans la table via phpMyAdmin.

Les références précédemment enregistrées en session ne sont pas transférées. La colonne SHA-256 est unique. Enregistrer un contenu identique sous un autre nom actualise le nom associé.

## Limites

- Utilisation locale et individuelle, jusqu’à 10 Mo par fichier. Les références MySQL sont communes à tous les accès à cette installation. Il n’y a pas de compte utilisateur.
- Conserve une référence obtenue à partir d’un original fiable. Si une personne modifie à la fois le fichier et la référence, la comparaison ne permet pas de repérer cette substitution.
- Un résultat vert signifie que les empreintes correspondent. Il ne garantit ni l’identité de l’auteur ni l’absence de logiciel malveillant.
- Un écart peut aussi venir d’une modification ordinaire, par exemple un retour à la ligne ajouté par un éditeur.
- Le projet est conçu pour une démonstration sur ton PC. Garde les identifiants locaux privés et ne publie pas le serveur de développement sur Internet.
