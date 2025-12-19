import React, { useState } from 'react';
import { } from 'lucide-react';
// import { flashcardService } from '../flashcards/flashcardService';
import styles from './Reader.module.css';

interface BlankWordProps {
    word: string;
    onSuccess: () => void;
}

export const BlankWord: React.FC<BlankWordProps> = ({ word, onSuccess }) => {
    const [input, setInput] = useState('');
    const [status, setStatus] = useState<'idle' | 'correct' | 'incorrect'>('idle');
    const [showHint] = useState(false);

    const checkAnswer = async () => {
        const cleanInput = input.trim().toLowerCase();
        const cleanWord = word.trim().toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "");

        // Simple check
        if (cleanInput === cleanWord) {
            setStatus('correct');
            // Update SM-2: Easy (5)
            // Note: We need wordId here ideally, but we only have term. 
            // This is a limitation of current architecture. 
            // For MVP, we skip SM-2 update from here OR 
            // we need to pass dictionaryEntry to BlankWord, not just string.
            onSuccess();
        } else {
            setStatus('incorrect');
        }
    };

    const handleKeyDown = (e: React.KeyboardEvent) => {
        if (e.key === 'Enter') {
            checkAnswer();
        }
    };

    if (status === 'correct') {
        return <span className={styles.wordCorrect}>{word}</span>;
    }

    return (
        <span className={styles.blankContainer}>
            <input
                type="text"
                className={`${styles.blankInput} ${status === 'incorrect' ? styles.inputError : ''}`}
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={handleKeyDown}
                placeholder={showHint ? word[0] + '...' : '?'}
                style={{ width: `${Math.max(word.length * 10, 40)}px` }}
            />
        </span>
    );
};
