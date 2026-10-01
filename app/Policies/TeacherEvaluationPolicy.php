<?php

namespace App\Policies;

use App\Enums\EvaluationStatus;
use App\Models\EvaluationPeriod;
use App\Models\TeacherEvaluation;
use App\Models\User;
use Illuminate\Auth\Access\Response;
use Illuminate\Support\Facades\Gate;

class TeacherEvaluationPolicy
{
    /**
     * The teacher who owns it, or any supervisor / admin (MIS readers).
     */
    public function view(User $user, TeacherEvaluation $evaluation): bool
    {
        return $this->owns($user, $evaluation) || Gate::forUser($user)->allows('view-mis');
    }

    /**
     * Teacher side (edit, autosave, submit, evidence): own evaluation, still a draft or returned for changes,
     * and the round still accepts submissions for this teacher (window or extension, docs/admin.md §3.1).
     */
    public function update(User $user, TeacherEvaluation $evaluation): Response
    {
        if (! $this->owns($user, $evaluation) || ! $evaluation->isEditable()) {
            return Response::deny();
        }

        return $evaluation->period->acceptsSubmissions($user->teacher)
            ? Response::allow()
            : Response::deny(__(EvaluationPeriod::CLOSED_MESSAGE));
    }

    /**
     * Supervisor side: score / return / finalize a submitted evaluation. `evaluate-teachers` only lets
     * supervisors (the director, or deputies when allowed) through — admin can view but never score or sign.
     */
    public function review(User $user, TeacherEvaluation $evaluation): bool
    {
        return $evaluation->status === EvaluationStatus::Submitted
            && Gate::forUser($user)->allows('evaluate-teachers');
    }

    /**
     * ส่วนที่ 4: record that the result was announced but the teacher did not sign.
     */
    public function notify(User $user, TeacherEvaluation $evaluation): bool
    {
        return $evaluation->status === EvaluationStatus::Reviewed
            && ! $evaluation->result?->acknowledged
            && Gate::forUser($user)->allows('evaluate-teachers');
    }

    /**
     * ส่วนที่ 4: the teacher acknowledges the finalized result (automatically, by opening it).
     */
    public function acknowledge(User $user, TeacherEvaluation $evaluation): bool
    {
        return $this->owns($user, $evaluation)
            && $evaluation->status === EvaluationStatus::Reviewed
            && ! $evaluation->result?->acknowledged;
    }

    /**
     * Download the official Word form: the owning teacher, or a supervisor / admin.
     * Whether it is finalized yet is checked by EvaluationExportService (409).
     */
    public function export(User $user, TeacherEvaluation $evaluation): bool
    {
        return $this->view($user, $evaluation);
    }

    private function owns(User $user, TeacherEvaluation $evaluation): bool
    {
        return $user->teacher !== null && $evaluation->teacher_id === $user->teacher->id;
    }
}
