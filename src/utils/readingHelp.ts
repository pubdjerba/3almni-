
interface ColoringOptions {
    couleurs?: string[];
    type?: 'text' | 'background';
    marquerMuettes?: boolean;
}

interface StyleConfig extends ColoringOptions {
    name?: string;
}

export const LireCouleurSimule = {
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

    // Exceptions courantes (dictionnaire partiel)
    exceptions: {
        'oignon': ['oi', 'gnon'],
        'monsieur': ['mon', 'sieur'],
        'femme': ['fe', 'mme'],
        'ville': ['vi', 'lle'],
        'fille': ['fi', 'lle'],
        'famille': ['fa', 'mi', 'lle'],
        'hier': ['hier'],
        'août': ['août'],
        'compte': ['comp', 'te'],
        'sculpture': ['sculp', 'tu', 're']
    } as Record<string, string[]>,

    // Vérifier si une lettre est une voyelle
    isVoyelle(l: string): boolean {
        if (!l) return false;
        return "aeiouyàâäæéèêëîïôöûüùÿ".includes(l.toLowerCase());
    },

    // Vérifier si c'est une consonne
    isConsonne(l: string): boolean {
        if (!l) return false;
        return /[bcçdfghjklmnpqrstvwxz]/i.test(l);
    },

    // Détecter un graphème à partir de la position i
    detecterGrapheme(lettres: string[], i: number): { grapheme: string, longueur: number } | null {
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
    detecterGroupeConsonantique(lettres: string[], i: number): { groupe: string, longueur: number } | null {
        if (i + 2 > lettres.length) return null;
        const groupe = (lettres[i] + lettres[i + 1]).toLowerCase();
        if (this.groupesConsonantiques.includes(groupe)) {
            return { groupe: lettres[i] + lettres[i + 1], longueur: 2 };
        }
        return null;
    },

    // Vérifier si un 'e' est muet (heuristique simple)
    estEMuet(lettres: string[], i: number): boolean {
        const lettre = lettres[i];
        if (!lettre || lettre.toLowerCase() !== 'e') return false;

        // "e" en fin de mot (ex: petite)
        if (i === lettres.length - 1) return true;

        // "es" en fin de mot (ex: petites)
        if (i === lettres.length - 2 && lettres[i + 1].toLowerCase() === 's') return true;

        // "ent" en fin de mot (souvent muet pour les verbes - approximation)
        if (i === lettres.length - 3 &&
            lettres[i + 1].toLowerCase() === 'n' &&
            lettres[i + 2].toLowerCase() === 't') return true;

        return false;
    },

    // Segmenter un mot en syllabes
    segmenterMot(mot: string): string[] {
        if (!mot || mot.length === 0) return [];

        const motLower = mot.toLowerCase();
        if (this.exceptions[motLower]) {
            return this.exceptions[motLower];
        }

        let syllabes: string[] = [];
        let courant = "";
        let lettres = mot.split('');
        let i = 0;

        while (i < lettres.length) {
            // Vérifier si on a un graphème complexe
            const grapheme = this.detecterGrapheme(lettres, i);
            if (grapheme) {
                courant += grapheme.grapheme;
                i += grapheme.longueur;

                // Logique simplifiée pour couper après voyelle
                if (grapheme.grapheme.split('').some(l => this.isVoyelle(l))) {
                    // Check context to see if we should split
                    const suivant = lettres[i];
                    const apresSuivant = lettres[i + 1];

                    if (suivant && this.isConsonne(suivant)) {
                        if (!apresSuivant || this.isVoyelle(apresSuivant)) {
                            // V + C + V => Coupe avant C
                            syllabes.push(courant);
                            courant = "";
                        } else if (this.isConsonne(apresSuivant)) {
                            // V + C + C
                            const groupe = this.detecterGroupeConsonantique(lettres, i);
                            if (groupe) {
                                // V + GR => Coupe avant GR
                                syllabes.push(courant);
                                courant = "";
                            } else {
                                // V + C - C => Coupe entre les C (on prend la première C)
                                courant += suivant;
                                syllabes.push(courant);
                                courant = "";
                                i++;
                            }
                        }
                    } else if (!suivant) {
                        syllabes.push(courant);
                        courant = "";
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
                } else if (this.isConsonne(suivant)) {
                    if (apresSuivant && this.isVoyelle(apresSuivant)) {
                        // V - CV
                        syllabes.push(courant);
                        courant = "";
                    } else if (apresSuivant && this.isConsonne(apresSuivant)) {
                        const groupe = this.detecterGroupeConsonantique(lettres, i + 1);
                        if (groupe) {
                            // V - CC (group)
                            syllabes.push(courant);
                            courant = "";
                        } else if ((suivant.toLowerCase() === apresSuivant.toLowerCase())) {
                            // Double consonne : on coupe entre les deux
                            courant += suivant;
                            syllabes.push(courant);
                            courant = "";
                            i++;
                        } else {
                            // Deux consonnes différentes : on coupe après la première
                            courant += suivant;
                            syllabes.push(courant);
                            courant = "";
                            i++;
                        }
                    }
                }
            }
            i++;
        }

        if (courant) syllabes.push(courant);

        return syllabes.filter(s => s && s.length > 0);
    },

    // Coloration avancée (Texte ou Fond, Muettes ou non)
    colorer(texte: string, options: ColoringOptions = {}): string {
        if (!texte) return '';

        const couleurs = options.couleurs || ['#2c3e50', '#e74c3c'];
        const type = options.type || 'text';
        const marquerMuettes = options.marquerMuettes || false;

        // Regex pour séparer les mots en gardant la ponctuation
        return texte.split(/(\s+|[,;.!?:«»"'()—\-\[\]])/).map(token => {
            if (!token) return '';

            // Si c'est de la ponctuation ou des espaces, on renvoie tel quel
            if (/^\s+$|^[,;.!?:«»"'()—\-\[\]]$/.test(token)) {
                return token;
            }

            const syllabes = this.segmenterMot(token);
            if (syllabes.length === 0) return token;

            // Pour le suivi des lettres muettes
            const lettresMot = token.split('');
            let globalIdx = 0;

            return syllabes.map((s, i) => {
                let contenu = s;

                // Identification et marquage des lettres muettes
                if (marquerMuettes) {
                    contenu = s.split('').map(char => {
                        const isMuet = this.estEMuet(lettresMot, globalIdx);
                        globalIdx++;

                        if (isMuet) {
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
                    return `<span style="background-color: ${couleur}; color: #000; padding: 0 1px; border-radius: 3px;">${contenu}</span>`;
                } else {
                    // Mode Classique : texte coloré
                    return `<span style="color: ${couleur}">${contenu}</span>`;
                }
            }).join('');
        }).join('');
    },

    // Version avec presets de styles
    colorerAvecStyle(texte: string, styleName: string): string {
        if (!texte) return '';

        const styles: Record<string, StyleConfig> = {
            'alternance': { type: 'text', couleurs: ['#2c3e50', '#e74c3c'], marquerMuettes: false },
            'bleu-rouge': { type: 'text', couleurs: ['#3498db', '#e74c3c'], marquerMuettes: false },
            'arc-en-ciel': { type: 'text', couleurs: ['#e74c3c', '#f39c12', '#2ecc71', '#3498db', '#9b59b6'], marquerMuettes: false },

            // Nouveaux modes
            'syllabes-muettes': {
                type: 'text',
                couleurs: ['#2980b9', '#d35400'],
                marquerMuettes: true
            },
            'impregnation': {
                type: 'background',
                couleurs: ['#fff3cd', '#d1e7dd'],
                marquerMuettes: true
            }
        };

        const config = styles[styleName] || styles['alternance'];
        return this.colorer(texte, config);
    }
};
