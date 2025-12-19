import React from 'react';
import { Link } from 'react-router-dom';
import { useAuth } from '../context/AuthContext';
import { Clock, CheckCircle, Flame, Trophy } from 'lucide-react';

const Home: React.FC = () => {
    const { profile } = useAuth();

    return (
        <div style={{ textAlign: 'center', marginTop: '2rem', padding: '0 1rem' }}>
            {profile ? (
                <div style={{ marginBottom: '3rem' }}>
                    <img
                        src={profile.avatar}
                        alt="Avatar"
                        style={{ width: '100px', height: '100px', borderRadius: '50%', border: '4px solid var(--color-primary)', marginBottom: '1rem' }}
                    />
                    <h1 style={{ color: 'var(--color-secondary-dark)', fontSize: '2.5rem', margin: '0 0 0.5rem 0' }}> Let's go {profile.name}! 👋</h1>
                    <p style={{ fontSize: '1.2rem', color: 'var(--color-text-muted)' }}>
                        Prêt à apprendre de nouveaux mots aujourd'hui ?
                    </p>

                    <div style={{
                        display: 'grid',
                        gridTemplateColumns: 'repeat(auto-fit, minmax(140px, 1fr))',
                        gap: '1rem',
                        marginTop: '2rem',
                        maxWidth: '800px',
                        marginLeft: 'auto',
                        marginRight: 'auto'
                    }}>
                        <div style={{ background: 'white', padding: '1rem', borderRadius: '1rem', boxShadow: 'var(--shadow-sm)' }}>
                            <Flame size={32} color="#FF9800" style={{ marginBottom: '0.5rem' }} />
                            <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{profile.stats.currentStreak} Jours</div>
                            <div style={{ fontSize: '0.9rem', color: '#666' }}>Série</div>
                        </div>
                        <div style={{ background: 'white', padding: '1rem', borderRadius: '1rem', boxShadow: 'var(--shadow-sm)' }}>
                            <Trophy size={32} color="#FFC107" style={{ marginBottom: '0.5rem' }} />
                            <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{profile.stats.wordsMastered}</div>
                            <div style={{ fontSize: '0.9rem', color: '#666' }}>Mots Appris</div>
                        </div>
                        <div style={{ background: 'white', padding: '1rem', borderRadius: '1rem', boxShadow: 'var(--shadow-sm)' }}>
                            <Clock size={32} color="#2196F3" style={{ marginBottom: '0.5rem' }} />
                            <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{profile.stats.totalStudyTime} min</div>
                            <div style={{ fontSize: '0.9rem', color: '#666' }}>Temps total</div>
                        </div>
                        <div style={{ background: 'white', padding: '1rem', borderRadius: '1rem', boxShadow: 'var(--shadow-sm)' }}>
                            <CheckCircle size={32} color="#4CAF50" style={{ marginBottom: '0.5rem' }} />
                            <div style={{ fontSize: '1.5rem', fontWeight: 'bold' }}>{profile.stats.flashcardSuccessRate}%</div>
                            <div style={{ fontSize: '0.9rem', color: '#666' }}>Réussite</div>
                        </div>
                    </div>
                </div>
            ) : (
                <>
                    <h1 style={{ color: 'var(--color-secondary-dark)', fontSize: '3rem' }}>Welcome! 👋</h1>
                    <p style={{ fontSize: '1.2rem', color: 'var(--color-text-muted)' }}>
                        Prêt à apprendre de nouveaux mots en anglais ?
                    </p>
                </>
            )}

            <div style={{ display: 'flex', justifyContent: 'center', gap: '2rem', marginTop: '3rem', flexWrap: 'wrap' }}>
                <Link to="/library" style={{
                    backgroundColor: 'var(--color-secondary)',
                    color: 'white',
                    padding: '1.5rem 3rem',
                    borderRadius: 'var(--radius-lg)',
                    textDecoration: 'none',
                    fontSize: '1.5rem',
                    fontWeight: 'bold',
                    boxShadow: 'var(--shadow-md)',
                    minWidth: '250px'
                }}>
                    📖 Lire un texte
                </Link>
                <Link to="/flashcards" style={{
                    backgroundColor: 'var(--color-accent)',
                    color: 'white',
                    padding: '1.5rem 3rem',
                    borderRadius: 'var(--radius-lg)',
                    textDecoration: 'none',
                    fontSize: '1.5rem',
                    fontWeight: 'bold',
                    boxShadow: 'var(--shadow-md)',
                    minWidth: '250px'
                }}>
                    🧠 Réviser mes mots
                </Link>
            </div>
        </div>
    );
};

export default Home;
