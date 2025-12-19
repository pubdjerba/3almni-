import React, { useEffect, useState } from 'react';
import { Plus } from 'lucide-react';
import { Link } from 'react-router-dom';
import type { Text } from '../../types';
import { textService } from './textService';
import { AddTextModal } from './AddTextModal';
import styles from './Library.module.css';
import { useAuth } from '../../context/AuthContext';

const Library: React.FC = () => {
    const { user, loading: authLoading } = useAuth();
    const [texts, setTexts] = useState<Text[]>([]);
    const [showModal, setShowModal] = useState(false);
    const [loading, setLoading] = useState(true);

    // Function to load texts
    const loadTexts = async () => {
        if (!user) return;
        try {
            setLoading(true);
            const data = await textService.getTexts(user.uid);
            setTexts(data);
        } catch (err) {
            console.error(err);
        } finally {
            setLoading(false);
        }
    };

    useEffect(() => {
        if (!authLoading && user) {
            loadTexts();
        } else if (!authLoading && !user) {
            setLoading(false); // No user, stop loading
        }
    }, [user, authLoading]);

    return (
        <div className={styles.libraryContainer}>
            <header className={styles.libraryHeader}>
                <h2>Mes Textes 📚</h2>
                <button
                    className={styles.primaryButton}
                    onClick={() => setShowModal(true)}
                    style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}
                >
                    <Plus size={20} /> Ajouter un texte
                </button>
            </header>

            {loading ? (
                <p>Chargement...</p>
            ) : texts.length === 0 ? (
                <div style={{ textAlign: 'center', margin: '4rem 0', color: 'var(--color-text-muted)' }}>
                    <p>Pas encore de textes. Ajoute ton premier !</p>
                </div>
            ) : (
                <div className={styles.libraryGrid}>
                    {texts.map((text) => (
                        <Link to={`/read/${text.id}`} key={text.id} className={styles.textCard}>
                            <h3 className={styles.cardTitle}>{text.title}</h3>
                            <p className={styles.cardPreview}>
                                {text.content.substring(0, 150)}...
                            </p>
                            <div className={styles.cardFooter}>
                                Ajouté le {new Date(text.createdAt).toLocaleDateString()}
                            </div>
                        </Link>
                    ))}
                </div>
            )}

            {showModal && (
                <AddTextModal
                    onClose={() => setShowModal(false)}
                    onSuccess={loadTexts}
                />
            )}
        </div>
    );
};

export default Library;
