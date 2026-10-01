<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Attributes\Fillable;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;

/**
 * A file of an announcement on the private `local` disk — served only through a controller that checks
 * Announcement::visibleTo (docs/admin.md §3.4).
 */
#[Fillable([
    'announcement_id', 'disk', 'path', 'original_name', 'mime', 'size', 'kind',
    'width', 'height', 'thumb_path', 'sort_order', 'is_cover',
])]
class AnnouncementAttachment extends Model
{
    public const KINDS = ['image', 'pdf', 'office', 'other'];

    /**
     * @return array<string, string>
     */
    protected function casts(): array
    {
        return [
            'size' => 'integer',
            'width' => 'integer',
            'height' => 'integer',
            'sort_order' => 'integer',
            'is_cover' => 'boolean',
        ];
    }

    /**
     * @return BelongsTo<Announcement, $this>
     */
    public function announcement(): BelongsTo
    {
        return $this->belongsTo(Announcement::class);
    }
}
