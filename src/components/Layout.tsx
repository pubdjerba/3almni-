import React from 'react';
import { Link, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Home, BookOpen, Layers, LogIn, LogOut, User, Book } from 'lucide-react';
import styles from './Layout.module.css';
import { useAuth } from '../context/AuthContext';

export const Layout: React.FC = () => {
    const location = useLocation();
    const { user, profile, logout } = useAuth();
    const navigate = useNavigate();

    const isActive = (path: string) => location.pathname === path;

    const handleLogout = async () => {
        try {
            await logout();
            navigate('/login');
        } catch (error) {
            console.error("Failed to logout", error);
        }
    };

    return (
        <div className={styles.container}>
            <header className={styles.header}>
                <div className={styles.logo}>
                    <span role="img" aria-label="lion">🦁</span> English Kids
                </div>
                <nav className={styles.nav}>
                    <Link to="/" className={isActive('/') ? styles.active : ''}>
                        <Home size={20} /> Accueil
                    </Link>
                    <Link to="/profile" className={isActive('/profile') ? styles.active : ''}>
                        <User size={20} /> Mon Profil
                    </Link>
                    <Link to="/library" className={isActive('/library') ? styles.active : ''}>
                        <BookOpen size={20} /> Textes
                    </Link>
                    <Link to="/flashcards" className={isActive('/flashcards') ? styles.active : ''}>
                        <Layers size={20} /> Cartes
                    </Link>
                    <Link to="/dictionary" className={isActive('/dictionary') ? styles.active : ''}>
                        <Book size={20} /> Dico
                    </Link>

                    {user ? (
                        <div style={{ display: 'flex', alignItems: 'center', gap: '1rem' }}>
                            <span style={{ fontWeight: 600, color: 'var(--color-secondary-dark)' }}>
                                Salut, {profile?.name || user?.displayName || 'Élève'} 👋
                            </span>
                            <button onClick={handleLogout} className={styles.navButton} style={{
                                background: 'none',
                                border: 'none',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                gap: '0.5rem',
                                color: 'var(--color-text)',
                                fontSize: '1rem',
                                fontWeight: 'bold',
                                padding: '0.5rem 1rem'
                            }}>
                                <LogOut size={20} /> Déconnexion
                            </button>
                        </div>
                    ) : (
                        <Link to="/login" className={isActive('/login') ? styles.active : ''}>
                            <LogIn size={20} /> Connexion
                        </Link>
                    )}
                </nav>
            </header>
            <main className={styles.main}>
                <Outlet />
            </main>
        </div>
    );
};
