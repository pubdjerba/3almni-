import { db } from '../../lib/firebase';
import { collection, doc, getDoc, getDocs, setDoc, query, where, getCountFromServer } from 'firebase/firestore';
import { calculateSM2, type SM2Item } from '../../lib/sm2';
import type { DictionaryEntry, ReviewState } from '../../types';
import { userService } from '../users/userService';

const REVIEW_COLLECTION = 'review_state';
const DICTIONARY_COLLECTION = 'dictionary';

export const flashcardService = {
    async getDueCards(userId: string): Promise<(DictionaryEntry & { reviewState?: ReviewState })[]> {
        try {
            const now = new Date();

            // 1. Get all dictionary entries for user
            // Optimization: In real app, we might only fetch those with due review states
            // For MVP, we fetch all user's words and check their review state
            const q = query(collection(db, DICTIONARY_COLLECTION), where('userId', '==', userId));
            const dictSnap = await getDocs(q);

            const cards: (DictionaryEntry & { reviewState?: ReviewState })[] = [];

            for (const dDoc of dictSnap.docs) {
                const wordData = dDoc.data() as Omit<DictionaryEntry, 'id'>;
                const wordId = dDoc.id;

                // Fetch review state
                // Key: userId_wordId
                const stateId = `${userId}_${wordId}`;
                const stateSnap = await getDoc(doc(db, REVIEW_COLLECTION, stateId));

                let reviewState: ReviewState | undefined;

                if (stateSnap.exists()) {
                    reviewState = stateSnap.data() as ReviewState;
                    const nextReview = new Date(reviewState.nextReview);

                    // If due or overdue
                    if (nextReview <= now) {
                        cards.push({ ...wordData, id: wordId, reviewState });
                    }
                } else {
                    // New word (never reviewed) -> Is due immediately
                    cards.push({ ...wordData, id: wordId });
                }
            }

            return cards;
        } catch (error) {
            console.error("Error fetching due cards:", error);
            throw error;
        }
    },

    async submitReview(userId: string, wordId: string, quality: number, currentState?: ReviewState) {
        const stateId = `${userId}_${wordId}`;

        // Default initial state
        const currentSM2: SM2Item = currentState ? {
            interval: currentState.interval,
            repetition: currentState.repetition,
            efactor: currentState.efactor
        } : {
            interval: 0,
            repetition: 0,
            efactor: 2.5
        };

        const newSM2 = calculateSM2(currentSM2, quality);

        // Calculate next review date
        const nextDate = new Date();
        nextDate.setDate(nextDate.getDate() + newSM2.interval);

        const newState: ReviewState = {
            wordId,
            userId: userId,
            interval: newSM2.interval,
            repetition: newSM2.repetition,
            efactor: newSM2.efactor,
            nextReview: nextDate.toISOString(),
            status: quality >= 4 ? 'mastered' : 'learning'
        };

        await setDoc(doc(db, REVIEW_COLLECTION, stateId), newState);

        // Update User Stats
        await userService.updatePerformance(userId, quality >= 3);

        // Update Mastered Count (Optional: optimize this to not run every time)
        // Check if mastered
        if (newState.status === 'mastered') {
            const q = query(collection(db, REVIEW_COLLECTION), where('userId', '==', userId), where('status', '==', 'mastered'));
            const snap = await getCountFromServer(q);
            await userService.updateMasteredCount(userId, snap.data().count);
        }

        return newState;
    }
};
