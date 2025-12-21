import React, { useEffect, useState } from 'react';
import { useParams, Link } from 'react-router-dom';
import { ArrowLeft, BookOpen, GraduationCap, Minus, Plus, Palette } from 'lucide-react';
import { doc, collection, query, where, getDocs, onSnapshot } from 'firebase/firestore';
import { db } from '../../lib/firebase';
import type { Text } from '../../types';
import { DictionaryPopup } from '../dictionary/DictionaryPopup';
import { BlankWord } from './BlankWord';
import { ScrambledWordExercise } from './ScrambledWordExercise';
import { GrammarExercise } from './GrammarExercise';
import { useAuth } from '../../context/AuthContext';
import styles from './Reader.module.css';
import { LireCouleurSimule } from '../../utils/readingHelp';
import { frenchTokenizer } from '../../utils/frenchTokenizer';

const GRAMMAR_CATEGORIES = [
    { id: 'verbe', label: 'Verbes', color: '#ff6b6b' },
    { id: 'nom', label: 'Noms', color: '#4dabf7' },
    { id: 'adjectif', label: 'Adjectifs', color: '#51cf66' },
    { id: 'adverbe', label: 'Adverbes', color: '#fcc419' },
    { id: 'déterminant', label: 'Déterminants', color: '#cc5de8' },
];

