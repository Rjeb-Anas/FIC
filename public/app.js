// Raccourci pour retrouver un élément du formulaire avec son identifiant.
const champ = id => document.getElementById(id);
const fichier = champ('fichier');
const reference = champ('reference');
const resultat = champ('resultat');
let fichiers = [];

// Envoie les données au serveur PHP installé sur le PC.
async function demander(action, donnees = new FormData()) {
    donnees.set('action', action);
    const reponse = await fetch('api.php', {
        method: 'POST',
        headers: { 'X-Integrite': '1' },
        body: donnees
    });
    const data = await reponse.json();
    if (!reponse.ok) throw new Error(data.erreur);
    return data;
}

function actualiser() {
    resultat.hidden = true;
    champ('erreur').textContent = '';
    const duo = fichiers.length === 2;
    champ('blocReference').hidden = duo;
    champ('ajouter').hidden = fichiers.length !== 1;
    const valeur = reference.value.trim();
    champ('action').textContent = duo ? 'Comparer les fichiers' :
        (valeur ? 'Comparer les empreintes' : 'Calculer l’empreinte');
    champ('effacer').hidden = !valeur;
    champ('aide').textContent = valeur ? valeur.length + ' / 64 caractères' :
        'Laisse ce champ vide pour un simple calcul.';
}

// La sélection peut venir d'un seul dossier ou de deux dossiers différents.
function selectionner(liste) {
    actualiser();
    if (liste.length > 2) {
        champ('erreur').textContent = 'Sélectionne deux fichiers au maximum.';
        return;
    }
    if (liste.some(f => f.size > 10 * 1024 * 1024)) {
        champ('erreur').textContent = 'Chaque fichier doit faire 10 Mo maximum.';
        return;
    }
    fichiers = liste;
    champ('selection').replaceChildren();
    fichiers.forEach((element, index) => {
        const ligne = document.createElement('div');
        const nom = document.createElement('strong');
        nom.textContent = (index + 1) + '. ' + element.name;
        const taille = document.createElement('small');
        taille.textContent = element.size.toLocaleString('fr-FR') + ' octets';
        const retirer = document.createElement('button');
        retirer.type = 'button';
        retirer.textContent = 'Retirer';
        retirer.setAttribute('aria-label', 'Retirer ' + element.name);
        retirer.onclick = () => selectionner(fichiers.filter((_, i) => i !== index));
        ligne.append(nom, taille, retirer);
        champ('selection').append(ligne);
    });
    actualiser();
}

fichier.onchange = () => {
    selectionner([...fichier.files]);
    fichier.value = '';
};
champ('ajouter').onclick = () => champ('second').click();
champ('second').onchange = () => {
    if (champ('second').files.length) selectionner([...fichiers, champ('second').files[0]]);
    champ('second').value = '';
};
reference.oninput = actualiser;
champ('effacer').onclick = () => {
    reference.value = '';
    actualiser();
};

// Chaque bouton de la liste remplit le champ de comparaison.
async function chargerListe(enregistrer = false) {
    const donnees = new FormData();
    donnees.set('sha256', champ('hash').textContent);
    const data = await demander(enregistrer ? 'enregistrer' : 'liste', donnees);
    champ('mode').textContent = data.mode;
    champ('vide').hidden = data.references.length > 0;
    champ('liste').replaceChildren();
    for (const ref of data.references) {
        const bouton = document.createElement('button');
        bouton.textContent = ref.nom;
        bouton.title = ref.sha256;
        const detail = document.createElement('small');
        detail.textContent = ref.sha256.slice(0, 16) + '… · Utiliser';
        bouton.append(detail);
        bouton.onclick = () => {
            if (fichiers.length === 2) {
                champ('erreur').textContent = 'Retire un fichier pour utiliser une référence enregistrée.';
                champ('selection').scrollIntoView({block: 'center'});
                return;
            }
            reference.value = ref.sha256;
            actualiser();
            fichier.focus();
        };
        champ('liste').append(bouton);
    }
}

function afficherErreur(erreur) {
    champ('erreur').textContent = erreur.message;
}

champ('analyse').onsubmit = async evenement => {
    evenement.preventDefault();
    actualiser();
    const [choix, second] = fichiers;
    const valeur = second ? '' : reference.value.trim();
    if (!choix) {
        champ('erreur').textContent = 'Choisis un ou deux fichiers pour commencer.';
        return;
    }
    if (valeur && !/^[a-f0-9]{64}$/i.test(valeur)) {
        champ('erreur').textContent = 'La référence doit contenir 64 caractères de 0 à 9 ou de A à F.';
        return;
    }

    const donnees = new FormData();
    donnees.set('fichier', choix);
    if (second) donnees.set('second', second);
    else donnees.set('reference', valeur);
    champ('lancer').disabled = true;
    try {
        const data = await demander(second ? 'comparer' : 'calculer', donnees);
        if (choix !== fichiers[0] || second !== fichiers[1] || (!second && valeur !== reference.value.trim())) return;
        resultat.className = '';
        let titre = 'Empreinte SHA-256 calculée';
        if (data.identique === true) {
            titre = second ? 'Contenus identiques' : 'Empreintes identiques · Fichier conforme';
            resultat.className = 'ok';
        } else if (data.identique === false) {
            titre = second ? 'Contenus différents' : 'Empreintes différentes · Contenu différent de la référence';
            resultat.className = 'alerte';
        }
        champ('verdict').textContent = titre;
        champ('premierNom').textContent = second ? '1. ' + choix.name : '';
        champ('hash').textContent = data.sha256;
        champ('secondResultat').hidden = !second;
        champ('secondNom').textContent = second ? '2. ' + second.name : '';
        champ('hashSecond').textContent = data.sha256Second || '';
        champ('copier').textContent = second ? 'Copier les deux empreintes' : 'Copier';
        champ('sauver').hidden = Boolean(second) || data.identique === false;
        champ('sauver').disabled = false;
        champ('sauver').textContent = 'Enregistrer la référence';
        resultat.hidden = false;
        resultat.scrollIntoView({block: 'nearest'});
    } catch (erreur) {
        afficherErreur(erreur);
    } finally {
        champ('lancer').disabled = false;
    }
};

champ('sauver').onclick = async () => {
    try {
        await chargerListe(true);
        champ('sauver').textContent = 'Référence enregistrée';
        champ('sauver').disabled = true;
    } catch (erreur) {
        afficherErreur(erreur);
    }
};

champ('copier').onclick = async () => {
    try {
        let texte = champ('hash').textContent;
        if (fichiers.length === 2) texte += '\n' + champ('hashSecond').textContent;
        await navigator.clipboard.writeText(texte);
        champ('copier').textContent = 'Copié !';
    } catch {
        champ('erreur').textContent = 'Sélectionne l’empreinte et copie-la manuellement.';
    }
};

actualiser();
chargerListe().catch(afficherErreur);
