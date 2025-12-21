import React, { useEffect, useState } from 'react';
import { Plus, Edit2 } from 'lucide-react';
import { useNavigate } from 'react-router-dom';
import type { Text } from '../../types';
import { textService } from './textService';
import { AddTextModal } from './AddTextModal';
import { EditTextModal } from './EditTextModal';
import styles from './Library.module.css';
import { useAuth } from '../../context/AuthContext';

export const LibraryFeature: React.FC = () => {
    const { user } = useAuth();
    const navigate = useNavigate();
    const [texts, setTexts] = useState<Text[]>([]);
    const [loading, setLoading] = useState(true);
    const [isAddModalOpen, setIsAddModalOpen] = useState(false);
    const [editingText, setEditingText] = useState<Text | null>(null);
    const [draggedIndex, setDraggedIndex] = useState<number | null>(null);

    const loadTexts = async () => {
        if (!user) return;
        try {
            const fetchedTexts = await textService.getTexts(user.uid);
            setTexts(fetchedTexts);
        } catch (err) {
            console.error("Error loading texts:", err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        loadTexts();
    }, [user]);

    const handleDragStart = (index: number) => {
        setDraggedIndex(index);
    };

    const handleDrop = async (index: number) => {
        if (draggedIndex === null || draggedIndex === index) {
            setDraggedIndex(null);
            return;
        }

        const newTexts = [...texts];
        const [movedItem] = newTexts.splice(draggedIndex, 1);
        newTexts.splice(index, 0, movedItem);

        // Optimistic update
        setTexts(newTexts);
        setDraggedIndex(null);

        // Update positions in backend
        try {
            const updates = newTexts.map((text, idx) =>
                textService.updateTextPosition(text.id, idx)
            );
            await Promise.all(updates);
        } catch (err) {
            console.error("Error updating positions:", err);
            // Revert on error would go here if needed
            loadTexts();
        }
    };

    const handleDragEnd = () => {
        setDraggedIndex(null);
    };

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <h1 className={styles.title}>Ma Bibliothèque</h1>
                <button
                    className={styles.addBtn}
                    onClick={() => setIsAddModalOpen(true)}
                >
                    <Plus size={20} />
                    <span>Ajouter</span>
                </button>
            </header>

            <section className={styles.greeting}>
                <h2>Bonjour {user?.displayName?.split(' ')[0] || 'Apprenti'} ! 👋</h2>
                <p>C'est un super jour pour lire et apprendre de nouveaux mots.</p>
            </section>

            {loading ? (
                <div className={styles.libraryGrid}>
                    {[1, 2, 3].map(i => (
                        <div key={i} className={styles.skeletonCard}>
                            <div className={styles.shimmer}></div>
                            <div className={styles.skeletonTitle}></div>
                            <div className={styles.skeletonText}></div>
                            <div className={styles.skeletonText}></div>
                            <div className={styles.skeletonFooter}></div>
                        </div>
                    ))}
                </div>
            ) : (
                <div className={styles.libraryGrid}>
                    {texts.length === 0 ? (
                        <div className={styles.emptyState}>
                            <p>Ta bibliothèque est vide. Ajoute ton premier texte !</p>
                        </div>
                    ) : (
                        texts.map((text, index) => (
                            <div
                                key={text.id}
                                className={`${styles.textCardContainer} ${draggedIndex === index ? styles.dragging : ''}`}
                                draggable={true}
                                onDragStart={(e) => {
                                    handleDragStart(index);
                                    e.dataTransfer.effectAllowed = 'move';
                                    e.dataTransfer.setData('text/plain', index.toString());
                                }}
                                onDragOver={(e) => {
                                    e.preventDefault();
                                    e.dataTransfer.dropEffect = 'move';
                                }}
                                onDrop={(e) => {
                                    e.preventDefault();
                                    handleDrop(index);
                                }}
                                onDragEnd={handleDragEnd}
                                onClick={() => {
                                    if (draggedIndex === null) {
                                        navigate(`/read/${text.id}`);
                                    }
                                }}
                            >
                                <div className={styles.textCard}>
                                    <h3 className={styles.cardTitle}>{text.title}</h3>
                                    <p className={styles.cardPreview}>
                                        {text.content.replace(/<[^>]*>/g, ' ').substring(0, 150)}...
                                    </p>
                                    <div className={styles.cardFooter}>
                                        {new Date(text.createdAt).toLocaleDateString()}
                                    </div>
                                </div>

                                <button
                                    className={styles.editCardBtn}
                                    onClick={(e) => {
                                        e.stopPropagation();
                                        setEditingText(text);
                                    }}
                                    title="Modifier"
                                >
                                    <Edit2 size={12} />
                                </button>
                            </div>
                        ))
                    )}
                </div>
            )}

            {isAddModalOpen && (
                <AddTextModal
                    onClose={() => setIsAddModalOpen(false)}
                    onSuccess={() => {
                        setIsAddModalOpen(false);
                        loadTexts();
                    }}
                />
            )}

            {editingText && (
                <EditTextModal
                    text={editingText}
                    onClose={() => setEditingText(null)}
                    onSuccess={() => {
                        setEditingText(null);
                        loadTexts();
                    }}
                />
            )}
        </div>
    );
};

export default LibraryFeature;
