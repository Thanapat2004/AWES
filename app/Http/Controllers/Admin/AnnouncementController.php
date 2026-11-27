<?php

namespace App\Http\Controllers\Admin;

use App\Enums\AnnouncementCategory;
use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SaveAnnouncementRequest;
use App\Http\Resources\AnnouncementPresenter;
use App\Models\Announcement;
use App\Models\AnnouncementAttachment;
use App\Services\Admin\AnnouncementFiles;
use App\Support\ActivityLogger;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * ป้ายประกาศ — docs/admin.md §6.
 */
class AnnouncementController extends Controller
{
    public function __construct(private AnnouncementFiles $files) {}

    public function index(Request $request): Response
    {
        $this->cleanUp();
        $trashed = $request->boolean('trashed');

        $announcements = Announcement::query()
            ->when($trashed, fn ($q) => $q->onlyTrashed())
            ->where('title', '!=', '')
            ->with(['attachments', 'updater:id,name'])
            ->orderByDesc('is_pinned')
            ->orderByDesc('updated_at')
            ->paginate(25)
            ->withQueryString();

        return Inertia::render('admin/announcements/index', [
            'announcements' => $announcements->through(fn (Announcement $a) => [
                ...AnnouncementPresenter::card($a),
                'status' => $a->status,
                'audience' => $a->audience,
                'state' => AnnouncementPresenter::state($a),
                'expiresAt' => $a->expires_at?->toIso8601String(),
                'updatedBy' => $a->updater?->name,
                'updatedAt' => $a->updated_at?->toIso8601String(),
                'deletedAt' => $a->deleted_at?->toIso8601String(),
            ]),
            'trashed' => $trashed,
            'trashDays' => config('admin.announcements.trash_days'),
        ]);
    }

    /**
     * "สร้างประกาศ" makes an empty draft right away, so files can be attached before the first save (docs/admin.md §6.2).
     * Untitled drafts older than 24 h are removed by cleanUp().
     */
    public function store(Request $request): RedirectResponse
    {
        $announcement = Announcement::create([
            'title' => '', 'body' => '', 'category' => AnnouncementCategory::General, 'audience' => 'all',
            'status' => 'draft', 'created_by' => $request->user()->id, 'updated_by' => $request->user()->id,
        ]);

        return to_route('admin.announcements.edit', $announcement);
    }

    public function edit(Announcement $announcement): Response
    {
        $announcement->load('attachments');

        return Inertia::render('admin/announcements/form', [
            'announcement' => [
                ...AnnouncementPresenter::detail($announcement),
                'status' => $announcement->status,
                'audience' => $announcement->audience,
                'publishedAt' => $announcement->published_at?->toIso8601String(),
                'expiresAt' => $announcement->expires_at?->toIso8601String(),
                'isNew' => $announcement->title === '',
            ],
            'categories' => collect(AnnouncementCategory::cases())->map(fn ($c) => ['value' => $c->value, 'label' => $c->label()])->all(),
            'limits' => [
                'maxFiles' => config('admin.announcements.max_files'),
                'maxTotalMb' => config('admin.announcements.max_total_kb') / 1024,
                'accept' => collect(config('admin.announcements.types'))->flatMap(fn ($t) => array_map(fn ($e) => ".{$e}", $t['extensions']))->join(','),
            ],
        ]);
    }

