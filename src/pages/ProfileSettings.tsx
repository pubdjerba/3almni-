import React, { useState, useEffect } from 'react';
import { useAuth } from '../context/AuthContext';
import { userService } from '../features/users/userService';
import { updatePassword } from 'firebase/auth';
import { Save, User as UserIcon, Lock, Calendar, Edit2, X, Flame, Trophy, Clock, CheckCircle } from 'lucide-react';
import { auth } from '../lib/firebase';

const AVATAR_STYLES = [
    { id: 'avataaars', name: 'Classique', source: 'dicebear' },
    { id: 'adventurer', name: 'Aventuriers', source: 'dicebear' },
    { id: 'big-smile', name: 'Joyeux', source: 'dicebear' },
    { id: 'bottts', name: 'Robots', source: 'dicebear' },
    { id: 'open-peeps', name: 'Dessin', source: 'dicebear' },
    { id: 'cats', name: 'Chats', source: 'robohash' },
    { id: 'monsters', name: 'Monstres', source: 'robohash' },
    { id: 'multiavatar', name: 'Abstrait', source: 'multiavatar' }
];



const ProfileSettings: React.FC = () => {
    const { user, profile } = useAuth();
    const [isEditing, setIsEditing] = useState(false);

    // Form State
    const [name, setName] = useState('');
    const [birthDate, setBirthDate] = useState('');
    const [selectedAvatar, setSelectedAvatar] = useState('');
    const [currentStyle, setCurrentStyle] = useState('avataaars');
    const [newPassword, setNewPassword] = useState('');
    const [loading, setLoading] = useState(false);
    const [message, setMessage] = useState<{ type: 'success' | 'error', text: string } | null>(null);

    useEffect(() => {
        if (profile) {
            setName(profile.name);
            setBirthDate(profile.birthDate);
            setSelectedAvatar(profile.avatar);

            // Detect style from URL
            if (profile.avatar.includes('robohash.org')) {
                if (profile.avatar.includes('set=set4')) setCurrentStyle('cats');
                else if (profile.avatar.includes('set=set2')) setCurrentStyle('monsters');
            } else if (profile.avatar.includes('multiavatar.com')) {
                setCurrentStyle('multiavatar');
            } else {
                const match = profile.avatar.match(/dicebear\.com\/7\.x\/([^/]+)\//);
                if (match && match[1]) {
                    setCurrentStyle(match[1]);
                }
            }
        }
    }, [profile]);

    const handleSave = async (e: React.FormEvent) => {
        e.preventDefault();
        if (!user || !profile) return;

        setLoading(true);
        setMessage(null);

        try {
            // Update Profile Data
            await userService.updateUserProfile(user.uid, {
                name,
                birthDate,
                avatar: selectedAvatar
            });

            // Update Password if provided
            if (newPassword) {
                if (auth.currentUser) {
                    await updatePassword(auth.currentUser, newPassword);
                }
            }

            setMessage({ type: 'success', text: 'Profil mis à jour avec succès !' });
            setNewPassword(''); // Clear password field
            setIsEditing(false); // Switch back to view mode on success
        } catch (error: any) {
            console.error("Error updating profile", error);
            setMessage({ type: 'error', text: 'Erreur lors de la mise à jour: ' + error.message });
        } finally {
            setLoading(false);
        }
    };

    // Generate avatars based on current style
    const availableAvatars = React.useMemo(() => {
        const seeds = ['Felix', 'Aneka', 'Jude', 'Maria', 'Robert', 'Sophia', 'Nolan', 'Zoe'];
        const styleObj = AVATAR_STYLES.find(s => s.id === currentStyle);
        const source = styleObj?.source || 'dicebear';

        if (source === 'robohash') {
            const set = currentStyle === 'cats' ? 'set4' : 'set2';
            return seeds.map(seed => `https://robohash.org/${seed}?set=${set}&size=200x200`);
        } else if (source === 'multiavatar') {
            return seeds.map(seed => `https://api.multiavatar.com/${seed}.svg`);
        } else {
            // Dicebear
            return seeds.map(seed =>
                `https://api.dicebear.com/7.x/${currentStyle}/svg?seed=${seed}&backgroundColor=b6e3f4,c0aede,d1d4f9`
            );
        }
    }, [currentStyle]);

    if (!profile) return <div style={{ padding: '2rem', textAlign: 'center' }}>Chargement...</div>;

    return (
        <div style={{ maxWidth: '800px', margin: '2rem auto', padding: '1rem' }}>

            {/* Header / Title */}
            <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '2rem' }}>
                <h1 style={{ margin: 0, display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                    <UserIcon /> Mon Profil
                </h1>
                {!isEditing && (
                    <button
                        onClick={() => setIsEditing(true)}
                        style={{
                            padding: '0.8rem 1.5rem',
                            backgroundColor: 'white',
                            border: '2px solid var(--color-primary)',
                            color: 'var(--color-primary)',
                            borderRadius: '8px',
                            cursor: 'pointer',
                            display: 'flex',
                            gap: '0.5rem',
                            fontWeight: 'bold',
                            alignItems: 'center'
                        }}
                    >
                        <Edit2 size={18} /> Modifier
                    </button>
                )}
            </div>

            {message && (
                <div style={{
                    padding: '1rem',
                    borderRadius: '8px',
                    marginBottom: '1rem',
                    backgroundColor: message.type === 'success' ? '#e8f5e9' : '#ffebee',
                    color: message.type === 'success' ? '#2e7d32' : '#c62828'
                }}>
                    {message.text}
                </div>
            )}

            {!isEditing ? (
                // VIEW MODE
                <div style={{ display: 'flex', gap: '3rem', flexDirection: 'row', flexWrap: 'wrap' }}>

                    {/* Sidebar / User Info - LEFT SIDE */}
                    <aside style={{ flex: '0 0 250px', textAlign: 'center', display: 'flex', flexDirection: 'column', alignItems: 'center' }}>
                        <img
                            src={profile.avatar}
                            alt="Avatar"
                            style={{
                                width: '180px',
                                height: '180px',
                                borderRadius: '50%',
                                border: '6px solid var(--color-background)',
                                boxShadow: '0 4px 12px rgba(0,0,0,0.1)',
                                marginBottom: '1.5rem',
                                objectFit: 'cover'
                            }}
                        />
                        <h2 style={{ margin: '0 0 0.5rem 0', fontSize: '2.2rem', color: 'var(--color-secondary-dark)' }}>{profile.name}</h2>
                        <div style={{ color: '#666', fontSize: '1.4rem', fontWeight: '500' }}>
                            {(() => {
                                const birth = new Date(profile.birthDate);
                                const now = new Date();
                                let age = now.getFullYear() - birth.getFullYear();
                                const m = now.getMonth() - birth.getMonth();
                                if (m < 0 || (m === 0 && now.getDate() < birth.getDate())) {
                                    age--;
                                }
                                return `${age} ans`;
                            })()}
                        </div>
                    </aside>

                    {/* Stats Grid - RIGHT/MAIN SIDE */}
                    <section style={{ flex: 1, minWidth: '300px' }}>
                        <h3 style={{ marginTop: 0, marginBottom: '1.5rem', color: '#666', fontSize: '1.4rem', borderBottom: '2px solid #f0f0f0', paddingBottom: '0.5rem' }}>Mes Statistiques</h3>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(180px, 1fr))', gap: '1.5rem' }}>

                            <div style={{ background: 'white', padding: '1.5rem', borderRadius: '16px', boxShadow: 'var(--shadow-sm)', textAlign: 'center', transition: 'transform 0.2s', border: '1px solid #f0f0f0' }}>
                                <Flame size={40} color="#FF9800" style={{ marginBottom: '1rem' }} />
                                <div style={{ fontSize: '2.5rem', fontWeight: '900', color: '#333' }}>{profile.stats.currentStreak}</div>
                                <div style={{ color: '#888', fontWeight: '500' }}>Jours de suite</div>
                            </div>

                            <div style={{ background: 'white', padding: '1.5rem', borderRadius: '16px', boxShadow: 'var(--shadow-sm)', textAlign: 'center', transition: 'transform 0.2s', border: '1px solid #f0f0f0' }}>
                                <Trophy size={40} color="#FFC107" style={{ marginBottom: '1rem' }} />
                                <div style={{ fontSize: '2.5rem', fontWeight: '900', color: '#333' }}>{profile.stats.wordsMastered}</div>
                                <div style={{ color: '#888', fontWeight: '500' }}>Mots appris</div>
                            </div>

                            <div style={{ background: 'white', padding: '1.5rem', borderRadius: '16px', boxShadow: 'var(--shadow-sm)', textAlign: 'center', transition: 'transform 0.2s', border: '1px solid #f0f0f0' }}>
                                <Clock size={40} color="#2196F3" style={{ marginBottom: '1rem' }} />
                                <div style={{ fontSize: '2.5rem', fontWeight: '900', color: '#333' }}>{profile.stats.totalStudyTime}</div>
                                <div style={{ color: '#888', fontWeight: '500' }}>Minutes totales</div>
                            </div>

                            <div style={{ background: 'white', padding: '1.5rem', borderRadius: '16px', boxShadow: 'var(--shadow-sm)', textAlign: 'center', transition: 'transform 0.2s', border: '1px solid #f0f0f0' }}>
                                <CheckCircle size={40} color="#4CAF50" style={{ marginBottom: '1rem' }} />
                                <div style={{ fontSize: '2.5rem', fontWeight: '900', color: '#333' }}>{profile.stats.flashcardSuccessRate}%</div>
                                <div style={{ color: '#888', fontWeight: '500' }}>Réussite</div>
                            </div>

                        </div>
                    </section>
                </div>
            ) : (
                // EDIT MODE
                <form onSubmit={handleSave} style={{ display: 'flex', flexDirection: 'column', gap: '2rem' }}>

                    {/* Avatar Section */}
                    <section style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: 'var(--shadow-sm)' }}>
                        <h3 style={{ marginTop: 0, marginBottom: '1rem' }}>Modifier mon Avatar</h3>

                        {/* Style Selector */}
                        <div style={{ display: 'flex', gap: '0.5rem', marginBottom: '1.5rem', overflowX: 'auto', paddingBottom: '0.5rem' }}>
                            {AVATAR_STYLES.map(style => (
                                <button
                                    key={style.id}
                                    type="button"
                                    onClick={() => setCurrentStyle(style.id)}
                                    style={{
                                        padding: '0.5rem 1rem',
                                        borderRadius: '20px',
                                        border: currentStyle === style.id ? '2px solid var(--color-primary)' : '1px solid #ddd',
                                        backgroundColor: currentStyle === style.id ? '#e3f2fd' : 'white',
                                        color: currentStyle === style.id ? 'var(--color-primary)' : '#666',
                                        cursor: 'pointer',
                                        whiteSpace: 'nowrap'
                                    }}
                                >
                                    {style.name}
                                </button>
                            ))}
                        </div>

                        <div style={{ display: 'flex', justifyContent: 'center', marginBottom: '1.5rem' }}>
                            <img
                                src={selectedAvatar}
                                alt="Selected Avatar"
                                style={{ width: '100px', height: '100px', borderRadius: '50%', border: '4px solid var(--color-primary)' }}
                            />
                        </div>
                        <div style={{ display: 'grid', gridTemplateColumns: 'repeat(4, 1fr)', gap: '0.5rem' }}>
                            {availableAvatars.map((avatar, index) => (
                                <img
                                    key={index}
                                    src={avatar}
                                    alt={`Option ${index + 1}`}
                                    onClick={() => setSelectedAvatar(avatar)}
                                    style={{
                                        width: '100%',
                                        borderRadius: '50%',
                                        cursor: 'pointer',
                                        border: selectedAvatar === avatar ? '3px solid var(--color-primary)' : '2px solid transparent',
                                        opacity: selectedAvatar === avatar ? 1 : 0.7
                                    }}
                                />
                            ))}
                        </div>
                    </section>

                    {/* Info Section */}
                    <section style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: 'var(--shadow-sm)' }}>
                        <h3 style={{ marginTop: 0 }}>Mes Infos Personnelles</h3>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Prénom</label>
                            <input
                                type="text"
                                value={name}
                                onChange={(e) => setName(e.target.value)}
                                style={{ width: '100%', padding: '0.8rem', borderRadius: '4px', border: '1px solid #ccc' }}
                                required
                            />
                        </div>
                        <div>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Date de naissance</label>
                            <input
                                type="date"
                                value={birthDate}
                                onChange={(e) => setBirthDate(e.target.value)}
                                style={{ width: '100%', padding: '0.8rem', borderRadius: '4px', border: '1px solid #ccc' }}
                                required
                            />
                        </div>
                    </section>

                    {/* Password Section */}
                    <section style={{ backgroundColor: 'white', padding: '1.5rem', borderRadius: '12px', boxShadow: 'var(--shadow-sm)' }}>
                        <h3 style={{ marginTop: 0 }}>Sécurité</h3>
                        <div style={{ marginBottom: '1rem' }}>
                            <label style={{ display: 'block', marginBottom: '0.5rem', fontWeight: 'bold' }}>Changer le mot de passe</label>
                            <div style={{ display: 'flex', alignItems: 'center', gap: '0.5rem' }}>
                                <Lock size={18} color="#666" />
                                <input
                                    type="password"
                                    placeholder="Nouveau mot de passe (optionnel)"
                                    value={newPassword}
                                    onChange={(e) => setNewPassword(e.target.value)}
                                    style={{ flex: 1, padding: '0.8rem', borderRadius: '4px', border: '1px solid #ccc' }}
                                />
                            </div>
                        </div>
                    </section>

                    <div style={{ display: 'flex', gap: '1rem' }}>
                        <button
                            type="button"
                            onClick={() => setIsEditing(false)}
                            style={{
                                flex: 1,
                                padding: '1rem',
                                backgroundColor: '#f0f0f0',
                                color: '#333',
                                border: 'none',
                                borderRadius: '8px',
                                fontSize: '1rem',
                                fontWeight: 'bold',
                                cursor: 'pointer'
                            }}
                        >
                            Annuler
                        </button>
                        <button
                            type="submit"
                            disabled={loading}
                            style={{
                                flex: 1,
                                padding: '1rem',
                                backgroundColor: 'var(--color-primary)',
                                color: 'white',
                                border: 'none',
                                borderRadius: '8px',
                                fontSize: '1rem',
                                fontWeight: 'bold',
                                cursor: 'pointer',
                                display: 'flex',
                                alignItems: 'center',
                                justifyContent: 'center',
                                gap: '0.5rem'
                            }}
                        >
                            <Save size={20} /> Enregistrer
                        </button>
                    </div>
                </form>
            )}
        </div>
    );
};

export default ProfileSettings;
