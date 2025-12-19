export interface Text {
    id: string;
    userId: string;
    title: string;
    content: string;
    createdAt: string; // ISO string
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
