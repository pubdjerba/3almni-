import { db } from '../../lib/firebase';
import { doc, getDoc, setDoc, updateDoc, arrayUnion } from 'firebase/firestore';

export interface UserStats {
    totalStudyTime: number; // minutes
    flashcardSuccessRate: number; // percentage
    totalReviews: number;
    totalCorrect: number;
    currentStreak: number;
    lastStudyDate: string; // YYYY-MM-DD
    wordsMastered: number;
}

export interface UserProfile {
    uid: string;
    name: string;
    birthDate: string;
    gender: 'boy' | 'girl';
    avatar: string;
    createdAt: string;
    lastLogin: string;
    connectionLogs: string[];
    stats: UserStats;
}

const COLLECTION = 'users';

export const userService = {
    async createUserProfile(userId: string, name: string, birthDate: string, gender: 'boy' | 'girl'): Promise<void> {
        const avatar = gender === 'boy'
            ? 'https://api.dicebear.com/7.x/avataaars/svg?seed=Felix&gender=male'
            : 'https://api.dicebear.com/7.x/avataaars/svg?seed=Aneka&gender=female';

        const initialStats: UserStats = {
            totalStudyTime: 0,
            flashcardSuccessRate: 0,
            totalReviews: 0,
            totalCorrect: 0,
            currentStreak: 0,
            lastStudyDate: '',
            wordsMastered: 0
        };

        const profile: UserProfile = {
            uid: userId,
            name,
            birthDate,
            gender,
            avatar,
            createdAt: new Date().toISOString(),
            lastLogin: new Date().toISOString(),
            connectionLogs: [new Date().toISOString()],
            stats: initialStats
        };

        await setDoc(doc(db, COLLECTION, userId), profile);
    },

    async getUserProfile(userId: string): Promise<UserProfile | null> {
        const snap = await getDoc(doc(db, COLLECTION, userId));
        if (snap.exists()) {
            return snap.data() as UserProfile;
        }
        return null;
    },

    async updateLoginLog(userId: string): Promise<void> {
        const ref = doc(db, COLLECTION, userId);
        const now = new Date().toISOString();
        await updateDoc(ref, {
            lastLogin: now,
            connectionLogs: arrayUnion(now)
        });
    },

    async updateStudyTime(userId: string, minutes: number): Promise<void> {
        if (minutes <= 0) return;
        const ref = doc(db, COLLECTION, userId);
        const snap = await getDoc(ref);
        if (!snap.exists()) return;

        const data = snap.data() as UserProfile;
        const stats = data.stats;

        // Streak Logic
        const today = new Date().toISOString().split('T')[0];
        let newStreak = stats.currentStreak;
        let lastDate = stats.lastStudyDate;

        if (lastDate !== today) {
            const yesterday = new Date();
            yesterday.setDate(yesterday.getDate() - 1);
            const yesterdayStr = yesterday.toISOString().split('T')[0];

            if (lastDate === yesterdayStr) {
                newStreak += 1;
            } else {
                newStreak = 1; // Reset or star
            }
            lastDate = today;
        }

        await updateDoc(ref, {
            'stats.totalStudyTime': stats.totalStudyTime + minutes,
            'stats.currentStreak': newStreak,
            'stats.lastStudyDate': lastDate
        });
    },

    async updatePerformance(userId: string, isCorrect: boolean): Promise<void> {
        const ref = doc(db, COLLECTION, userId);
        const snap = await getDoc(ref);
        if (!snap.exists()) return;

        const data = snap.data() as UserProfile;
        const stats = data.stats;

        const newTotal = stats.totalReviews + 1;
        const newCorrect = stats.totalCorrect + (isCorrect ? 1 : 0);
        const newRate = Math.round((newCorrect / newTotal) * 100);

        await updateDoc(ref, {
            'stats.totalReviews': newTotal,
            'stats.totalCorrect': newCorrect,
            'stats.flashcardSuccessRate': newRate
        });
    },

    async updateMasteredCount(userId: string, count: number): Promise<void> {
        const ref = doc(db, COLLECTION, userId);
        await updateDoc(ref, {
            'stats.wordsMastered': count
        });
    },

    async updateUserProfile(userId: string, data: Partial<UserProfile>): Promise<void> {
        const ref = doc(db, COLLECTION, userId);
        await updateDoc(ref, data);
    }
};

// Gamification Helper Functions
export const calculateLevel = (wordsMastered: number): { level: string; progress: number; nextMilestone: number } => {
    if (wordsMastered >= 101) return { level: 'Expert', progress: 100, nextMilestone: 101 };
    if (wordsMastered >= 51) return { level: 'Junior', progress: ((wordsMastered - 51) / 50) * 100, nextMilestone: 101 };
    if (wordsMastered >= 11) return { level: 'Apprenti', progress: ((wordsMastered - 11) / 40) * 100, nextMilestone: 51 };
    return { level: 'Débutant', progress: (wordsMastered / 10) * 100, nextMilestone: 11 };
};

export const getNextGoal = (statName: string, currentValue: number): { goal: number; progress: number } => {
    const goals: Record<string, number[]> = {
        wordsMastered: [10, 50, 100, 200],
        currentStreak: [3, 7, 30, 100],
        totalStudyTime: [30, 60, 120, 300],
        flashcardSuccessRate: [50, 70, 85, 95]
    };

    const milestones = goals[statName] || [10, 50, 100];
    const nextGoal = milestones.find(m => m > currentValue) || milestones[milestones.length - 1];
    const prevGoal = milestones[milestones.findIndex(m => m > currentValue) - 1] || 0;

    const progress = prevGoal === nextGoal ? 100 : ((currentValue - prevGoal) / (nextGoal - prevGoal)) * 100;

    return { goal: nextGoal, progress: Math.min(progress, 100) };
};

export interface Trophy {
    id: string;
    name: string;
    description: string;
    icon: string;
    unlocked: boolean;
}

export const getTrophies = (stats: UserStats): Trophy[] => {
    return [
        {
            id: 'first_word',
            name: 'Premier Pas',
            description: 'Apprendre ton premier mot',
            icon: '⭐',
            unlocked: stats.wordsMastered >= 1
        },
        {
            id: 'week_streak',
            name: 'Assiduité',
            description: 'Étudier 7 jours de suite',
            icon: '🔥',
            unlocked: stats.currentStreak >= 7
        },
        {
            id: 'study_time',
            name: 'Lecteur Assidu',
            description: 'Étudier pendant 30 minutes',
            icon: '📚',
            unlocked: stats.totalStudyTime >= 30
        },
        {
            id: 'expert',
            name: 'Expert',
            description: 'Maîtriser 100 mots',
            icon: '🏆',
            unlocked: stats.wordsMastered >= 100
        },
        {
            id: 'champion',
            name: 'Champion',
            description: 'Étudier 30 jours de suite',
            icon: '👑',
            unlocked: stats.currentStreak >= 30
        }
    ];
};
