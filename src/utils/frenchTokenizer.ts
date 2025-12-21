/**
 * Tokenizer spécialisé pour la langue française.
 * Gère les élisions (j', l', d'...) et les exceptions (aujourd'hui).
 */

const ELISION_PREFIXES = [
    "j'", "l'", "d'", "m'", "n'", "s'", "t'", "qu'", "c'", "jusqu'", "lorsqu'", "puisqu'"
];

const EXCEPTIONS = [
    "aujourd'hui", "prud'homme", "presqu'île", "quelqu'un"
];

export const frenchTokenizer = {
    /**
     * Divise un texte en tokens (mots et ponctuation)
     * @param text Texte brut
     * @returns Liste des tokens
     */
    tokenize(text: string): string[] {
        // Remplacer les apostrophes typographiques par des apostrophes droites pour normaliser
        const normalized = text.replace(/[’‘`]/g, "'");

        // Regex pour séparer les blocs (mots, espaces, ponctuation)
        // [a-zA-ZÀ-ÿ0-9]+(?:['-][a-zA-ZÀ-ÿ0-9]+)*  -> Capture les mots avec tirets ou apostrophes internes
        const chunks = normalized.split(/(\s+|[.,/#!$%^&*;:{}=\-_`~()])/g).filter(c => c !== "");

        const finalTokens: string[] = [];

        for (const chunk of chunks) {
            // Si c'est un espace ou de la ponctuation simple (un seul caractère non-alphanumérique)
            if (/^(\s+|[.,/#!$%^&*;:{}=\-_`~()])$/.test(chunk)) {
                finalTokens.push(chunk);
                continue;
            }

            const lowerChunk = chunk.toLowerCase();

            // 1. Vérifier les exceptions (mots avec apostrophes à ne pas couper)
            if (EXCEPTIONS.some(ex => lowerChunk.includes(ex))) {
                finalTokens.push(chunk);
                continue;
            }

            // 2. Vérifier les élisions (j'ai, l'oiseau...)
            let foundElision = false;
            for (const prefix of ELISION_PREFIXES) {
                if (lowerChunk.startsWith(prefix) && chunk.length > prefix.length) {
                    const elidedPart = chunk.substring(0, prefix.length);
                    const restPart = chunk.substring(prefix.length);
                    finalTokens.push(elidedPart);
                    finalTokens.push(restPart);
                    foundElision = true;
                    break;
                }
            }

            if (!foundElision) {
                finalTokens.push(chunk);
            }
        }

        return finalTokens;
    },

    /**
     * Extrait uniquement les "mots" (pour l'analyse grammaticale)
     */
    getWordsOnly(text: string): string[] {
        return this.tokenize(text).filter(token => {
            // Un mot contient au moins une lettre ou un chiffre
            return /[a-zA-ZÀ-ÿ0-9]/.test(token);
        });
    }
};