const Reader: React.FC = () => {
    const { textId } = useParams<{ textId: string }>();
    const { user } = useAuth();
    const [text, setText] = useState<Text | null>(null);
    const [loading, setLoading] = useState(true);
    const [dictionaryTerms, setDictionaryTerms] = useState<Set<string>>(new Set());
    const [mode, setMode] = useState<'read' | 'practice'>('read');
    const [colorMode, setColorMode] = useState<string>('normal');
    const [selectedExercise, setSelectedExercise] = useState('blank-text');
    const [isCheckingBlanks, setIsCheckingBlanks] = useState(false);
    const [blankResults, setBlankResults] = useState<Record<number, boolean>>({});
    const [grammarFilter, setGrammarFilter] = useState<string>('none');

    // Reader Settings State
    const [fontSize, setFontSize] = useState(() => {
        const saved = localStorage.getItem('reader-font-size');
        return saved ? parseInt(saved) : 20;
    });
    const [lineHeight, setLineHeight] = useState(() => {
        const saved = localStorage.getItem('reader-line-height');
        return saved ? parseFloat(saved) : 1.7;
    });

    useEffect(() => {
        localStorage.setItem('reader-font-size', fontSize.toString());
    }, [fontSize]);

    useEffect(() => {
        localStorage.setItem('reader-line-height', lineHeight.toString());
    }, [lineHeight]);

    // Popup State
    const [selectedWord, setSelectedWord] = useState<string | null>(null);
    const [selectionContext, setSelectionContext] = useState('');
    const [showPopup, setShowPopup] = useState(false);

    // Fonction pour charger les mots du dictionnaire
    const loadDictionaryTerms = async () => {
        if (!user) return;
        try {
            const q = query(collection(db, 'dictionary'), where('userId', '==', user.uid));
            const querySnapshot = await getDocs(q);
            const terms = new Set(querySnapshot.docs.map(doc => doc.data().term));
            setDictionaryTerms(terms);
        } catch (err) {
            console.error("Error loading dictionary terms:", err);
        }
    };

    useEffect(() => {
        if (!textId || !user) return;

        setLoading(true);
        // Utilisation de onSnapshot pour recevoir les mises à jour (ex: fin de l'analyse IA)
        const docRef = doc(db, 'texts', textId);
        const unsubscribe = onSnapshot(docRef, (docSnap) => {
            if (docSnap.exists()) {
                const data = docSnap.data();
                const newText = {
                    id: docSnap.id,
                    userId: data.userId,
                    title: data.title,
                    content: data.content,
                    position: data.position,
                    createdAt: data.createdAt?.toDate?.() ? data.createdAt.toDate().toISOString() : new Date().toISOString(),
                    grammar: data.grammar
                } as Text;
                setText(newText);

                // Si l'analyse grammaticale est manquante, on la lance automatiquement en arrière-plan
                if (!data.grammar) {
                    import('../library/textService').then(({ textService }) => {
                        textService.analyzeAndStoreGrammar(docSnap.id);
                    });
                }
            }
            setLoading(false);
        }, (err) => {
            console.error("Error listening to text:", err);
            setLoading(false);
        });

        loadDictionaryTerms();

        return () => unsubscribe();
    }, [textId, user]);

    const handleWordClick = (word: string, context: string) => {
        if (mode === 'practice') return;

        const cleanWord = word.replace(/[.,/#!$%^&*;:{}=\-_`~()]/g, "").trim().toLowerCase();
        if (!cleanWord) return;
        setSelectedWord(cleanWord);
        setSelectionContext(context);
        setShowPopup(true);
    };

    const onWordSaved = async () => {
        // Recharger tous les termes du dictionnaire pour être sûr
        await loadDictionaryTerms();
    };


    // Fonction pour wrapper les mots dans des spans interactifs tout en préservant le HTML
    const wrapWordsInHtml = (htmlContent: string) => {
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlContent, 'text/html');

        const walkAndWrap = (node: Node) => {
            if (node.nodeType === Node.TEXT_NODE) {
                const textVal = node.textContent || '';
                if (!textVal.trim()) return node;

                const fragment = document.createDocumentFragment();
                const tokens = frenchTokenizer.tokenize(textVal);

                tokens.forEach(part => {
                    if (part.trim() && /[a-zA-ZÀ-ÿ0-9]/.test(part)) {
                        const span = document.createElement('span');
                        span.className = styles.word;
                        const cleanWord = part.toLowerCase();
                        if (dictionaryTerms.has(cleanWord) && colorMode === 'normal' && grammarFilter === 'none') {
                            span.classList.add(styles.saved);
                        }

                        // Application de la coloration si un mode est actif
                        if (colorMode !== 'normal') {
                            span.innerHTML = LireCouleurSimule.colorerAvecStyle(part, colorMode);
                        } else {
                            span.textContent = part;
                        }

                        // Filtre Grammatical
                        if (grammarFilter !== 'none' && text?.grammar) {
                            const cleanWord = part.trim().toLowerCase();
                            const grammarMatch = text.grammar.words.find(w => w.word.toLowerCase() === cleanWord);

                            if (grammarMatch && grammarMatch.type === grammarFilter) {
                                const cat = GRAMMAR_CATEGORIES.find(c => c.id === grammarFilter);
                                span.style.color = cat?.color || 'inherit';
                                span.style.fontWeight = '700';
                            } else {
                                span.classList.add(styles.grayed);
                            }
                        }

                        span.dataset.word = part;
                        fragment.appendChild(span);
                    } else {
                        fragment.appendChild(document.createTextNode(part));
                    }
                });
                return fragment;
            } else if (node.nodeType === Node.ELEMENT_NODE) {
                const children = Array.from(node.childNodes);
                children.forEach(child => {
                    const newChild = walkAndWrap(child);
                    if (newChild !== child) {
                        node.replaceChild(newChild, child);
                    }
                });
            }
            return node;
        };

        walkAndWrap(doc.body);
        return doc.body.innerHTML;
    };

    // Fonction pour convertir le HTML en composants React pour le mode exercice
    const renderPracticeContent = (htmlContent: string) => {
        const parser = new DOMParser();
        const doc = parser.parseFromString(htmlContent, 'text/html');
        let keyCounter = 0;

        const convertToReact = (node: Node): React.ReactNode => {
            if (node.nodeType === Node.TEXT_NODE) {
                const textVal = node.textContent || '';
                if (!textVal.trim()) return textVal;

                const tokens = frenchTokenizer.tokenize(textVal);
                return tokens.map((part) => {
                    keyCounter++;
                    if (part.trim() && /[a-zA-ZÀ-ÿ0-9]/.test(part)) {
                        const cleanWord = part.toLowerCase();
                        if (dictionaryTerms.has(cleanWord)) {
                            const blankIndex = keyCounter;
                            return (
                                <BlankWord
                                    key={`blank-${blankIndex}`}
                                    word={part}
                                    onSuccess={() => { }}
                                    triggerCheck={isCheckingBlanks}
                                    onResult={(isCorrect) => {
                                        setBlankResults(prev => ({ ...prev, [blankIndex]: isCorrect }));
                                    }}
                                />
                            );
                        }
                    }
                    return <span key={`text-${keyCounter}`}>{part}</span>;
                });
            } else if (node.nodeType === Node.ELEMENT_NODE) {
                const el = node as Element;
                const tagName = el.tagName.toLowerCase();
                // Nous devons traiter les enfants d'abord, mais ne pas les passer si c'est un tag vide
                const children = Array.from(el.childNodes).map(convertToReact);
                keyCounter++;

                const props: any = { key: `el-${keyCounter}` };

                // Liste des éléments vides (Void Elements) qui ne doivent pas recevoir d'enfants ni de children prop
                const voidElements = ['br', 'img', 'hr', 'input', 'meta', 'link', 'area', 'base', 'col', 'embed', 'source', 'track', 'wbr'];

                if (voidElements.includes(tagName)) {
                    // Pour les éléments vides, on utilise createElement sans children
                    return React.createElement(tagName, props);
                }

                return React.createElement(tagName, props, children);
            }
            return null;
        };

        return Array.from(doc.body.childNodes).map(convertToReact);
    };

    if (loading) return <div>Chargement...</div>;
    if (!text) return <div>Histoire introuvable.</div>;

    const processedContent = wrapWordsInHtml(text.content);
    const practiceContent = mode === 'practice' ? renderPracticeContent(text.content) : null;

    // Extraire les mots du dictionnaire présents dans ce texte pour les exercices
    const dictionaryWords = (() => {
        if (!text) return [];
        // On enlève les tags HTML pour avoir le texte brut
        const plainText = text.content.replace(/<[^>]*>/g, ' ');
        // On utilise le tokenizer pour extraire les mots
        const words = frenchTokenizer.getWordsOnly(plainText);
        const uniqueWords = Array.from(new Set(words.map(w => w.toLowerCase())));
        return uniqueWords.filter(w => dictionaryTerms.has(w));
    })();

    return (
        <div className={styles.readerContainer}>
            <header className={styles.readerHeader}>
                <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                    <Link to="/library" className={styles.backLink}>
                        <ArrowLeft size={24} />
                    </Link>
                    <h1 className={styles.title}>{text.title}</h1>
                </div>

                <div style={{ display: 'flex', gap: '1.5rem', alignItems: 'center' }}>
                    {mode === 'read' ? (
                        <div className={styles.readerSettings}>
                            {/* Sélecteur de mode de lecture */}
                            <div className={styles.settingGroup} style={{ marginRight: '1rem' }}>
                                <span className={styles.settingLabel} title="Aide à la lecture">
                                    <Palette size={18} />
                                </span>
                                <select
                                    value={colorMode}
                                    onChange={(e) => setColorMode(e.target.value)}
                                    className={styles.modeSelect}
                                    style={{
                                        border: '1px solid #e0e0e0',
                                        borderRadius: '4px',
                                        padding: '4px 8px',
                                        fontSize: '0.9rem',
                                        outline: 'none',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <option value="normal">Normal</option>
                                    <option value="syllabes-muettes">Syllabes + Muettes</option>
                                    <option value="impregnation">Imprégnation</option>
                                    <option value="alternance">Alternance</option>
                                    <option value="arc-en-ciel">Arc-en-ciel</option>
                                </select>
                            </div>

                            {/* Filtre Grammatical */}
                            <div className={styles.settingGroup} style={{ marginRight: '1rem' }}>
                                <span className={styles.settingLabel} title="Filtre grammatical">
                                    <GraduationCap size={18} />
                                </span>
                                <select
                                    value={grammarFilter}
                                    onChange={(e) => setGrammarFilter(e.target.value)}
                                    className={styles.modeSelect}
                                    style={{
                                        border: '1px solid #e0e0e0',
                                        borderRadius: '4px',
                                        padding: '4px 8px',
                                        fontSize: '0.9rem',
                                        outline: 'none',
                                        cursor: 'pointer'
                                    }}
                                >
                                    <option value="none">Texte complet</option>
                                    {GRAMMAR_CATEGORIES.map(cat => (
                                        <option key={cat.id} value={cat.id}>{cat.label}</option>
                                    ))}
                                </select>
                            </div>

                            <div className={styles.settingGroup}>
                                <span className={styles.settingLabel}>A</span>
                                <div className={styles.settingActions}>
                                    <button onClick={() => setFontSize(Math.max(17, fontSize - 3))} disabled={fontSize <= 17} title="Réduire la taille">
                                        <Minus size={16} />
                                    </button>
                                    <button onClick={() => setFontSize(Math.min(24, fontSize + 4))} disabled={fontSize >= 24} title="Agrandir la taille">
                                        <Plus size={16} />
                                    </button>
                                </div>
                            </div>

                            <div className={styles.settingGroup}>
                                <span className={styles.settingLabel} style={{ fontSize: '1.2rem', lineHeight: 1 }}>≡</span>
                                <div className={styles.settingActions}>
                                    <button onClick={() => setLineHeight(Math.max(1.5, lineHeight - 0.2))} disabled={lineHeight <= 1.5} title="Réduire l'interligne">
                                        <Minus size={16} />
                                    </button>
                                    <button onClick={() => setLineHeight(Math.min(1.9, lineHeight + 0.2))} disabled={lineHeight >= 1.9} title="Augmenter l'interligne">
                                        <Plus size={16} />
                                    </button>
                                </div>
                            </div>
                        </div>
                    ) : (
                        <div className={styles.exerciseHeader}>
                            <button
                                className={`${styles.exerciseOption} ${selectedExercise === 'blank-text' ? styles.selected : ''}`}
                                onClick={() => setSelectedExercise('blank-text')}
                            >
                                Texte à trous
                            </button>
                            <button
                                className={`${styles.exerciseOption} ${selectedExercise === 'flashcards' ? styles.selected : ''}`}
                                onClick={() => setSelectedExercise('flashcards')}
                                title="Mémoriser les mots du texte"
                            >
                                Cartes mémo
                            </button>
                            <button
                                className={`${styles.exerciseOption} ${selectedExercise === 'grammar' ? styles.selected : ''}`}
                                onClick={() => setSelectedExercise('grammar')}
                                title="Analyse grammaticale"
                            >
                                Grammaire
                            </button>
                        </div>
                    )}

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
                </div>
            </header>

            <div className={styles.readerFrame}>
                <div
                    className={`${styles.contentArea} ${(colorMode !== 'normal' || grammarFilter !== 'none') ? styles.noHover : ''}`}
                    style={{ fontSize: `${fontSize}px`, lineHeight: lineHeight }}
                    onClick={(e) => {
                        // Le clic sur les mots n'est actif qu'en mode lecture normal sans filtres
                        if (colorMode !== 'normal' || grammarFilter !== 'none') return;

                        let target = e.target as HTMLElement;

                        // Si on clique sur une syllabe (span à l'intérieur du mot), on remonte au mot parent
                        if (target.parentElement && (target.parentElement.classList.contains(styles.word) || target.parentElement.dataset.word)) {
                            target = target.parentElement;
                        }

                        // Vérifier si on a cliqué sur un mot processé (span.word)
                        if (target.classList.contains(styles.word) || target.dataset.word) {
                            const word = target.textContent || target.dataset.word || '';
                            // Récupérer le paragraphe entier pour le contexte (parent du span)
                            const context = target.parentElement?.textContent || '';
                            handleWordClick(word, context);
                        }
                    }}
                >
                    {mode === 'read' ? (
                        <div dangerouslySetInnerHTML={{ __html: processedContent }} />
                    ) : (
                        <div className={styles.practiceContent}>
                            {selectedExercise === 'blank-text' ? (
                                <div className={styles.blankExerciseContainer}>
                                    <div className={styles.blankContent}>
                                        {practiceContent}
                                    </div>

                                    {isCheckingBlanks && Object.keys(blankResults).length > 0 && (
                                        <div className={styles.grammarResultsCard}>
                                            <div className={styles.resultsScore}>
                                                <div className={styles.scoreCircle}>
                                                    <span className={styles.scoreValue}>
                                                        {Math.round((Object.values(blankResults).filter(v => v).length / Object.values(blankResults).length) * 100)}%
                                                    </span>
                                                </div>
                                                <div className={styles.scoreText}>
                                                    <h4>
                                                        {Object.values(blankResults).every(v => v)
                                                            ? 'Félicitations ! Parcours sans faute !'
                                                            : 'Beau travail ! Continue comme ça !'}
                                                    </h4>
                                                    <p>
                                                        Tu as trouvé <strong>{Object.values(blankResults).filter(v => v).length}</strong> mot(s) sur <strong>{Object.values(blankResults).length}</strong> tentés.
                                                    </p>
                                                </div>
                                            </div>
                                        </div>
                                    )}

                                    <div className={styles.exerciseActionsBottom}>
                                        <button
                                            className={styles.verifyButtonLarge}
                                            onClick={() => {
                                                if (isCheckingBlanks) {
                                                    setBlankResults({});
                                                }
                                                setIsCheckingBlanks(!isCheckingBlanks);
                                            }}
                                        >
                                            {isCheckingBlanks ? 'Réessayer' : 'Vérifier mes réponses'}
                                        </button>
                                    </div>
                                </div>
                            ) : selectedExercise === 'flashcards' ? (
                                <ScrambledWordExercise
                                    words={dictionaryWords}
                                    onComplete={() => setMode('read')}
                                />
                            ) : text?.grammar ? (
                                <GrammarExercise content={text.content} grammarData={text.grammar.words} />
                            ) : (
                                <div className={styles.emptyExercise}>
                                    <p>Analyse grammaticale en cours...</p>
                                    <div className={styles.grammarHint}>
                                        L'IA prépare l'exercice. Cela peut prendre quelques secondes.
                                        Revenez d'ici un instant si l'exercice ne s'affiche pas.
                                    </div>
                                </div>
                            )}
                        </div>
                    )}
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
        </div>
    );
};

export default Reader;
