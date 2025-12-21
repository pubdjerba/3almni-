import React, { useState, useEffect, useRef } from 'react';
import { Check, ArrowRight, RotateCcw } from 'lucide-react';
import styles from './Reader.module.css';

interface ScrambledWordExerciseProps {
    words: string[];
    onComplete?: () => void;
}

export const ScrambledWordExercise: React.FC<ScrambledWordExerciseProps> = ({ words, onComplete }) => {
    const [currentIndex, setCurrentIndex] = useState(0);
    const [scrambledWord, setScrambledWord] = useState('');
    const [input, setInput] = useState('');
    const [result, setResult] = useState<'idle' | 'showing-result'>('idle');
    const [isCorrect, setIsCorrect] = useState(false);
    const inputRef = useRef<HTMLInputElement>(null);

    const targetWord = (words[currentIndex] || '').toLowerCase();

    useEffect(() => {
        if (targetWord) {
            setScrambledWord(scramble(targetWord));
            setInput('');
            setResult('idle');
            // Auto-focus after a short delay to ensure rendering
            setTimeout(() => inputRef.current?.focus(), 100);
        }
    }, [currentIndex, targetWord]);

    const scramble = (word: string) => {
        const arr = word.split('');
        for (let i = arr.length - 1; i > 0; i--) {
            const j = Math.floor(Math.random() * (i + 1));
            [arr[i], arr[j]] = [arr[j], arr[i]];
        }
        let result = arr.join('');
        if (result === word && word.length > 1) {
            return scramble(word);
        }
        return result;
    };

    const handleVerify = () => {
        const cleanInput = input.trim().toLowerCase();
        const cleanTarget = targetWord.trim().toLowerCase();

        const correct = cleanInput === cleanTarget;
        setIsCorrect(correct);
        setScrambledWord(targetWord); // Les lettres mélangées s'organisent dans le bon ordre
        setResult('showing-result');
    };

    const handleNext = () => {
        if (currentIndex < words.length - 1) {
            setCurrentIndex(currentIndex + 1);
        } else if (onComplete) {
            onComplete();
        }
    };

    const handleRetry = () => {
        setScrambledWord(scramble(targetWord));
        setInput('');
        setResult('idle');
        setIsCorrect(false);
        setTimeout(() => inputRef.current?.focus(), 100);
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            if (result === 'idle') {
                handleVerify();
            } else if (isCorrect) {
                handleNext();
            } else {
                handleRetry();
            }
        }
    };

    if (words.length === 0) {
        return (
            <div className={styles.emptyExercise}>
                <p>Aucun mot du dictionnaire trouvé dans ce texte pour cet exercice.</p>
                <p>Ajoutez des mots au dictionnaire en cliquant dessus en mode Lecture !</p>
            </div>
        );
    }

    return (
        <div className={styles.flashcardContainer}>
            <div className={styles.flashcard}>
                <div className={styles.cardProgress}>
                    Mot {currentIndex + 1} sur {words.length}
                </div>

                <div className={styles.scrambledArea}>
                    <div className={styles.scrambledLabel}>
                        {result === 'showing-result' ? 'Le mot correct était :' : 'Lettres mélangées (minuscules) :'}
                    </div>
                    <div className={styles.scrambledWord}>{scrambledWord}</div>
                </div>

                <div className={styles.inputArea}>
                    <input
                        ref={inputRef}
                        type="text"
                        className={`${styles.flashcardInput} ${result === 'showing-result' ? (isCorrect ? styles.inputCorrect : styles.inputWrong) : ''}`}
                        value={input}
                        onChange={(e) => setInput(e.target.value.toLowerCase())}
                        onKeyDown={handleKeyDown}
                        placeholder="Reconstituez le mot..."
                        disabled={result === 'showing-result'}
                        autoFocus
                    />
                </div>

                {result === 'showing-result' && (
                    <div className={styles.resultArea}>
                        {isCorrect ? (
                            <div className={styles.correctMessage}>
                                <Check size={24} /> Bravo ! C'est correct.
                            </div>
                        ) : (
                            <div className={styles.wrongArea}>
                                <div className={styles.wrongLabel}>Dommage ! Voici la bonne place des lettres :</div>
                            </div>
                        )}

                        {isCorrect ? (
                            <button className={styles.nextButton} onClick={handleNext}>
                                {currentIndex < words.length - 1 ? 'Suivant' : 'Terminer'} <ArrowRight size={18} />
                            </button>
                        ) : (
                            <button className={`${styles.nextButton} ${styles.retryButton}`} onClick={handleRetry}>
                                Réessayer <RotateCcw size={18} />
                            </button>
                        )}
                    </div>
                )}

                {result === 'idle' && (
                    <button
                        className={styles.verifyButton}
                        onClick={handleVerify}
                        disabled={!input.trim()}
                    >
                        Vérifier
                    </button>
                )}
            </div>

            <button className={styles.resetExercise} onClick={() => setCurrentIndex(0)}>
                <RotateCcw size={16} /> Recommencer l'exercice
            </button>
        </div>
    );
};
