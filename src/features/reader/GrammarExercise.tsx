import React, { useState } from 'react';
import styles from './Reader.module.css';
import { frenchTokenizer } from '../../utils/frenchTokenizer';

interface GrammarWord {
    word: string;
    type: string; // The correct type from AI
}

interface GrammarExerciseProps {
    content: string;
    grammarData: GrammarWord[];
}

export const GrammarExercise: React.FC<GrammarExerciseProps> = ({ content, grammarData }) => {
    const [selectedCategory, setSelectedCategory] = useState<string>('verbe');
    const [userMarks, setUserMarks] = useState<Map<number, string>>(new Map()); // index -> type
    const [showResults, setShowResults] = useState(false);

    // Categories structure
    const categories = [
        { id: 'verbe', label: 'Verbes', color: '#ff6b6b' },
        { id: 'nom', label: 'Noms', color: '#4dabf7' },
        { id: 'adjectif', label: 'Adjectifs', color: '#51cf66' },
        { id: 'adverbe', label: 'Adverbes', color: '#fcc419' },
        { id: 'déterminant', label: 'Déterminants', color: '#cc5de8' },
    ];

    const getCategoryColor = (catId: string) => {
        return categories.find(c => c.id === catId)?.color || '#dee2e6';
    };

    const handleWordClick = (wordIdx: number) => {
        if (showResults) return;

        const newMarks = new Map(userMarks);
        if (newMarks.get(wordIdx) === selectedCategory) {
            newMarks.delete(wordIdx);
        } else {
            newMarks.set(wordIdx, selectedCategory);
        }
        setUserMarks(newMarks);
    };

    const renderGrammarContent = () => {
        // Split content but keep the word tracking
        const parser = new DOMParser();
        const doc = parser.parseFromString(content, 'text/html');
        let wordCounter = 0;

        const walkAndRender = (node: Node): React.ReactNode => {
            if (node.nodeType === Node.TEXT_NODE) {
                const text = node.textContent || '';
                const parts = frenchTokenizer.tokenize(text);

                return parts.map((part, i) => {
                    if (part.trim() && /[a-zA-ZÀ-ÿ0-9]/.test(part)) {
                        const currentIdx = wordCounter++;
                        const mark = userMarks.get(currentIdx);
                        const rawType = grammarData[currentIdx]?.type || 'autre';
                        const correctType = rawType.toLowerCase().trim();

                        let style: React.CSSProperties = {};
                        let className = styles.grammarWord;

                        if (mark) {
                            style.backgroundColor = getCategoryColor(mark);
                            style.color = 'white';
                        }

                        if (showResults) {
                            const isCorrectType = correctType === selectedCategory;

                            if (isCorrectType && mark === selectedCategory) {
                                // Correctement identifié
                                style.boxShadow = '0 0 0 2px #2f9e44';
                            } else if (isCorrectType && mark !== selectedCategory) {
                                // Oublié ou mauvais type
                                className += ` ${styles.grammarMissing}`;
                            } else if (!isCorrectType && mark === selectedCategory) {
                                // Faux positif
                                className += ` ${styles.grammarWrong}`;
                            }
                        }

                        return (
                            <span
                                key={currentIdx}
                                className={className}
                                style={style}
                                onClick={() => handleWordClick(currentIdx)}
                            >
                                {part}
                            </span>
                        );
                    }
                    return <span key={`sep-${i}`}>{part}</span>;
                });
            } else if (node.nodeType === Node.ELEMENT_NODE) {
                const el = node as Element;
                const tagName = el.tagName.toLowerCase();
                const children = Array.from(el.childNodes).map((child, i) => (
                    <React.Fragment key={i}>{walkAndRender(child)}</React.Fragment>
                ));

                if (['br', 'hr', 'img'].includes(tagName)) {
                    return React.createElement(tagName, { key: `tag-${tagName}-${wordCounter}` });
                }
                return React.createElement(tagName, { key: `el-${tagName}-${wordCounter}` }, children);
            }
            return null;
        };

        return Array.from(doc.body.childNodes).map((node, i) => (
            <React.Fragment key={i}>{walkAndRender(node)}</React.Fragment>
        ));
    };

    const calculateResults = () => {
        let totalInCategory = 0;
        let correctInCategory = 0;
        let mistakes = 0;

        grammarData.forEach((item, idx) => {
            if (item.type === selectedCategory) {
                totalInCategory++;
                if (userMarks.get(idx) === selectedCategory) {
                    correctInCategory++;
                }
            } else if (userMarks.get(idx) === selectedCategory) {
                mistakes++;
            }
        });

        return { totalInCategory, correctInCategory, mistakes };
    };

    const { totalInCategory, correctInCategory, mistakes } = calculateResults();
    const score = totalInCategory > 0 ? Math.round((correctInCategory / totalInCategory) * 100) : 0;

    return (
        <div className={styles.grammarExerciseContainer}>
            <div className={styles.grammarToolbar}>
                <div className={styles.categoryPicker}>
                    {categories.map(cat => (
                        <button
                            key={cat.id}
                            className={`${styles.catBtn} ${selectedCategory === cat.id ? styles.activeCat : ''}`}
                            style={{
                                borderLeft: `4px solid ${cat.color}`,
                                backgroundColor: selectedCategory === cat.id ? `${cat.color}22` : 'transparent'
                            }}
                            onClick={() => {
                                setSelectedCategory(cat.id);
                                setShowResults(false);
                            }}
                        >
                            {cat.label}
                        </button>
                    ))}
                </div>

            </div>

            <div className={styles.grammarHint}>
                Cliquez sur les mots pour les colorer en fonction de la catégorie choisie.
            </div>

            <div className={styles.grammarContent}>
                {renderGrammarContent()}
            </div>

            {
                showResults && (
                    <div className={styles.grammarResultsCard}>
                        <div className={styles.resultsScore}>
                            <div className={styles.scoreCircle}>
                                <span className={styles.scoreValue}>{score}%</span>
                            </div>
                            <div className={styles.scoreText}>
                                <h4>{score >= 80 ? 'Excellent !' : score >= 50 ? 'Bien joué !' : 'Continue tes efforts !'}</h4>
                                <p>Tu as trouvé <strong>{correctInCategory}</strong> {selectedCategory}(s) sur <strong>{totalInCategory}</strong>.</p>
                                {mistakes > 0 && <p className={styles.mistakeNote}>Attention, tu as fait {mistakes} erreur(s) de sélection.</p>}
                            </div>
                        </div>

                        <div className={styles.grammarLegend}>
                            <div className={styles.legendItem}>
                                <span className={styles.legendBox} style={{ border: '2px dashed #fa5252' }}></span>
                                <span>Oublié ou mauvais type</span>
                            </div>
                            <div className={styles.legendItem}>
                                <span className={styles.legendBox} style={{ border: '2px solid #2f9e44' }}></span>
                                <span>Correct</span>
                            </div>
                        </div>
                    </div>
                )
            }

            <div className={styles.exerciseActionsBottom}>
                <button
                    className={styles.verifyButtonLarge}
                    onClick={() => setShowResults(!showResults)}
                >
                    {showResults ? 'Recommencer' : 'Vérifier mes réponses'}
                </button>
            </div>
        </div >
    );
};
