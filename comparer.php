<?php
declare(strict_types=1);

// Le traitement ne nécessite ni compte, ni session, ni base de données.
header('Content-Type: application/json; charset=utf-8');
header('Cache-Control: no-store');
header('X-Content-Type-Options: nosniff');
ini_set('display_errors', '0');

const TAILLE_MAX = 10 * 1024 * 1024;

function erreur(string $message, int $statut = 400): void
{
    http_response_code($statut);
    echo json_encode(['erreur' => $message], JSON_UNESCAPED_UNICODE);
    exit;
}

function empreinte(string $champ): string
{
    $fichier = $_FILES[$champ] ?? null;
    if (!$fichier || !is_int($fichier['error'])) {
        erreur('Sélectionne deux fichiers valides.');
    }
    if (in_array($fichier['error'], [UPLOAD_ERR_INI_SIZE, UPLOAD_ERR_FORM_SIZE], true)
        || $fichier['size'] > TAILLE_MAX) {
        erreur('Un fichier dépasse la limite autorisée.', 413);
    }
    if ($fichier['error'] !== UPLOAD_ERR_OK || !is_uploaded_file($fichier['tmp_name'])) {
        erreur('Envoi incomplet. Sélectionne à nouveau les deux fichiers.');
    }

    // Lecture directe du fichier temporaire, sans déplacement vers le site.
    $hash = hash_file('sha256', $fichier['tmp_name']);
    if ($hash === false) {
        erreur('Le serveur ne peut pas lire le fichier.', 500);
    }
    return $hash;
}

if ($_SERVER['REQUEST_METHOD'] !== 'POST') {
    header('Allow: POST');
    erreur('Utilise le formulaire de comparaison.', 405);
}
if (($_SERVER['HTTP_X_INTEGRITE'] ?? '') !== '1') {
    erreur('Requête non autorisée.', 403);
}
if (empty($_FILES)) {
    erreur('Aucun fichier reçu. Vérifie la taille totale de l’envoi et les limites PHP.');
}
if (count($_FILES) !== 2) {
    erreur('Deux fichiers sont nécessaires.');
}

$premier = empreinte('premier');
$second = empreinte('second');
echo json_encode([
    'identiques' => hash_equals($premier, $second),
    'empreintes' => [$premier, $second]
]);
