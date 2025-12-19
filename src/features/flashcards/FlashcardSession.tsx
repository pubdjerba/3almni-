import React, { useState, useEffect } from 'react';
import { RefreshCw, Check, X } from 'lucide-react';
import { flashcardService } from './flashcardService';
import type { DictionaryEntry, ReviewState } from '../../types';
import styles from './FlashcardSession.module.css';
import { useAuth } from '../../context/AuthContext';

const FlashcardSession: React.FC = () => {
    const { user, loading: authLoading } = useAuth();
    const [queue, setQueue] = useState<(DictionaryEntry & { reviewState?: ReviewState })[]>([]);
    const [currentIndex, setCurrentIndex] = useState(0);
    const [isFlipped, setIsFlipped] = useState(false);
    const [loading, setLoading] = useState(true);
    const [finished, setFinished] = useState(false);
    const [startTime, setStartTime] = useState<number>(0);



    useEffect(() => {
        if (!authLoading && user) {
            loadCards();
            setStartTime(Date.now());
        } else if (!authLoading && !user) {
            setLoading(false);
        }
    }, [user, authLoading]);

    // Save study time on finish
    useEffect(() => {
        if (finished && user && startTime > 0) {
            const durationMs = Date.now() - startTime;
            const durationMin = Math.ceil(durationMs / 60000);
            import('../users/userService').then(({ userService }) => {
                userService.updateStudyTime(user.uid, durationMin);
                // Check mastery count
                import('./flashcardService').then(async ({ flashcardService }) => {
                    // For MVP, simple count of 'mastered' cards
                    // We would ideally get this from the service efficiently
                    // But here we rely on the service knowing or re-calc
                    // Let's implement a quick check in flashcardService or here if needed
                    // But for now, let's keep it simple.
                });
            });
        }
    }, [finished, user, startTime]);

    const loadCards = async () => {
        if (!user) return;
        setLoading(true);
        try {
            const cards = await flashcardService.getDueCards(user.uid);
            // Shuffle cards
            setQueue(cards.sort(() => Math.random() - 0.5));
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    const currentCard = queue[currentIndex];

    const handleRate = async (quality: number) => {
        if (!currentCard || !user) return;

        // Show loading or optimistic update?
        // Move to next
        try {
            await flashcardService.submitReview(user.uid, currentCard.id, quality, currentCard.reviewState);

            if (currentIndex < queue.length - 1) {
                setIsFlipped(false);
                setCurrentIndex(prev => prev + 1);
            } else {
                setFinished(true);
            }
        } catch (err) {
            console.error("Failed to submit review", err);
        }
    };

    if (loading) return <div className={styles.container}>Chargement de la session...</div>;

    if (finished) {
        return (
            <div className={styles.container}>
                <div className={styles.finishedCard}>
                    <h2>Session terminée ! 🎉</h2>
                    <p>Tu as révisé {queue.length} mots.</p>
                    <button onClick={() => window.location.reload()} className={styles.restartBtn}>
                        <RefreshCw size={20} /> Recharger
                    </button>
                </div>
            </div>
        );
    }

    if (queue.length === 0) {
        return (
            <div className={styles.container}>
                <div className={styles.emptyState}>
                    <h2>Tout est à jour ! 🎉</h2>
                    <p>Reviens plus tard pour réviser.</p>
                </div>
            </div>
        );
    }

    return (
        <div className={styles.container}>
            <div className={styles.progressBar}>
                Mot {currentIndex + 1} / {queue.length}
            </div>

            <div className={`${styles.card} ${isFlipped ? styles.flipped : ''}`} onClick={() => !isFlipped && setIsFlipped(true)}>
                <div className={styles.cardFront}>
                    <h2>{currentCard.term}</h2>
                    <p className={styles.hint}>Appuie pour voir la réponse</p>
                </div>

                <div className={styles.cardBack}>
                    <h3>{currentCard.term}</h3>
                    <p className={styles.definition}>{currentCard.definition}</p>
                    {currentCard.example && (
                        <p className={styles.example}>"{currentCard.example}"</p>
                    )}
                </div>
            </div>

            {isFlipped ? (
                <div className={styles.actions}>
                    <button onClick={() => handleRate(0)} className={styles.btnHard} title="À revoir">
                        <X size={24} /> Difficile
                    </button>
                    <button onClick={() => handleRate(3)} className={styles.btnGood} title="Correct">
                        <Check size={24} /> Correct
                    </button>
                    <button onClick={() => handleRate(5)} className={styles.btnEasy} title="Facile">
                        <span style={{ fontSize: '1.5rem' }}>🌟</span> Facile
                    </button>
                </div>
            ) : (
                <div className={styles.actionsPlaceholder}>
                    <button onClick={() => setIsFlipped(true)} className={styles.btnShow}>
                        Voir la réponse
                    </button>
                </div>
            )}
        </div>
    );
};

export default FlashcardSession;
