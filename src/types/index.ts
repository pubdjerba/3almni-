export interface Text {
    id: string;
    userId: string;
    title: string;
    content: string;
    position: number;
    createdAt: string; // ISO string
    grammar?: {
        words: Array<{ word: string, type: string }>;
        analyzedAt: string;
    };
}

export interface DictionaryEntry {
    id: string;
    userId: string;
    term: string;
    type: 'word' | 'expression';
    definition: string;
    synonym?: string;
    antonym?: string;
    example?: string;
    pronunciation?: string;
    sourceTextId?: string;
    createdAt: string;
}

export interface ReviewState {
    wordId: string;
    userId: string;
    interval: number;
    repetition: number;
    efactor: number;
    nextReview: string; // ISO string DATE
    status: 'learning' | 'reviewing' | 'mastered';
}
