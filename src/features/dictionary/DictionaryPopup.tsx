import React, { useState } from 'react';
import { X, Search, Save } from 'lucide-react';
import { dictionaryService } from './dictionaryService';
import styles from './DictionaryPopup.module.css';

interface DictionaryPopupProps {
    word: string;
    context: string;
    sourceTextId: string;
    onClose: () => void;
    onSaved: (word: string) => void;
}

export const DictionaryPopup: React.FC<DictionaryPopupProps> = ({ word, context, sourceTextId, onClose, onSaved }) => {
    const [definition, setDefinition] = useState('');
    const [synonym] = useState('');
    const [example, setExample] = useState('');
    const [loading, setLoading] = useState(false);

    const handleLookup = async () => {
        setLoading(true);
        const data = await dictionaryService.lookupWord(word);
        setLoading(false);

        if (data && data.length > 0) {
            const firstDef = data[0].meanings[0]?.definitions[0]?.definition;
            if (firstDef) setDefinition(firstDef);
            // Simplify logic for MVP
        } else {
            setDefinition("Désolé, pas de définition trouvée.");
        }
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        setLoading(true);
        try {
            await dictionaryService.addEntry({
                term: word,
                type: 'word', // Default
                definition,
                synonym,
                example: example || context, // Use context as fallback example
                sourceTextId
            });
            onSaved(word);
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
                    <h3>{word}</h3>
                    <button onClick={onClose} className={styles.closeBtn}><X size={18} /></button>
                </div>

                <form onSubmit={handleSave} className={styles.form}>
                    <div className={styles.inputGroup}>
                        <label>Définition</label>
                        <div className={styles.inputWithAction}>
                            <textarea
                                value={definition}
                                onChange={e => setDefinition(e.target.value)}
                                placeholder="Explication..."
                                rows={3}
                            />
                            <button type="button" onClick={handleLookup} title="Chercher dico" className={styles.actionBtn}>
                                <Search size={16} />
                            </button>
                        </div>
                    </div>

                    <div className={styles.inputGroup}>
                        <label>Exemple</label>
                        <input
                            value={example}
                            onChange={e => setExample(e.target.value)}
                            placeholder={context}
                        />
                    </div>

                    <button type="submit" disabled={loading} className={styles.saveBtn}>
                        <Save size={16} /> Enregistrer
                    </button>
                </form>
            </div>
        </div>
    );
};
