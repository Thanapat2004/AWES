<?php

namespace App\Http\Resources;

use App\Enums\AnnouncementCategory;
use App\Models\Announcement;
use App\Models\AnnouncementAttachment;
use App\Models\User;
use Illuminate\Support\Str;

/**
 * The shapes the announcement pages receive — the same for the admin preview and for teachers.
 */
class AnnouncementPresenter
{
    /**
     * @return array<string, mixed>
     */
    public static function card(Announcement $a): array
    {
        $cover = $a->attachments->firstWhere('is_cover', true);

        return [
            'id' => $a->id,
            'title' => $a->title,
            'excerpt' => Str::limit(trim(preg_replace('/[#>*_`\[\]()!-]+/u', ' ', strip_tags($a->body)) ?? ''), 160),
            'category' => $a->category->value,
            'categoryLabel' => $a->category->label(),
            'isPinned' => $a->is_pinned,
            'publishedAt' => $a->published_at?->toIso8601String(),
            'coverUrl' => $cover ? self::fileUrl($cover, 'thumb') : null,
            'attachmentCount' => $a->attachments->count(),
            'url' => route('announcements.show', $a),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public static function detail(Announcement $a): array
    {
        return [
            ...self::card($a),
            'body' => $a->body,
            'attachments' => $a->attachments->map(fn ($att) => self::attachment($att))->values()->all(),
        ];
    }

    /**
     * @return array<string, mixed>
     */
    public static function attachment(AnnouncementAttachment $att): array
    {
        return [
            'id' => $att->id,
            'name' => $att->original_name,
            'kind' => $att->kind,
            'mime' => $att->mime,
            'size' => $att->size,
            'width' => $att->width,
            'height' => $att->height,
            'isCover' => $att->is_cover,
            'inlineUrl' => in_array($att->kind, ['image', 'pdf'], true) ? self::fileUrl($att, 'inline') : null,
            'thumbUrl' => $att->thumb_path ? self::fileUrl($att, 'thumb') : null,
            'downloadUrl' => self::fileUrl($att, 'download'),
        ];
    }

    /**
     * Dashboard (docs/admin.md §6.3): live `urgent` ones as red bars + the latest (pinned first). Full content is
     * sent, because teachers read announcements in a dialog that opens by itself for ones they have not seen.
     *
     * @return array{urgent: list<array<string, mixed>>, latest: list<array<string, mixed>>}
     */
    public static function forDashboard(User $user): array
    {
        $visible = Announcement::visibleTo($user)->with('attachments')->limit(10)->get();
        $detail = fn (Announcement $a) => [...self::detail($a), 'version' => $a->updated_at?->timestamp];

        return [
            'urgent' => $visible->filter(fn ($a) => $a->category === AnnouncementCategory::Urgent)->take(3)->map($detail)->values()->all(),
            'latest' => $visible->take(5)->map($detail)->values()->all(),
        ];
    }

    /** draft · scheduled · live · expired */
    public static function state(Announcement $a): string
    {
        return match (true) {
            $a->status !== 'published' => 'draft',
            $a->published_at?->isFuture() => 'scheduled',
            $a->expires_at?->isPast() => 'expired',
            default => 'live',
        };
    }

    private static function fileUrl(AnnouncementAttachment $att, string $mode): string
    {
        return route('announcements.file', ['announcement' => $att->announcement_id, 'attachment' => $att->id, 'mode' => $mode]);
    }
}
