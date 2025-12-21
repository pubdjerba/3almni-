import { db } from '../../lib/firebase';
import { collection, addDoc, getDocs, query, where, Timestamp, updateDoc, doc } from 'firebase/firestore';
import type { DictionaryEntry } from '../../types';

const DICTIONARY_COLLECTION = 'dictionary';

export const dictionaryService = {
    async addEntry(userId: string, entry: Omit<DictionaryEntry, 'id' | 'userId' | 'createdAt'>): Promise<string> {
        try {
            // Check for duplicates
            const q = query(
                collection(db, DICTIONARY_COLLECTION),
                where('userId', '==', userId),
                where('term', '==', entry.term.toLowerCase().trim())
            );
            const snapshots = await getDocs(q);

            if (!snapshots.empty) {
                return snapshots.docs[0].id;
            }

            const docRef = await addDoc(collection(db, DICTIONARY_COLLECTION), {
                ...entry,
                userId: userId,
                term: entry.term.toLowerCase().trim(),
                createdAt: Timestamp.now()
            });
            return docRef.id;
        } catch (error) {
            console.error("Error adding dictionary entry: ", error);
            throw error;
        }
    },

    async getEntries(userId: string): Promise<DictionaryEntry[]> {
        try {
            const q = query(collection(db, DICTIONARY_COLLECTION), where('userId', '==', userId));
            const snap = await getDocs(q);
            return snap.docs.map(doc => ({
                id: doc.id,
                ...doc.data(),
                createdAt: doc.data().createdAt?.toDate().toISOString()
            } as DictionaryEntry));
        } catch (error) {
            console.error("Error fetching dictionary:", error);
            throw error;
        }
    },

    async updateEntry(entryId: string, updates: Partial<DictionaryEntry>): Promise<void> {
        try {
            await updateDoc(doc(db, DICTIONARY_COLLECTION, entryId), updates);
        } catch (error) {
            console.error("Error updating dictionary entry:", error);
            throw error;
        }
    },

    async getEntryByTerm(userId: string, term: string): Promise<DictionaryEntry | null> {
        try {
            const q = query(
                collection(db, DICTIONARY_COLLECTION),
                where('userId', '==', userId),
                where('term', '==', term.toLowerCase().trim())
            );
            const snaps = await getDocs(q);
            if (snaps.empty) return null;
            const doc = snaps.docs[0];
            return {
                id: doc.id,
                ...doc.data(),
                createdAt: doc.data().createdAt?.toDate().toISOString()
            } as DictionaryEntry;
        } catch (error) {
            console.error("Error fetching entry by term:", error);
            return null;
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
