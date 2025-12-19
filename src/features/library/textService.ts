import { db } from '../../lib/firebase';
import { collection, addDoc, getDocs, query, orderBy, Timestamp, where } from 'firebase/firestore';
import type { Text } from '../../types';

const TEXTS_COLLECTION = 'texts';

export const textService = {
    async addText(userId: string, title: string, content: string): Promise<string> {
        try {
            const docRef = await addDoc(collection(db, TEXTS_COLLECTION), {
                userId: userId,
                title,
                content,
                createdAt: Timestamp.now()
            });
            return docRef.id;
        } catch (error) {
            console.error("Error adding text: ", error);
            throw error;
        }
    },

    async getTexts(userId: string): Promise<Text[]> {
        try {
            const q = query(collection(db, TEXTS_COLLECTION), where('userId', '==', userId), orderBy('createdAt', 'desc'));
            const querySnapshot = await getDocs(q);
            return querySnapshot.docs.map(doc => {
                const data = doc.data();
                return {
                    id: doc.id,
                    userId: data.userId,
                    title: data.title,
                    content: data.content,
                    createdAt: data.createdAt.toDate().toISOString()
                } as Text;
            });
        } catch (error) {
            console.error("Error fetching texts: ", error);
            throw error;
        }
    }
};
