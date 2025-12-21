import { frenchTokenizer } from '../utils/frenchTokenizer';

const GEMINI_API_KEY = import.meta.env.VITE_GEMINI_API_KEY;
const MODEL_NAME = 'gemini-3-flash-preview';

export const aiService = {
    async analyzeGrammar(content: string): Promise<Array<{ word: string, type: string }>> {
        // Extraire le texte propre (sans tags, entités décodées)
        const parser = new DOMParser();
        const doc = parser.parseFromString(content, 'text/html');
        const plainText = doc.body.textContent || '';
        const words = frenchTokenizer.getWordsOnly(plainText);

        const prompt = `
Agis comme un expert en grammaire française pour les enfants du primaire.

Ta mission :
Analyser grammaticalement CHAQUE mot de la liste suivante, dans l'ordre exact, mot par mot, sans en ajouter ni en supprimer.

RÈGLES STRICTES :
1. Chaque mot doit être classé dans UNE SEULE catégorie parmi les suivantes UNIQUEMENT :
   - "verbe"
   - "nom"
   - "adjectif"
   - "adverbe"
   - "déterminant"
   - "autre"

2. Si un mot peut appartenir à plusieurs catégories, choisis :
   - la catégorie la PLUS FRÉQUENTE en usage scolaire,
   - sans tenir compte du contexte (analyse hors contexte).

3. Les mots qui ne sont PAS :
   verbe, nom, adjectif, adverbe ou déterminant
   doivent être classés comme "autre".

4. Le résultat DOIT être un tableau JSON valide,
   contenant EXACTEMENT ${words.length} objets,
   dans le MÊME ordre que la liste fournie.

5. Chaque objet DOIT avoir STRICTEMENT cette structure :
   {
     "word": "mot",
     "type": "categorie"
   }

6. INTERDICTION ABSOLUE :
   - aucun texte avant ou après le JSON
   - aucune explication
   - aucun commentaire
   - aucune clé supplémentaire

Mots à analyser :
${JSON.stringify(words)}
`;

        try {
            const response = await fetch(`https://generativelanguage.googleapis.com/v1beta/models/${MODEL_NAME}:generateContent?key=${GEMINI_API_KEY}`, {
                method: 'POST',
                headers: {
                    'Content-Type': 'application/json',
                },
                body: JSON.stringify({
                    contents: [{
                        parts: [{ text: prompt }]
                    }],
                    generationConfig: {
                        response_mime_type: "application/json"
                    }
                })
            });

            if (!response.ok) {
                const err = await response.json();
                console.error("Gemini API Error:", err);
                throw new Error("Erreur lors de l'analyse IA");
            }

            const data = await response.json();
            const textResponse = data.candidates[0].content.parts[0].text;
            return JSON.parse(textResponse);
        } catch (error) {
            console.error("aiService analyzeGrammar error:", error);
            throw error;
        }
    }
};
