<?php
// L'application est prévue pour un seul utilisateur, sur son PC.
$config = __DIR__ . '/../config.php';
require is_file($config) ? $config : __DIR__ . '/../config.example.php';
session_start();
header('Content-Type: application/json; charset=utf-8');

function repondre($donnees, $statut = 200) {
    http_response_code($statut);
    echo json_encode($donnees, JSON_INVALID_UTF8_SUBSTITUTE);
    exit;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST' || !isset($_SERVER['HTTP_X_INTEGRITE'])) {
    repondre(['erreur' => 'Requête non autorisée.'], 403);
}

function calculerEmpreinte($fichier) {
    if (!$fichier || $fichier['error'] !== UPLOAD_ERR_OK) {
        repondre(['erreur' => 'Envoi impossible. Choisis un fichier de 10 Mo maximum.'], 400);
    }
    if ($fichier['size'] > 10 * 1024 * 1024) {
        repondre(['erreur' => 'Le fichier dépasse 10 Mo.'], 400);
    }

    // PHP lit le fichier temporaire sans le déplacer dans le dossier du site.
    $hash = hash_file('sha256', $fichier['tmp_name']);
    if ($hash === false) {
        repondre(['erreur' => 'Lecture du fichier impossible.'], 400);
    }

    return $hash;
}

$action = $_POST['action'] ?? '';
if ($action === 'comparer') {
    // Chaque fichier est lu séparément, même si les noms sont identiques.
    $premier = calculerEmpreinte($_FILES['fichier'] ?? null);
    $second = calculerEmpreinte($_FILES['second'] ?? null);
    repondre([
        'sha256' => $premier,
        'sha256Second' => $second,
        'identique' => hash_equals($premier, $second)
    ]);
}

if ($action === 'calculer') {
    $fichier = $_FILES['fichier'] ?? null;
    $hash = calculerEmpreinte($fichier);
    $reference = $_POST['reference'] ?? '';
    if (!is_string($reference) || ($reference !== '' && !preg_match('/^[a-f0-9]{64}$/iD', $reference))) {
        repondre(['erreur' => 'Empreinte de référence invalide.'], 400);
    }

    // Sans référence on affiche seulement le résultat du calcul.
    $identique = null;
    if ($reference !== '') {
        $identique = hash_equals(strtolower($reference), $hash);
    }
    $_SESSION['dernier'] = ['nom' => $fichier['name'], 'sha256' => $hash];
    repondre(['sha256' => $hash, 'identique' => $identique]);
}

if ($action !== 'liste' && $action !== 'enregistrer') {
    repondre(['erreur' => 'Action inconnue.'], 400);
}
$dernier = $_SESSION['dernier'] ?? null;
if ($action === 'enregistrer' && (!$dernier || $dernier['sha256'] !== ($_POST['sha256'] ?? ''))) {
    repondre(['erreur' => 'Relance le calcul avant de sauvegarder.'], 400);
}

// Seuls le nom et l’empreinte sont conservés.
if ($utiliserMySQL) {
    try {
        $pdo = new PDO("mysql:host=$serveur;port=$port;dbname=$base;charset=utf8mb4",
                       $utilisateur, $motDePasse, [PDO::ATTR_ERRMODE => PDO::ERRMODE_EXCEPTION]);
        if ($action === 'enregistrer') {
            $requete = $pdo->prepare('INSERT INTO empreintes (nom, sha256) VALUES (?, ?)
                                     ON DUPLICATE KEY UPDATE nom = VALUES(nom)');
            $requete->execute([$dernier['nom'], $dernier['sha256']]);
        }
        $liste = $pdo->query('SELECT nom, sha256 FROM empreintes ORDER BY id DESC')
                     ->fetchAll(PDO::FETCH_ASSOC);
    } catch (PDOException $erreur) {
        repondre(['erreur' => 'MySQL indisponible. Vérifie config.php et importe base.sql.'], 500);
    }
} else {
    // En mode session, une même empreinte ne crée pas de doublon.
    if ($action === 'enregistrer') {
        $_SESSION['references'][$dernier['sha256']] = $dernier;
    }
    $liste = array_reverse(array_values($_SESSION['references'] ?? []));
}
repondre(['references' => $liste, 'mode' => $utiliserMySQL ? 'MySQL' : 'Session']);
