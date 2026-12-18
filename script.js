'use strict';

const TAILLE_MAX = 10 * 1024 * 1024; // 10 Mo par fichier
const zones = document.querySelectorAll('.zone');
const comparer = document.getElementById('comparer');
const erreur = document.getElementById('erreur');
const resultat = document.getElementById('resultat');
let fichiers = [null, null];

// Tout changement de fichier invalide le résultat précédent.
function afficherSelection() {
    erreur.textContent = '';
    resultat.hidden = true;
    resultat.querySelectorAll('b,code').forEach(element => element.textContent = '');
    zones.forEach((zone, i) => {
        const fichier = fichiers[i];
        zone.classList.toggle('choisi', Boolean(fichier));
        zone.querySelector('strong').textContent = fichier ? fichier.name : 'Choisir un fichier';
        zone.querySelector('small').textContent = fichier
            ? fichier.size.toLocaleString('fr-FR') + ' octets · Cliquer pour changer'
            : 'Tous formats · 10 Mo maximum';
    });
}

// Les deux zones acceptent une sélection individuelle ou une paire de fichiers.
zones.forEach((zone, i) => {
    const champ = zone.querySelector('input');
    champ.onchange = () => {
        const choix = Array.from(champ.files);
        champ.value = '';
        if (!choix.length) return;
        if (choix.length > 2 || choix.some(f => f.size > TAILLE_MAX)) {
            fichiers = [null, null];
            afficherSelection();
            erreur.textContent = 'Choisis deux fichiers au maximum, de 10 Mo chacun ou moins.';
            return;
        }
        if (choix.length === 2) fichiers = choix;
        else {
            fichiers = fichiers.slice();
            fichiers[i] = choix[0];
        }
        afficherSelection();
    };
});

// Les noms d’origine restent dans la page. PHP reçoit uniquement des noms génériques.
async function comparerSurServeur(selection) {
    const donnees = new FormData();
    donnees.append('premier', selection[0], 'premier.bin');
    donnees.append('second', selection[1], 'second.bin');
    const reponse = await fetch('./comparer.php', {
        method: 'POST',
        headers: { 'X-Integrite': '1' },
        body: donnees
    });
    if (reponse.status === 413) throw new Error('Envoi trop volumineux pour le serveur. Essaie deux fichiers plus petits.');
    if (!reponse.headers.get('content-type')?.includes('application/json')) {
        throw new Error('Réponse inattendue. Vérifie que comparer.php est accessible sur le serveur.');
    }
    const data = await reponse.json();
    if (!reponse.ok) throw new Error(data.erreur || 'La comparaison a échoué.');
    return data;
}

comparer.onclick = async () => {
    afficherSelection();
    if (!fichiers[0] || !fichiers[1]) {
        erreur.textContent = 'Sélectionne deux fichiers avant de comparer.';
        return;
    }
    if (location.protocol === 'file:') {
        erreur.textContent = 'Ouvre cette page depuis un serveur PHP pour comparer les fichiers.';
        return;
    }
    const selection = fichiers;
    comparer.disabled = true;
    comparer.querySelector('span').textContent = 'Comparaison en cours…';
    try {
        const { empreintes, identiques } = await comparerSurServeur(selection);
        // Ignorer un calcul si la sélection a changé entre-temps.
        if (selection !== fichiers) return;
        resultat.classList.toggle('different', !identiques);
        resultat.querySelector('h2').textContent = identiques ? 'Contenus identiques' : 'Contenus différents';
        resultat.querySelectorAll('b').forEach((nom, i) => nom.textContent = (i + 1) + '. ' + selection[i].name);
        resultat.querySelectorAll('code').forEach((code, i) => code.textContent = empreintes[i]);
        resultat.hidden = false;
        resultat.scrollIntoView({block:'nearest'});
    } catch (e) {
        if (selection === fichiers) erreur.textContent = e instanceof TypeError
            ? 'Impossible de joindre le serveur PHP. Vérifie ta connexion.'
            : e.message;
    } finally {
        comparer.disabled = false;
        comparer.querySelector('span').textContent = 'Comparer les fichiers';
    }
};

document.getElementById('reset').onclick = () => {
    fichiers = [null, null];
    afficherSelection();
};
