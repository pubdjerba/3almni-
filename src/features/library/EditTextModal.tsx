import React, { useState, useRef, useEffect } from 'react';
import { X, Save, Trash2, Bold, Italic, Underline, Undo, Redo, ImagePlus } from 'lucide-react';
import { textService } from './textService';
import type { Text } from '../../types';
import styles from './Library.module.css';

interface EditTextModalProps {
    text: Text;
    onClose: () => void;
    onSuccess: () => void;
}

export const EditTextModal: React.FC<EditTextModalProps> = ({ text, onClose, onSuccess }) => {
    const [title, setTitle] = useState(text.title);
    const [loading, setLoading] = useState(false);
    const editorRef = useRef<HTMLDivElement>(null);

    useEffect(() => {
        if (editorRef.current) {
            editorRef.current.innerHTML = text.content;
        }
    }, [text.content]);

    const execCommand = (command: string, value: string = '') => {
        document.execCommand(command, false, value);
        if (editorRef.current) editorRef.current.focus();
    };

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        const content = editorRef.current?.innerHTML || '';

        setLoading(true);
        try {
            const hasContentChanged = content !== text.content;
            await textService.updateText(text.id, { title, content });

            // Relancer l'analyse en arrière-plan uniquement si le contenu a changé
            if (hasContentChanged) {
                textService.analyzeAndStoreGrammar(text.id);
            }

            onSuccess();
            onClose();
        } catch (error) {
            alert("Erreur lors de la modification");
        } finally {
            setLoading(false);
        }
    };

    const handleDelete = async () => {
        const password = prompt("Veuillez saisir votre mot de passe pour confirmer la suppression :");
        if (!password) return;

        try {
            const { EmailAuthProvider, reauthenticateWithCredential } = await import('firebase/auth');
            const { auth } = await import('../../lib/firebase');

            if (auth.currentUser && auth.currentUser.email) {
                const credential = EmailAuthProvider.credential(auth.currentUser.email, password);
                await reauthenticateWithCredential(auth.currentUser, credential);

                if (confirm("Êtes-vous sûr de vouloir supprimer définitivement ce texte ?")) {
                    await textService.deleteText(text.id);
                    onSuccess();
                    onClose();
                }
            }
        } catch (err) {
            alert("Mot de passe incorrect ou erreur.");
        }
    };

    const addImage = () => {
        const url = prompt("Entrez l'URL de l'image :");
        if (url) execCommand('insertImage', url);
    };

    return (
        <div className={styles.modalOverlay}>
            <div className={styles.modalContent} style={{ maxWidth: '800px' }}>
                <div className={styles.modalHeader}>
                    <h3>Modifier le texte</h3>
                    <button onClick={onClose} className={styles.closeButton}><X size={20} /></button>
                </div>

                <form onSubmit={handleSave} className={styles.modalForm}>
                    <div className={styles.formGroup}>
                        <label htmlFor="edit-title">Titre</label>
                        <input
                            type="text"
                            id="edit-title"
                            value={title}
                            onChange={(e) => setTitle(e.target.value)}
                        />
                    </div>

                    <div className={styles.formGroup}>
                        <label>Contenu</label>
                        <div className={styles.toolbar}>
                            <button type="button" onClick={() => execCommand('undo')} title="Annuler"><Undo size={18} /></button>
                            <button type="button" onClick={() => execCommand('redo')} title="Rétablir"><Redo size={18} /></button>
                            <div className={styles.toolbarDivider}></div>
                            <button type="button" onClick={() => execCommand('bold')} title="Gras"><Bold size={18} /></button>
                            <button type="button" onClick={() => execCommand('italic')} title="Italique"><Italic size={18} /></button>
                            <button type="button" onClick={() => execCommand('underline')} title="Souligné"><Underline size={18} /></button>
                            <div className={styles.toolbarDivider}></div>
                            <button type="button" onClick={() => execCommand('foreColor', '#e03131')} title="Rouge">
                                <div style={{ width: 18, height: 18, background: '#e03131', borderRadius: '3px' }}></div>
                            </button>
                            <button type="button" onClick={() => execCommand('foreColor', '#1971c2')} title="Bleu">
                                <div style={{ width: 18, height: 18, background: '#1971c2', borderRadius: '3px' }}></div>
                            </button>
                            <button type="button" onClick={() => execCommand('foreColor', '#2f9e44')} title="Vert">
                                <div style={{ width: 18, height: 18, background: '#2f9e44', borderRadius: '3px' }}></div>
                            </button>
                            <button type="button" onClick={() => execCommand('foreColor', 'black')} title="Noir">
                                <div style={{ width: 18, height: 18, background: 'black', borderRadius: '3px' }}></div>
                            </button>
                            <div className={styles.toolbarDivider}></div>
                            <button type="button" onClick={addImage} title="Insérer une image"><ImagePlus size={18} /></button>
                        </div>
                        <div
                            ref={editorRef}
                            className={styles.editorArea}
                            contentEditable
                            suppressContentEditableWarning
                            style={{
                                minHeight: '300px',
                                border: '2px solid #e9ecef',
                                padding: '1rem',
                                borderRadius: '8px',
                                outline: 'none',
                                overflowY: 'auto',
                                whiteSpace: 'pre-wrap',
                                wordWrap: 'break-word'
                            }}
                        />
                    </div>

                    <div className={styles.modalActions} style={{ justifyContent: 'space-between' }}>
                        <button
                            type="button"
                            onClick={handleDelete}
                            className={styles.deleteBtnText}
                        >
                            <Trash2 size={16} /> Supprimer le texte
                        </button>
                        <div style={{ display: 'flex', gap: '1rem' }}>
                            <button type="button" onClick={onClose} className={styles.secondaryButton}>Annuler</button>
                            <button type="submit" className={styles.primaryButton} disabled={loading}>
                                <Save size={16} /> Enregistrer
                            </button>
                        </div>
                    </div>
                </form>
            </div>
        </div>
    );
};

export default EditTextModal;
