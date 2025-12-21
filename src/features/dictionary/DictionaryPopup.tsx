import React, { useState, useEffect } from 'react';
import { X, Save } from 'lucide-react';
import { dictionaryService } from './dictionaryService';
import { useAuth } from '../../context/AuthContext';
import styles from './DictionaryPopup.module.css';

interface DictionaryPopupProps {
    word: string;
    context: string;
    sourceTextId: string;
    onClose: () => void;
    onSaved: (word: string) => void;
}

export const DictionaryPopup: React.FC<DictionaryPopupProps> = ({ word, context, sourceTextId, onClose, onSaved }) => {
    const { user } = useAuth();
    const [definition, setDefinition] = useState('');
    const [synonym] = useState('');
    const [example, setExample] = useState('');
    const [existingEntryId, setExistingEntryId] = useState<string | null>(null);
    const [loading, setLoading] = useState(false);

    useEffect(() => {
        const loadExisting = async () => {
            if (!user || !word) return;
            try {
                const existing = await dictionaryService.getEntryByTerm(user.uid, word);
                if (existing) {
                    setDefinition(existing.definition);
                    setExample(existing.example || '');
                    setExistingEntryId(existing.id);
                }
            } catch (err) {
                console.error(err);
            }
        };
        loadExisting();
    }, [word, user]);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user) return;

        setLoading(true);
        try {
            if (existingEntryId) {
                await dictionaryService.updateEntry(existingEntryId, {
                    definition,
                    example: example || context, // Mettre à jour l'exemple si vide
                });
            } else {
                await dictionaryService.addEntry(user.uid, {
                    term: word,
                    type: 'word',
                    definition,
                    synonym,
                    example: example || context,
                    sourceTextId
                });
            }
            onSaved(word);
            // Ne pas fermer immédiatement pour montrer la confirmation visuelle si besoin, 
            // mais ici on ferme pour la fluidité.
            onClose();
        } catch (error) {
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    return (
        <div className={styles.popupOverlay}>
            <div className={styles.popupContent}>
                <div className={styles.popupHeader}>
                    <h3>{word} {existingEntryId && <span style={{ fontSize: '0.8em', color: '#888', fontWeight: 'normal' }}>(Modification)</span>}</h3>
                    <button onClick={onClose} className={styles.closeBtn}><X size={18} /></button>
                </div>

                <form onSubmit={handleSave} className={styles.form}>
                    <div className={styles.inputGroup}>
                        <label>Définition / Explication</label>
                        <div className={styles.inputWithAction}>
                            <textarea
                                value={definition}
                                onChange={e => setDefinition(e.target.value)}
                                placeholder="Écrivez votre explication ici..."
                                rows={4}
                                autoFocus
                            />
                        </div>
                    </div>

                    <div className={styles.footerActions}>
                        <button type="submit" className={styles.saveBtn} disabled={loading}>
                            <Save size={16} />
                            {loading ? 'Sauvegarde...' : 'Enregistrer'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
