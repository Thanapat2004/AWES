import { createContext, useContext } from 'react';
import type { EvaluationPageProps, EvaluationState } from '@/types/evaluation';

export type EvaluationContextValue = Omit<EvaluationPageProps, 'state'> & {
    state: EvaluationState;
    /** Mutate a copy of the state (ignored when readOnly). */
    update: (mutate: (draft: EvaluationState) => void) => void;
    /** Teacher answers are read-only (supervisor review, submitted evaluation) */
    readOnly: boolean;
    /** Supervisor may set the ผู้บังคับบัญชา levels (review mode) */
    supervisorEditable?: boolean;
    /** Supervisor review: long criteria texts start folded */
    compactCriteria?: boolean;
    errors: Record<string, string>;
    /** Save now (used after evidence upload / delete). */
    saveNow: () => void;
};

export const EvaluationContext = createContext<EvaluationContextValue | null>(
    null,
);

export function useEvaluation(): EvaluationContextValue {
    const value = useContext(EvaluationContext);

    if (value === null) {
        throw new Error('useEvaluation must be used inside EvaluationContext');
    }

    return value;
}
