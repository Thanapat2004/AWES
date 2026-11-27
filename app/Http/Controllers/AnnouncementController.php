<?php

namespace App\Http\Controllers;

use App\Enums\AnnouncementCategory;
use App\Http\Resources\AnnouncementPresenter;
use App\Models\Announcement;
use App\Models\AnnouncementAttachment;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\Response as HttpResponse;

/**
 * ป้ายประกาศ for every signed-in role (docs/admin.md §4, §6.3). Only announcements visibleTo the user are
 * listed or served — files included. Admin may open any (preview of drafts).
 */
class AnnouncementController extends Controller
{
    public function index(Request $request): Response
    {
        $filters = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'category' => ['nullable', Rule::enum(AnnouncementCategory::class)],
        ]);

        $announcements = Announcement::visibleTo($request->user())
            ->with('attachments')
            ->when($filters['search'] ?? null, fn ($q, $s) => $q->where(fn ($q) => $q
                ->where('title', 'like', '%'.addcslashes($s, '%_\\').'%')
                ->orWhere('body', 'like', '%'.addcslashes($s, '%_\\').'%')))
            ->when($filters['category'] ?? null, fn ($q, $c) => $q->where('category', $c))
            ->paginate(12)
            ->withQueryString();

        return Inertia::render('announcements/index', [
            'announcements' => $announcements->through(fn (Announcement $a) => AnnouncementPresenter::card($a)),
            'filters' => ['search' => $filters['search'] ?? null, 'category' => $filters['category'] ?? null],
            'categories' => collect(AnnouncementCategory::cases())->map(fn ($c) => ['value' => $c->value, 'label' => $c->label()])->all(),
        ]);
    }

    public function show(Request $request, Announcement $announcement): Response
    {
        $this->authorizeView($request, $announcement);

        return Inertia::render('announcements/show', [
            'announcement' => AnnouncementPresenter::detail($announcement->load('attachments')),
        ]);
    }

    public function file(Request $request, Announcement $announcement, AnnouncementAttachment $attachment, string $mode): HttpResponse
    {
        abort_unless($attachment->announcement_id === $announcement->id, 404);
        $this->authorizeView($request, $announcement);

        $path = $mode === 'thumb' ? ($attachment->thumb_path ?? $attachment->path) : $attachment->path;
        $disk = Storage::disk($attachment->disk);
        abort_unless($disk->exists($path), 404);

        $headers = ['Cache-Control' => 'private, max-age=3600', 'X-Content-Type-Options' => 'nosniff'];

        // ตรวจสอบ MIME type ก่อน download
        if ($mode === 'download') {
            $allowedMimes = ['image/*', 'application/pdf', 'application/msword', 'application/vnd.ms-word', 'application/vnd.openxmlformats-officedocument.wordprocessingml.document'];
            abort_unless(in_array($attachment->mime, $allowedMimes, true), 403, 'ไฟล์นี้ไม่สามารถดาวน์โหลดได้');
        }

        return $disk->download($path, $attachment->original_name, $headers);

        return $disk->response($path, $attachment->original_name, [...$headers, 'Content-Type' => $mode === 'thumb' ? 'image/webp' : $attachment->mime]);
    }

    private function authorizeView(Request $request, Announcement $announcement): void
    {
        if ($request->user()->isAdmin()) {
            return;
        }

        abort_unless(Announcement::visibleTo($request->user())->whereKey($announcement->id)->exists(), 404);
    }
}
