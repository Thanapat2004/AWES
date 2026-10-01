<?php

namespace App\Http\Requests\Teacher;

class SubmitEvaluationRequest extends UpdateEvaluationRequest
{
    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            ...parent::rules(),
            'certify' => ['nullable', 'boolean'],
        ];
    }
}
