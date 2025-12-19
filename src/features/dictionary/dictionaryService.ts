import { db } from '../../lib/firebase';
import { collection, addDoc, getDocs, query, where, Timestamp } from 'firebase/firestore';
import type { DictionaryEntry } from '../../types';

const DICTIONARY_COLLECTION = 'dictionary';
const MOCK_USER_ID = 'student_demo_1';

export const dictionaryService = {
    async addEntry(entry: Omit<DictionaryEntry, 'id' | 'userId' | 'createdAt'>): Promise<string> {
        try {
            // Check for duplicates
            const q = query(
                collection(db, DICTIONARY_COLLECTION),
                where('userId', '==', MOCK_USER_ID),
                where('term', '==', entry.term.toLowerCase().trim())
            );
            const snapshots = await getDocs(q);

            if (!snapshots.empty) {
                // Return existing ID if duplicate (logic can be refined to update or link)
                return snapshots.docs[0].id;
            }

            const docRef = await addDoc(collection(db, DICTIONARY_COLLECTION), {
                ...entry,
                userId: MOCK_USER_ID,
                term: entry.term.toLowerCase().trim(),
                createdAt: Timestamp.now()
            });
            return docRef.id;
        } catch (error) {
            console.error("Error adding dictionary entry: ", error);
            throw error;
        }
    },

    async lookupWord(term: string): Promise<any> {
        // Mock API call to Free Dictionary API
        try {
            const response = await fetch(`https://api.dictionaryapi.dev/api/v2/entries/en/${term}`);
            if (!response.ok) return null;
            const data = await response.json();
            return data;
        } catch (error) {
            console.error("API Lookup error", error);
            return null;
        }
    }
};
