import React, { useState } from 'react';
import { } from 'lucide-react';
// import { flashcardService } from '../flashcards/flashcardService';
import styles from './Reader.module.css';

interface BlankWordProps {
    word: string;
    onSuccess: () => void;
    onResult?: (isCorrect: boolean) => void;
    triggerCheck?: boolean;
}

export const BlankWord: React.FC<BlankWordProps> = ({ word, onSuccess, onResult, triggerCheck }) => {
    const [input, setInput] = useState('');
    const [status, setStatus] = useState<'idle' | 'correct' | 'incorrect'>('idle');
    const [showHint] = useState(false);

    React.useEffect(() => {
        if (triggerCheck && status === 'idle' && input.trim()) {
            checkAnswer();
        } else if (!triggerCheck && status === 'incorrect') {
            setStatus('idle');
        }
    }, [triggerCheck]);

    const checkAnswer = () => {
        const cleanInput = input.trim().toLowerCase();
        const cleanWord = word.trim().toLowerCase().replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "");

        const isCorrect = cleanInput === cleanWord;

        if (isCorrect) {
            setStatus('correct');
            onSuccess();
        } else {
            setStatus('incorrect');
        }

        if (onResult) {
            onResult(isCorrect);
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
                placeholder={showHint ? word[0] + '...' : ''}
                style={{ width: `${Math.max(word.length * 12 + 20, 100)}px` }}
            />
        </span>
    );
};