    public function update(SaveAnnouncementRequest $request, Announcement $announcement): RedirectResponse
    {
        $data = $request->validated();
        $data['body'] ??= ''; // picture-only announcement
        $wasPublished = $announcement->status === 'published';
        $isNew = $announcement->title === '';
        $old = $isNew ? null : $announcement->only(array_keys($data));

        if ($data['status'] === 'published' && $data['published_at'] === null) {
            $data['published_at'] = $announcement->published_at ?? now();
        }

        $announcement->fill([...$data, 'updated_by' => $request->user()->id])->save();

        ActivityLogger::log(
            match (true) {
                $data['status'] === 'published' && ! $wasPublished => 'announcement.published',
                $isNew => 'announcement.created',
                default => 'announcement.updated',
            },
            $announcement,
            ($data['status'] === 'published' && ! $wasPublished ? 'เผยแพร่ประกาศ ' : ($isNew ? 'สร้างประกาศ ' : 'แก้ไขประกาศ ')).$announcement->title,
            $old ? collect($old)->map(fn ($v) => $v instanceof \BackedEnum ? $v->value : ($v instanceof \DateTimeInterface ? $v->format('Y-m-d H:i') : $v))->all() : null,
            collect($data)->except('body')->all(),
        );

        Inertia::flash('toast', $data['status'] === 'published'
            ? ['type' => 'success', 'message' => $announcement->published_at->isFuture() ? __('บันทึกเรียบร้อยแล้ว — ประกาศจะเผยแพร่ตามเวลาที่กำหนดไว้') : __('เผยแพร่ประกาศเรียบร้อยแล้ว — ประกาศจะแสดงเป็นหน้าต่างแจ้งเตือนบนแดชบอร์ดของครู')]
            : ['type' => 'info', 'message' => __('บันทึกเป็นฉบับร่างเรียบร้อยแล้ว (ยังไม่แสดงต่อครู)')]);

        return to_route('admin.announcements.index');
    }

    public function destroy(Announcement $announcement): RedirectResponse
    {
        $announcement->delete();
        ActivityLogger::log('announcement.deleted', $announcement, "ลบประกาศ {$announcement->title} (กู้คืนได้ภายใน ".config('admin.announcements.trash_days').' วัน)');

        Inertia::flash('toast', ['type' => 'success', 'message' => __('ย้ายประกาศไปถังขยะเรียบร้อยแล้ว')]);

        return back();
    }

    public function restore(int $announcement): RedirectResponse
    {
        $model = Announcement::onlyTrashed()->findOrFail($announcement);
        $model->restore();
        ActivityLogger::log('announcement.restored', $model, "กู้คืนประกาศ {$model->title}");

        Inertia::flash('toast', ['type' => 'success', 'message' => __('กู้คืนประกาศเรียบร้อยแล้ว')]);

        return back();
    }

    public function storeAttachment(Request $request, Announcement $announcement): JsonResponse
    {
        $request->validate(['file' => ['required', 'file']], ['file.required' => __('กรุณาเลือกไฟล์'), 'file.uploaded' => __('อัปโหลดไม่สำเร็จ (ไฟล์อาจมีขนาดเกินกว่าที่เซิร์ฟเวอร์รองรับ)')]);

        $attachment = $this->files->store($announcement, $request->file('file'));
        ActivityLogger::log('announcement.attachment_added', $announcement, "แนบไฟล์ {$attachment->original_name} ในประกาศ", new: ['attachment_id' => $attachment->id, 'size' => $attachment->size]);

        return response()->json(AnnouncementPresenter::attachment($attachment), 201);
    }

    public function destroyAttachment(Announcement $announcement, AnnouncementAttachment $attachment): JsonResponse
    {
        abort_unless($attachment->announcement_id === $announcement->id, 404);
        $name = $attachment->original_name;
        $this->files->delete($attachment);
        ActivityLogger::log('announcement.attachment_removed', $announcement, "ลบไฟล์แนบ {$name}");

        return response()->json(['ok' => true]);
    }

    public function orderAttachments(Request $request, Announcement $announcement): JsonResponse
    {
        $data = $request->validate([
            'ids' => ['required', 'array'],
            'ids.*' => ['integer'],
            'cover_id' => ['nullable', 'integer'],
        ]);

        $this->files->reorder($announcement, $data['ids'], $data['cover_id'] ?? null);

        return response()->json(
            $announcement->attachments()->get()->map(fn ($a) => AnnouncementPresenter::attachment($a))->all(),
        );
    }

    /**
     * No cron on the host: expired leftovers are removed when an admin opens the list.
     */
    private function cleanUp(): void
    {
        $stale = Announcement::withTrashed()
            ->where(fn ($q) => $q
                ->where(fn ($q) => $q->where('title', '')->where('created_at', '<', now()->subDay()))
                ->orWhere('deleted_at', '<', now()->subDays((int) config('admin.announcements.trash_days'))))
            ->limit(50)
            ->get();

        foreach ($stale as $announcement) {
            $this->files->purge($announcement);
            $announcement->forceDelete();
        }
    }
}
