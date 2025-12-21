import { db } from '../../lib/firebase';
import { collection, addDoc, getDocs, query, orderBy, Timestamp, where, deleteDoc, doc, updateDoc, limit, getDoc } from 'firebase/firestore';
import type { Text } from '../../types';
import { aiService } from '../../services/aiService';

const TEXTS_COLLECTION = 'texts';

export const textService = {

    async getTexts(userId: string): Promise<Text[]> {
        if (!userId) return [];

        try {
            // Requête simplifiée sans orderBy pour éviter d'imposer un index composite complexe
            // Le tri se fait en mémoire côté client pour une vitesse maximale et zéro erreur d'index
            const q = query(
                collection(db, TEXTS_COLLECTION),
                where('userId', '==', userId)
            );

            const querySnapshot = await getDocs(q);
            const results = querySnapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    userId: data.userId,
                    title: data.title,
                    content: data.content,
                    position: data.position || 0,
                    createdAt: data.createdAt?.toDate?.() ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
                    grammar: data.grammar
                } as Text;
            });

            // Tri en mémoire : par position d'abord, puis par date de création (décroissant)
            return results.sort((a, b) => {
                const posDiff = (a.position || 0) - (b.position || 0);
                if (posDiff !== 0) return posDiff;
                return new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime();
            });
        } catch (error: any) {
            console.error("Erreur lors de la récupération des textes: ", error);
            throw error;
        }
    },

    async deleteText(textId: string): Promise<void> {
        try {
            await deleteDoc(doc(db, TEXTS_COLLECTION, textId));
        } catch (error) {
            console.error("Error deleting text:", error);
            throw error;
        }
    },

    async updateTextPosition(textId: string, newPosition: number): Promise<void> {
        try {
            await updateDoc(doc(db, TEXTS_COLLECTION, textId), {
                position: newPosition
            });
        } catch (error) {
            console.error("Error updating text position:", error);
            throw error;
        }
    },

    async updateText(textId: string, updates: Partial<Text>): Promise<void> {
        try {
            await updateDoc(doc(db, TEXTS_COLLECTION, textId), updates);
        } catch (error) {
            console.error("Error updating text:", error);
            throw error;
        }
    },

    async addText(userId: string, title: string, content: string): Promise<string> {
        if (!userId) throw new Error("ID utilisateur manquant");

        let maxPos = 0;
        try {
            // Tentative de récupération du max position avec index
            const q = query(collection(db, TEXTS_COLLECTION), where('userId', '==', userId), orderBy('position', 'desc'), limit(1));
            const snap = await getDocs(q);
            maxPos = snap.empty ? 0 : (snap.docs[0].data().position || 0);
        } catch (error: any) {
            console.warn("Échec de la récupération de la position max avec index. Tentative sans index.");
            // Fallback si l'index sur position n'existe pas encore
            try {
                const fbQ = query(collection(db, TEXTS_COLLECTION), where('userId', '==', userId));
                const fbSnap = await getDocs(fbQ);
                if (!fbSnap.empty) {
                    const positions = fbSnap.docs.map(d => d.data().position || 0);
                    maxPos = Math.max(...positions);
                }
            } catch (fbErr) {
                console.error("Erreur critique même en mode dégradé:", fbErr);
                // On continue avec maxPos = 0 pour ne pas bloquer l'ajout
            }
        }

        try {
            const finalTitle = title.trim() || (content.trim().slice(0, 30) + (content.length > 30 ? "..." : ""));

            const docRef = await addDoc(collection(db, TEXTS_COLLECTION), {
                userId,
                title: finalTitle,
                content,
                position: maxPos + 1,
                createdAt: Timestamp.now()
            });
            return docRef.id;
        } catch (error) {
            console.error("Erreur lors de l'ajout final du texte: ", error);
            throw error;
        }
    },

    async analyzeAndStoreGrammar(textId: string): Promise<void> {
        try {
            const docRef = doc(db, TEXTS_COLLECTION, textId);
            const docSnap = await getDoc(docRef);

            if (!docSnap.exists()) return;
            const textData = docSnap.data();

            console.log(`[Background] Starting analysis for text: ${textId}`);
            const analysis = await aiService.analyzeGrammar(textData.content);

            const grammarData = {
                words: analysis,
                analyzedAt: new Date().toISOString()
            };

            await updateDoc(docRef, {
                grammar: grammarData
            });
            console.log(`[Background] Analysis complete for text: ${textId}`);
        } catch (error) {
            console.error(`[Background] Analysis failed for text: ${textId}`, error);
        }
    }
};
