import React, { useState } from 'react';
import { useAuth } from '../context/AuthContext';
import { Link, useNavigate } from 'react-router-dom';
import { userService } from '../features/users/userService';
import { auth } from '../lib/firebase';

const SignUp: React.FC = () => {
    const [email, setEmail] = useState('');
    const [password, setPassword] = useState('');
    const [name, setName] = useState('');
    const [birthDate, setBirthDate] = useState('');
    const [gender, setGender] = useState<'boy' | 'girl'>('boy');

    const [error, setError] = useState('');
    const [loading, setLoading] = useState(false);
    const { signUp } = useAuth();
    const navigate = useNavigate();

    const handleSubmit = async (e: React.FormEvent) => {
        e.preventDefault();

        try {
            setError('');
            setLoading(true);

            // 1. Create Auth User
            await signUp(email, password);

            // 2. Create Profile
            // Small hack: wait for auth state to propagate or use current user immediately
            // Since signUp awaits, auth.currentUser should be set
            if (auth.currentUser) {
                await userService.createUserProfile(auth.currentUser.uid, name, birthDate, gender);
                // Force reload of window to ensure Context picks up profile? 
                // Alternatively, Context listens to auth state, might need a trigger.
                // But navigation to home will trigger ProtectedRoute which checks user.
                navigate('/');
                window.location.reload(); // Simple way to ensure profile is fetched
            } else {
                throw new Error("Erreur utilisateur non trouvé après inscription");
            }

        } catch (err: any) {
            console.error(err);
            if (err.code === 'auth/configuration-not-found' || err.code === 'auth/operation-not-allowed') {
                setError('⚠️ L\'authentification Email/Mot de passe n\'est pas activée dans la console Firebase. Veuillez l\'activer dans Build -> Authentication -> Sign-in method.');
            } else if (err.code === 'auth/email-already-in-use') {
                setError('Cet email est déjà utilisé.');
            } else if (err.code === 'auth/weak-password') {
                setError('Le mot de passe doit contenir au moins 6 caractères.');
            } else {
                setError('Erreur lors de l\'inscription: ' + err.message);
            }
        } finally {
            setLoading(false);
        }
    };

    return (
        <div style={{ maxWidth: '400px', margin: '2rem auto', padding: '2rem', textAlign: 'center' }}>
            <h2 style={{ marginBottom: '2rem' }}>Créer un compte 🚀</h2>
            {error && <div style={{ color: 'red', marginBottom: '1rem' }}>{error}</div>}
            <form onSubmit={handleSubmit} style={{ display: 'flex', flexDirection: 'column', gap: '1rem' }}>
                <input
                    type="text"
                    placeholder="Prénom"
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    required
                    style={{ padding: '0.8rem', borderRadius: '4px', border: '1px solid #ccc' }}
                />
                <input
                    type="date"
                    placeholder="Date de naissance"
                    value={birthDate}
                    onChange={(e) => setBirthDate(e.target.value)}
                    required
                    style={{ padding: '0.8rem', borderRadius: '4px', border: '1px solid #ccc' }}
                />

                <div style={{ display: 'flex', gap: '1rem', justifyContent: 'center', margin: '0.5rem 0' }}>
                    <label style={{ cursor: 'pointer', padding: '0.5rem', border: gender === 'boy' ? '2px solid var(--color-primary)' : '1px solid #ccc', borderRadius: '8px' }}>
                        <input
                            type="radio"
                            name="gender"
                            value="boy"
                            checked={gender === 'boy'}
                            onChange={() => setGender('boy')}
                            style={{ display: 'none' }}
                        />
                        <span style={{ fontSize: '2rem' }}>👦</span> Garçon
                    </label>
                    <label style={{ cursor: 'pointer', padding: '0.5rem', border: gender === 'girl' ? '2px solid var(--color-primary)' : '1px solid #ccc', borderRadius: '8px' }}>
                        <input
                            type="radio"
                            name="gender"
                            value="girl"
                            checked={gender === 'girl'}
                            onChange={() => setGender('girl')}
                            style={{ display: 'none' }}
                        />
                        <span style={{ fontSize: '2rem' }}>👧</span> Fille
                    </label>
                </div>

                <input
                    type="email"
                    placeholder="Email"
                    value={email}
                    onChange={(e) => setEmail(e.target.value)}
                    required
                    style={{ padding: '0.8rem', borderRadius: '4px', border: '1px solid #ccc' }}
                />
                <input
                    type="password"
                    placeholder="Mot de passe"
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    required
                    style={{ padding: '0.8rem', borderRadius: '4px', border: '1px solid #ccc' }}
                />
                <button
                    type="submit"
                    disabled={loading}
                    style={{
                        padding: '1rem',
                        backgroundColor: 'var(--color-primary)',
                        color: 'white',
                        border: 'none',
                        borderRadius: '4px',
                        cursor: 'pointer',
                        fontSize: '1rem',
                        fontWeight: 'bold'
                    }}
                >
                    Let's go !
                </button>
            </form>
            <div style={{ marginTop: '1rem' }}>
                Déjà un compte ? <Link to="/login">Se connecter</Link>
            </div>
        </div>
    );
};

export default SignUp;
