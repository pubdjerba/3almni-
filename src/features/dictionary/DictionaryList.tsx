import React, { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Search, Plus, X, Save, Edit2 } from 'lucide-react';
import { dictionaryService } from './dictionaryService';
import { useAuth } from '../../context/AuthContext';
import type { DictionaryEntry } from '../../types';
import styles from './DictionaryList.module.css';

const DictionaryList: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [entries, setEntries] = useState<DictionaryEntry[]>([]);
    const [loading, setLoading] = useState(true);
    const [searchTerm, setSearchTerm] = useState('');
    const [showAddForm, setShowAddForm] = useState(false);
    const [selectedEntry, setSelectedEntry] = useState<DictionaryEntry | null>(null);
    const [newTerm, setNewTerm] = useState('');
    const [newDef, setNewDef] = useState('');
    const [editTerm, setEditTerm] = useState('');
    const [editDef, setEditDef] = useState('');

    const loadEntries = async () => {
        if (!user) return;
        setLoading(true);
        try {
            const data = await dictionaryService.getEntries(user.uid);
            setEntries(data.sort((a, b) => a.term.localeCompare(b.term)));
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadEntries();
    }, [user]);

    const handleAdd = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !newTerm.trim() || !newDef.trim()) return;

        try {
            await dictionaryService.addEntry(user.uid, {
                term: newTerm.trim(),
                definition: newDef.trim(),
                type: 'word'
            });
            setNewTerm('');
            setNewDef('');
            setShowAddForm(false);
            loadEntries();
        } catch (err) {
            console.error(err);
        }
    };

    const handleEdit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!selectedEntry || !editTerm.trim() || !editDef.trim()) return;

        try {
            await dictionaryService.updateEntry(selectedEntry.id, {
                term: editTerm.trim(),
                definition: editDef.trim()
            });
            setSelectedEntry(null);
            loadEntries();
        } catch (err) {
            console.error(err);
        }
    };

    const openFlashcard = (entry: DictionaryEntry) => {
        setSelectedEntry(entry);
        setEditTerm(entry.term);
        setEditDef(entry.definition);
    };

    const handleEntryClick = (entry: DictionaryEntry) => {
        if (entry.sourceTextId) {
            navigate(`/read/${entry.sourceTextId}`);
        } else {
            // Fallback: Open flashcard logic if no source text
            openFlashcard(entry);
        }
    };

    const filteredEntries = entries.filter(e =>
        e.term.toLowerCase().includes(searchTerm.toLowerCase()) ||
        e.definition.toLowerCase().includes(searchTerm.toLowerCase())
    );

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <h2>Mon Dictionnaire 📖</h2>
                <button className={styles.addBtn} onClick={() => setShowAddForm(!showAddForm)}>
                    <Plus size={20} /> Ajouter
                </button>
            </header>

            <div className={styles.searchBar}>
                <Search size={20} />
                <input
                    type="text"
                    placeholder="Rechercher un mot..."
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                />
            </div>

            {showAddForm && (
                <form onSubmit={handleAdd} className={styles.addForm}>
                    <input
                        type="text"
                        placeholder="Mot ou expression"
                        value={newTerm}
                        onChange={(e) => setNewTerm(e.target.value)}
                        required
                    />
                    <textarea
                        placeholder="Définition ou explication"
                        value={newDef}
                        onChange={(e) => setNewDef(e.target.value)}
                        required
                    />
                    <div className={styles.formActions}>
                        <button type="button" onClick={() => setShowAddForm(false)}>Annuler</button>
                        <button type="submit" className={styles.submitBtn}>Enregistrer</button>
                    </div>
                </form>
            )}

            {loading ? (
                <p>Chargement...</p>
            ) : filteredEntries.length === 0 ? (
                <div className={styles.empty}>
                    <p>Aucun mot trouvé.</p>
                </div>
            ) : (
                <div className={styles.wordList}>
                    {filteredEntries.map(entry => (
                        <div
                            key={entry.id}
                            className={styles.wordItem}
                            onClick={() => handleEntryClick(entry)}
                            title={entry.sourceTextId ? "Voir dans le texte" : "Éditer"}
                        >
                            <div className={styles.wordContent}>
                                <span className={styles.wordTerm}>{entry.term}</span>
                                <span className={styles.wordPreview}>
                                    {entry.definition.length > 60
                                        ? entry.definition.substring(0, 60) + '...'
                                        : entry.definition}
                                </span>
                            </div>
                            <button
                                className={styles.editEntryBtn}
                                onClick={(e) => {
                                    e.stopPropagation();
                                    openFlashcard(entry);
                                }}
                            >
                                <Edit2 size={16} />
                            </button>
                        </div>
                    ))}
                </div>
            )}

            {selectedEntry && (
                <div className={styles.flashcardOverlay} onClick={() => setSelectedEntry(null)}>
                    <div className={styles.flashcard} onClick={(e) => e.stopPropagation()}>
                        <button className={styles.closeBtn} onClick={() => setSelectedEntry(null)}>
                            <X size={20} />
                        </button>

                        <form onSubmit={handleEdit} className={styles.flashcardForm}>
                            <div className={styles.flashcardFront}>
                                <label>Mot / Expression</label>
                                <input
                                    type="text"
                                    value={editTerm}
                                    onChange={(e) => setEditTerm(e.target.value)}
                                    className={styles.flashcardTerm}
                                />
                            </div>

                            <div className={styles.flashcardBack}>
                                <label>Définition / Explication</label>
                                <textarea
                                    value={editDef}
                                    onChange={(e) => setEditDef(e.target.value)}
                                    className={styles.flashcardDef}
                                    rows={6}
                                />
                            </div>

                            <div className={styles.flashcardActions}>
                                <button type="button" onClick={() => setSelectedEntry(null)}>Annuler</button>
                                <button type="submit" className={styles.saveBtn}>
                                    <Save size={16} /> Enregistrer
                                </button>
                            </div>
                        </form>
                    </div>
                </div>
            )}
        </div>
    );
};

export default DictionaryList;
