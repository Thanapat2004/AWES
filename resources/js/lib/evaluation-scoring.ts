/**
 * Live preview of the scoring rules in app/Services/EvaluationScoringService.php.
 * The stored scores are always computed on the server — keep both in sync.
 */
import type {
    EvaluationState,
    FormDefinition,
    Level,
} from '@/types/evaluation';

type Side = 'self' | 'supervisor';

const round2 = (n: number) => Math.round(n * 100) / 100;
const lv = (level: Level | undefined) => level ?? 0;

export function part1Score(state: EvaluationState, side: Side = 'self') {
    return round2(state.c1.part1.reduce((sum, i) => sum + lv(i[side]), 0));
}

export function part2Raw(
    state: EvaluationState,
    form: FormDefinition,
    side: Side = 'self',
) {
    return round2(
        Object.entries(form.part2).reduce(
            (sum, [key, item]) =>
                sum +
                (item.full_score * lv(state.c1.part2.items[key]?.[side])) / 4,
            0,
        ),
    );
}

export function part2Score(
    state: EvaluationState,
    form: FormDefinition,
    side: Side = 'self',
) {
    return round2((part2Raw(state, form, side) * 20) / 40);
}

export function component1Score(
    state: EvaluationState,
    form: FormDefinition,
    side: Side = 'self',
) {
    return round2(part1Score(state, side) + part2Score(state, form, side));
}

export function component2Score(state: EvaluationState, side: Side = 'self') {
    return round2(lv(state.c2[side]) * 2);
}

export function component3Raw(state: EvaluationState, side: Side = 'self') {
    return state.c3.items.reduce((sum, i) => sum + lv(i[side]), 0);
}

export function component3Score(state: EvaluationState, side: Side = 'self') {
    return round2(component3Raw(state, side) / 4);
}

export function totalScore(
    state: EvaluationState,
    form: FormDefinition,
    side: Side = 'self',
) {
    return round2(
        component1Score(state, form, side) +
            component2Score(state, side) +
            component3Score(state, side),
    );
}

export function hasSupervisorScores(state: EvaluationState) {
    return (
        state.c2.supervisor !== null ||
        state.c1.part1.some((i) => i.supervisor !== null) ||
        state.c3.items.some((i) => i.supervisor !== null)
    );
}

export function suggestC2Level(percent: number | null, form: FormDefinition) {
    if (percent === null || Number.isNaN(percent)) {
        return null;
    }

    let level = 1;

    for (const [candidate, def] of Object.entries(form.c2.levels)) {
        if (percent >= def.min) {
            level = Number(candidate);
        }
    }

    return level;
}

export const RESULT_LEVELS = [
    { min: 90, label: 'ดีเด่น' },
    { min: 80, label: 'ดีมาก' },
    { min: 70, label: 'ดี' },
    { min: 60, label: 'พอใช้' },
    { min: 0, label: 'ปรับปรุง' },
];

export function resultLevel(total: number) {
    return RESULT_LEVELS.find((l) => round2(total) >= l.min)?.label ?? 'ปรับปรุง';
}

export const fmt = (n: number) => n.toFixed(2);
