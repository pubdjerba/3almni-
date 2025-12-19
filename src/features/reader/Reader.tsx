import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, GraduationCap } from 'lucide-react';
import { doc, getDoc, collection, query, where, getDocs } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import type { Text } from '../../types';
import { DictionaryPopup } from '../dictionary/DictionaryPopup';
import { BlankWord } from './BlankWord';
import styles from './Reader.module.css';

const Reader: React.FC = () => {
    const { textId } = useParams<{ textId: string }>();
    const [text, setText] = useState<Text | null>(null);
    const [loading, setLoading] = useState(true);
    const [dictionaryTerms, setDictionaryTerms] = useState<Set<string>>(new Set());
    const [mode, setMode] = useState<'read' | 'practice'>('read');

    // Popup State
    const [selectedWord, setSelectedWord] = useState<string | null>(null);
    const [selectionContext, setSelectionContext] = useState('');
    const [showPopup, setShowPopup] = useState(false);
    const MOCK_USER_ID = 'student_demo_1';

    useEffect(() => {
        const fetchData = async () => {
            if (!textId) return;
            try {
                const docRef = doc(db, 'texts', textId);
                const docSnap = await getDoc(docRef);
                if (docSnap.exists()) {
                    const data = docSnap.data();
                    setText({
                        id: docSnap.id,
                        userId: data.userId,
                        title: data.title,
                        content: data.content,
                        createdAt: data.createdAt.toDate().toISOString()
                    } as Text);
                }
                const q = query(collection(db, 'dictionary'), where('userId', '==', MOCK_USER_ID));
                const querySnapshot = await getDocs(q);
                const terms = new Set(querySnapshot.docs.map(doc => doc.data().term));
                setDictionaryTerms(terms);
            } catch (err) {
                console.error(err);
            } finally {
                setLoading(false);
            }
        };
        fetchData();
    }, [textId]);

    const handleWordClick = (word: string, context: string) => {
        if (mode === 'practice') return; // Disable dictionary popup in practice mode

        const cleanWord = word.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "").trim().toLowerCase();
        if (!cleanWord) return;
        setSelectedWord(cleanWord);
        setSelectionContext(context);
        setShowPopup(true);
    };

    const onWordSaved = (word: string) => {
        setDictionaryTerms(prev => {
            const newSet = new Set(prev);
            newSet.add(word);
            return newSet;
        });
    };

    if (loading) return <div>Chargement...</div>;
    if (!text) return <div>Histoire introuvable.</div>;

    const paragraphs = text.content.split('\n').filter(p => p.trim() !== '');

    return (
        <div className={styles.readerContainer}>
            <header className={styles.readerHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <Link to="/library" className={styles.backLink}>
                        <ArrowLeft size={24} />
                    </Link>
                    <h1 className={styles.title}>{text.title}</h1>
                </div>

                <div className={styles.modeToggle}>
                    <button
                        className={`${styles.toggleBtn} ${mode === 'read' ? styles.active : ''}`}
                        onClick={() => setMode('read')}
                    >
                        <BookOpen size={20} /> Lecture
                    </button>
                    <button
                        className={`${styles.toggleBtn} ${mode === 'practice' ? styles.active : ''}`}
                        onClick={() => setMode('practice')}
                    >
                        <GraduationCap size={20} /> Exercice
                    </button>
                </div>
            </header>

            <div className={styles.contentArea}>
                {paragraphs.map((para, i) => (
                    <p key={i} className={styles.paragraph}>
                        {para.split(' ').map((wordRaw, j) => {
                            const cleanWord = wordRaw.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "").toLowerCase();
                            const isSaved = dictionaryTerms.has(cleanWord);

                            if (mode === 'practice' && isSaved) {
                                return <BlankWord key={j} word={wordRaw} onSuccess={() => { }} />;
                            }

                            return (
                                <span
                                    key={j}
                                    className={`${styles.word} ${isSaved ? styles.saved : ''}`}
                                    onClick={() => handleWordClick(wordRaw, para)}
                                >
                                    {wordRaw}{' '}
                                </span>
                            );
                        })}
                    </p>
                ))}
            </div>

            {showPopup && selectedWord && (
                <DictionaryPopup
                    word={selectedWord}
                    context={selectionContext}
                    sourceTextId={textId!}
                    onClose={() => setShowPopup(false)}
                    onSaved={onWordSaved}
                />
            )}
        </div>
    );
};

export default Reader;
