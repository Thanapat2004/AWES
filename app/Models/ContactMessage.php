<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * ติดต่อผู้ดูแลระบบ (docs/admin.md §14) — one message from a signed-in user and the admin's reply.
 */
#[Fillable([
    'user_id', 'category', 'subject', 'body', 'status',
    'reply', 'replied_by', 'replied_at', 'reply_read_at',
])]
class ContactMessage extends Model
{
    /** category => Thai label (translated with __() where shown) */
    public const CATEGORIES = [
        'account' => 'บัญชีและรหัสผ่าน',
        'evaluation' => 'แบบประเมิน',
        'data' => 'ข้อมูลส่วนตัวไม่ถูกต้อง',
        'bug' => 'ระบบขัดข้อง / แจ้งปัญหา',
        'suggestion' => 'ข้อเสนอแนะ',
        'other' => 'อื่น ๆ',
    ];

    /** status => Thai label */
    public const STATUSES = [
        'new' => 'ใหม่',
        'in_progress' => 'กำลังดำเนินการ',
        'resolved' => 'แก้ไขแล้ว',
    ];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'replied_at' => 'datetime',
            'reply_read_at' => 'datetime',
        ];
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function user(): BelongsTo
    {
        return $this->belongsTo(User::class);
    }

    /**
     * @return BelongsTo<User, $this>
     */
    public function replier(): BelongsTo
    {
        return $this->belongsTo(User::class, 'replied_by');
    }

    public function hasUnreadReply(): bool
    {
        return $this->replied_at !== null && $this->reply_read_at === null;
    }

    /**
     * The fields both the sender's page and the admin pages show.
     *
     * @return array<string, mixed>
     */
    public function present(): array
    {
        return [
            'id' => $this->id,
            'category' => $this->category,
            'categoryLabel' => __(self::CATEGORIES[$this->category] ?? $this->category),
            'subject' => $this->subject,
            'body' => $this->body,
            'status' => $this->status,
            'statusLabel' => __(self::STATUSES[$this->status] ?? $this->status),
            'reply' => $this->reply,
            'repliedBy' => $this->replier?->name,
            'repliedAt' => $this->replied_at?->toIso8601String(),
            'createdAt' => $this->created_at?->toIso8601String(),
        ];
    }
}
