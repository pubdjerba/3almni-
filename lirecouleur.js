const LireCouleurSimule = {
    // Graphèmes complexes (sons complexes à ne jamais séparer)
    graphemesInseparables: [
        'ch', 'ph', 'gn', 'th', 'sh',
        'ou', 'au', 'eau', 'ai', 'ei', 'oi', 'ui', 'eu', 'oeu', 'eur',
        'an', 'en', 'in', 'on', 'un', 'am', 'em', 'im', 'om',
        'ain', 'ein', 'oin', 'ien', 'ian',
        'er', 'ez', 'et', 'es', 'ey',
        'qu', 'gu',
        'ill', 'ail', 'eil', 'euil', 'ouil'
    ],

    // Groupes consonantiques qui restent ensemble
    groupesConsonantiques: [
        'bl', 'br', 'cl', 'cr', 'dr', 'fl', 'fr', 'gl', 'gr',
        'pl', 'pr', 'tr', 'vr', 'sp', 'st', 'sc', 'sm', 'sn'
    ],

    // Exceptions et mots irréguliers
    exceptions: {
        'oignon': ['oi', 'gnon'],
        'monsieur': ['mon', 'sieur'],
        'femme': ['fe', 'mme'],
        'ville': ['vi', 'lle'],
        'fille': ['fi', 'lle'],
        'famille': ['fa', 'mi', 'lle'],
        'hier': ['hier'],
        'hier': ['hier'],
        'août': ['août']
    },

    // Vérifier si une lettre est une voyelle
    isVoyelle: function (l) {
        if (!l) return false;
        return "aeiouyàâäæéèêëîïôöûüùÿ".includes(l.toLowerCase());
    },

    // Vérifier si c'est une consonne
    isConsonne: function (l) {
        if (!l) return false;
        return /[bcçdfghjklmnpqrstvwxz]/i.test(l);
    },

    // Détecter un graphème à partir de la position i
    detecterGrapheme: function (lettres, i) {
        for (let len = 4; len >= 2; len--) {
            if (i + len > lettres.length) continue;
            const grapheme = lettres.slice(i, i + len).join('').toLowerCase();
            if (this.graphemesInseparables.includes(grapheme)) {
                return { grapheme: lettres.slice(i, i + len).join(''), longueur: len };
            }
        }
        return null;
    },

    // Détecter un groupe consonantique
    detecterGroupeConsonantique: function (lettres, i) {
        if (i + 2 > lettres.length) return null;
        const groupe = (lettres[i] + lettres[i + 1]).toLowerCase();
        if (this.groupesConsonantiques.includes(groupe)) {
            return { groupe: lettres[i] + lettres[i + 1], longueur: 2 };
        }
        return null;
    },

    // Vérifier si un 'e' est muet
    estEMuet: function (lettres, i) {
        const lettre = lettres[i];
        if (!lettre || lettre.toLowerCase() !== 'e') return false;

        if (i === lettres.length - 1) return true;
        if (i === lettres.length - 2 && lettres[i + 1].toLowerCase() === 's') return true;
        if (i === lettres.length - 3 &&
            lettres[i + 1].toLowerCase() === 'n' &&
            lettres[i + 2].toLowerCase() === 't') return true;

        return false;
    },

    // Compter les voyelles consécutives
    compterVoyellesConsecutives: function (lettres, debut) {
        let count = 0;
        for (let i = debut; i < lettres.length && this.isVoyelle(lettres[i]); i++) {
            count++;
        }
        return count;
    },

    // Segmenter un mot en syllabes
    segmenterMot: function (mot) {
        if (!mot || mot.length === 0) return [];

        const motLower = mot.toLowerCase();
        if (this.exceptions[motLower]) {
            return this.exceptions[motLower];
        }

        let syllabes = [];
        let courant = "";
        let lettres = mot.split('');
        let i = 0;

        while (i < lettres.length) {
            // Vérifier si on a un graphème complexe
            const grapheme = this.detecterGrapheme(lettres, i);
            if (grapheme) {
                courant += grapheme.grapheme;
                i += grapheme.longueur;

                // Si le graphème contient une voyelle
                if (grapheme.grapheme.split('').some(l => this.isVoyelle(l))) {
                    const suivant = lettres[i];
                    const apresSuivant = lettres[i + 1];

                    if (!suivant) {
                        syllabes.push(courant);
                        courant = "";
                        continue;
                    }

                    // Voyelle + Consonne + Voyelle
                    if (this.isConsonne(suivant) && apresSuivant && this.isVoyelle(apresSuivant)) {
                        const groupe = this.detecterGroupeConsonantique(lettres, i);
                        if (!groupe) {
                            syllabes.push(courant);
                            courant = "";
                        }
                    }
                    // Voyelle + deux consonnes
                    else if (this.isConsonne(suivant) && apresSuivant && this.isConsonne(apresSuivant)) {
                        const groupe = this.detecterGroupeConsonantique(lettres, i);

                        if (groupe) {
                            syllabes.push(courant);
                            courant = "";
                        } else {
                            courant += suivant;
                            syllabes.push(courant);
                            courant = "";
                            i++;
                        }
                    }
                }
                continue;
            }

            // Traitement lettre par lettre
            const lettreActuelle = lettres[i];
            courant += lettreActuelle;

            if (this.isVoyelle(lettreActuelle)) {
                const suivant = lettres[i + 1];
                const apresSuivant = lettres[i + 2];

                if (!suivant) {
                    syllabes.push(courant);
                    courant = "";
                    i++;
                    continue;
                }

                // Voyelle + Consonne + Voyelle
                if (this.isConsonne(suivant) && apresSuivant && this.isVoyelle(apresSuivant)) {
                    const groupe = this.detecterGroupeConsonantique(lettres, i + 1);
                    if (!groupe) {
                        syllabes.push(courant);
                        courant = "";
                    }
                }
                // Voyelle + deux consonnes identiques
                else if (this.isConsonne(suivant) && suivant.toLowerCase() === (apresSuivant || '').toLowerCase()) {
                    courant += suivant;
                    syllabes.push(courant);
                    courant = "";
                    i++;
                }
                // Voyelle + deux consonnes différentes
                else if (this.isConsonne(suivant) && apresSuivant && this.isConsonne(apresSuivant)) {
                    const groupe = this.detecterGroupeConsonantique(lettres, i + 1);

                    if (groupe) {
                        syllabes.push(courant);
                        courant = "";
                    } else {
                        courant += suivant;
                        syllabes.push(courant);
                        courant = "";
                        i++;
                    }
                }
            }

            i++;
        }

        if (courant) syllabes.push(courant);

        return syllabes.filter(s => s && s.length > 0);
    },

    // Coloration avancée (Texte ou Fond, Muettes ou non)
    colorer: function (texte, options) {
        if (!texte) return '';

        // Options par défaut
        const opts = options || {};
        const couleurs = opts.couleurs || ['#2c3e50', '#e74c3c'];
        const type = opts.type || 'text'; // 'text' ou 'background'
        const marquerMuettes = opts.marquerMuettes || false;

        return texte.split(/(\s+|[,;.!?:«»"'()—\-\[\]])/).map(token => {
            if (!token) return '';

            if (/^\s+$|^[,;.!?:«»"'()—\-\[\]]$/.test(token)) {
                return token;
            }

            const syllabes = this.segmenterMot(token);
            if (syllabes.length === 0) return token;

            // Pour le suivi des lettres muettes (synchronisation avec le mot d'origine)
            const lettresMot = token.split('');
            let globalIdx = 0;

            return syllabes.map((s, i) => {
                let contenu = s;

                // Identification et marquage des lettres muettes
                if (marquerMuettes) {
                    contenu = s.split('').map(char => {
                        // Utilisation de la fonction estEMuet existante
                        const isMuet = this.estEMuet(lettresMot, globalIdx);
                        globalIdx++; // Avancer l'index global

                        if (isMuet) {
                            // Lettre muette : gris clair et légèrement transparent
                            return `<span class="muette" style="color: #bdc3c7; opacity: 0.7;">${char}</span>`;
                        }
                        return char;
                    }).join('');
                } else {
                    globalIdx += s.length;
                }

                // Application du style
                const couleur = couleurs[i % couleurs.length];

                if (type === 'background') {
                    // Mode Imprégnation : texte noir sur fond coloré
                    return `<span style="background-color: ${couleur}; color: #000; border-radius: 3px; padding: 0 1px;">${contenu}</span>`;
                } else {
                    // Mode Classique : texte coloré
                    return `<span style="color: ${couleur}">${contenu}</span>`;
                }
            }).join('');
        }).join('');
    },

    // Version avec presets de styles étendus
    colorerAvecStyle: function (texte, styleName) {
        if (!texte) return '';

        const styles = {
            // Styles basiques
            'alternance': { type: 'text', couleurs: ['#2c3e50', '#e74c3c'], marquerMuettes: false },
            'bleu-rouge': { type: 'text', couleurs: ['#3498db', '#e74c3c'], marquerMuettes: false },
            'arc-en-ciel': { type: 'text', couleurs: ['#e74c3c', '#f39c12', '#2ecc71', '#3498db', '#9b59b6'], marquerMuettes: false },
            'pastel': { type: 'text', couleurs: ['#ff6b6b', '#4ecdc4', '#45b7d1', '#f7b731', '#5f27cd'], marquerMuettes: false },

            // Nouveaux modes avancés
            'syllabes-muettes': {
                type: 'text',
                couleurs: ['#2980b9', '#d35400'],
                marquerMuettes: true
            },
            'impregnation': {
                type: 'background',
                couleurs: ['#fff3cd', '#d1e7dd'], // Alternance Fond Jaune / Fond Vert
                marquerMuettes: true
            }
        };

        const config = styles[styleName] || styles['alternance'];
        return this.colorer(texte, config);
    },

    // Afficher en HTML avec container
    afficherHTML: function (texte, style) {
        const contenu = this.colorerAvecStyle(texte, style || 'alternance');
        return `<div style="font-family: Arial, sans-serif; font-size: 18px; line-height: 1.6; padding: 20px;">${contenu}</div>`;
    }
};

// Tests complets et démonstration
console.log("=== TESTS DE SEGMENTATION ===\n");

const testsMots = [
    "petite", "pomme", "cheval", "champignon", "maison",
    "abricot", "tableau", "principe", "extraordinaire",
    "papillon", "grenouille", "pharmacie", "montagne",
    "chocolat", "problème", "spectacle", "construction",
    "orange", "banane", "fraise", "cerise"
];

testsMots.forEach(mot => {
    try {
        const syllabes = LireCouleurSimule.segmenterMot(mot);
        const syllabique = syllabes.join('-');
        console.log(`${mot.padEnd(20)} → ${syllabique.padEnd(25)} (${syllabes.length} syllabe${syllabes.length > 1 ? 's' : ''})`);
    } catch (e) {
        console.log(`${mot.padEnd(20)} → ERREUR: ${e.message}`);
    }
});

// Exemples de phrases avec les nouveaux modes
console.log("\n=== EXEMPLES DE PHRASES ===\n");

const phrases = [
    "La petite grenouille verte saute dans l'eau.",
    "Le chocolat noir est délicieux et sucré.",
    "Les enfants jouent dans le jardin fleuri."
];

phrases.forEach(phrase => {
    console.log(`\nPhrase: "${phrase}"`);
    console.log("1. Alternance simple:   ", LireCouleurSimule.colorerAvecStyle(phrase, 'alternance'));
    console.log("2. Syllabes + Muettes:  ", LireCouleurSimule.colorerAvecStyle(phrase, 'syllabes-muettes'));
    console.log("3. Imprégnation (fond): ", LireCouleurSimule.colorerAvecStyle(phrase, 'impregnation'));
});

