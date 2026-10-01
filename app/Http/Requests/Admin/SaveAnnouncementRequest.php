<?php

namespace App\Http\Requests\Admin;

use App\Enums\AnnouncementCategory;
use App\Models\Announcement;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

/**
 * ป้ายประกาศ (docs/admin.md §6.1). The body is Markdown text — never HTML.
 */
class SaveAnnouncementRequest extends FormRequest
{
    public function authorize(): bool
    {
        return $this->user()->can('admin');
    }

    protected function prepareForValidation(): void
    {
        $this->merge([
            'is_pinned' => $this->boolean('is_pinned'),
            'published_at' => $this->input('published_at') ?: null,
            'expires_at' => $this->input('expires_at') ?: null,
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    public function rules(): array
    {
        return [
            'title' => ['required', 'string', 'max:200'],
            'body' => ['required', 'string', 'max:20000'],
            'category' => ['required', Rule::enum(AnnouncementCategory::class)],
            'audience' => ['required', Rule::in(Announcement::AUDIENCES)],
            'is_pinned' => ['boolean'],
            'status' => ['required', Rule::in(Announcement::STATUSES)],
            'published_at' => ['nullable', 'date'],
            'expires_at' => ['nullable', 'date', 'after:published_at'],
        ];
    }

    /**
     * @return array<string, string>
     */
    public function attributes(): array
    {
        return [
            'title' => __('หัวเรื่อง'), 'body' => __('เนื้อหา'), 'category' => __('หมวด'), 'audience' => __('กลุ่มผู้อ่าน'),
            'status' => __('สถานะ'), 'published_at' => __('วันเวลาเผยแพร่'), 'expires_at' => __('วันหมดอายุ'),
        ];
    }

    /**
     * @return array<string, string>
     */
    public function messages(): array
    {
        return ['expires_at.after' => __('วันหมดอายุต้องอยู่หลังวันเผยแพร่')];
    }
}
