import React, { useState, useRef } from 'react';
import { X, Upload } from 'lucide-react';
import { textService } from './textService';
import styles from './Library.module.css';
import { useAuth } from '../../context/AuthContext';

interface AddTextModalProps {
    onClose: () => void;
    onSuccess: () => void;
}

export const AddTextModal: React.FC<AddTextModalProps> = ({ onClose, onSuccess }) => {
    const { user } = useAuth();
    const [title, setTitle] = useState('');
    const [content, setContent] = useState('');
    const [loading, setLoading] = useState(false);
    const fileInputRef = useRef<HTMLInputElement>(null);

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!title || !content || !user) return;

        setLoading(true);
        try {
            await textService.addText(user.uid, title, content);
            onSuccess();
            onClose();
        } catch (error) {
            alert("Erreur lors de l'ajout du texte");
            console.error(error);
        } finally {
            setLoading(false);
        }
    };

    const handleFileUpload = (e: React.ChangeEvent<HTMLInputElement>) => {
        const file = e.target.files?.[0];
        if (!file) return;

        const reader = new FileReader();
        reader.onload = (event) => {
            const text = event.target?.result as string;
            setContent(text);
            if (!title) {
                setTitle(file.name.replace(/\.[^/.]+$/, "")); // Remove extension
            }
        };
        reader.readAsText(file);
    };

    return (
        <div className={styles.modalOverlay}>
            <div className={styles.modalContent}>
                <div className={styles.modalHeader}>
                    <h3>Ajouter un nouveau texte</h3>
                    <button onClick={onClose} className={styles.closeButton}>
                        <X size={24} />
                    </button>
                </div>

                <form onSubmit={handleSubmit} className={styles.form}>
                    <div className={styles.formGroup}>
                        <label htmlFor="title">Titre</label>
                        <input
                            type="text"
                            id="title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                            placeholder="Ex: Le petit chaperon rouge"
                            required
                        />
                    </div>

                    <div className={styles.formGroup}>
                        <div className={styles.labelRow}>
                            <label htmlFor="content">Texte</label>
                            <button
                                type="button"
                                className={styles.uploadButton}
                                onClick={() => fileInputRef.current?.click()}
                            >
                                <Upload size={16} /> Importer un fichier
                            </button>
                            <input
                                type="file"
                                ref={fileInputRef}
                                className={styles.hiddenInput}
                                accept=".txt,.md"
                                onChange={handleFileUpload}
                            />
                        </div>
                        <textarea
                            id="content"
                            value={content}
                            onChange={(e) => setContent(e.target.value)}
                            placeholder="Collez votre texte ici ou importez un fichier..."
                            rows={10}
                            required
                        />
                    </div>

                    <div className={styles.modalActions}>
                        <button type="button" onClick={onClose} className={styles.secondaryButton}>
                            Annuler
                        </button>
                        <button type="submit" disabled={loading} className={styles.primaryButton}>
                            {loading ? 'Sauvegarde...' : 'Ajouter'}
                        </button>
                    </div>
                </form>
            </div>
        </div>
    );
};
