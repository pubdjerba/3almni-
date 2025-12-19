export interface SM2Item {
    interval: number;
    repetition: number;
    efactor: number;
}

export function calculateSM2(item: SM2Item, quality: number): SM2Item {
    let { interval, repetition, efactor } = item;

    // Quality: 0-5
    // if quality >= 3: correct
    // if quality < 3: incorrect (reset)

    if (quality >= 3) {
        if (repetition === 0) {
            interval = 1;
        } else if (repetition === 1) {
            interval = 6;
        } else {
            interval = Math.round(interval * efactor);
        }
        repetition += 1;
    } else {
        repetition = 0;
        interval = 1;
    }

    // E-Factor formula: EF' = EF + (0.1 - (5 - q) * (0.08 + (5 - q) * 0.02))
    efactor = efactor + (0.1 - (5 - quality) * (0.08 + (5 - quality) * 0.02));

    if (efactor < 1.3) efactor = 1.3;

    return { interval, repetition, efactor };
}
