<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\ReplyContactMessageRequest;
use App\Models\ContactMessage;
use App\Support\ActivityLogger;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * ข้อความจากผู้ใช้ — the admin inbox of ติดต่อผู้ดูแลระบบ messages (docs/admin.md §14).
 */
class ContactMessageController extends Controller
{
    public function index(Request $request): Response
    {
        $status = $request->query('status');
        $status = is_string($status) && array_key_exists($status, ContactMessage::STATUSES) ? $status : null;
        $search = trim((string) $request->query('search', ''));
        $like = '%'.addcslashes($search, '%_\\').'%';

        $messages = ContactMessage::query()
            ->with(['user:id,name,username,role_id', 'user.role:id,role_name', 'user.teacher:id,user_id,avatar_url'])
            ->when($status, fn (Builder $q) => $q->where('status', $status))
            ->when($search !== '', fn (Builder $q) => $q->where(fn (Builder $q) => $q
                ->where('subject', 'like', $like)
                ->orWhere('body', 'like', $like)
                ->orWhereHas('user', fn (Builder $q) => $q->where('name', 'like', $like)->orWhere('username', 'like', $like))))
            // open messages first, then newest
            ->orderByRaw("case status when 'new' then 0 when 'in_progress' then 1 else 2 end")
            ->latest()
            ->paginate(25)
            ->withQueryString();

        return Inertia::render('admin/messages/index', [
            'messages' => $messages->through(fn (ContactMessage $m) => [
                ...$m->present(),
                'sender' => $m->user?->name,
                'senderRole' => $m->user?->role?->role_name,
                'senderAvatar' => $m->user?->teacher?->avatar_src,
            ]),
            'filters' => ['status' => $status, 'search' => $search],
            'counts' => [
                'all' => ContactMessage::count(),
                ...collect(ContactMessage::STATUSES)->map(fn ($label, $key) => ContactMessage::where('status', $key)->count())->all(),
            ],
            'statuses' => collect(ContactMessage::STATUSES)->map(fn ($label) => __($label))->all(),
        ]);
    }

    public function show(ContactMessage $message): Response
    {
        // opening a new message means the admin has seen it
        if ($message->status === 'new') {
            $message->update(['status' => 'in_progress']);
        }

        $message->load(['user.role', 'user.teacher', 'replier:id,name']);
        $user = $message->user;

        return Inertia::render('admin/messages/show', [
            'message' => $message->present(),
            'sender' => $user ? [
                'id' => $user->id,
                'name' => $user->name,
                'username' => $user->username,
                'email' => $user->email,
                'role' => $user->role?->role_name,
                'department' => $user->teacher?->department,
                'position' => $user->teacher?->position,
                'isActive' => (bool) $user->is_active,
                'avatarUrl' => $user->teacher?->avatar_src,
            ] : null,
            'statuses' => collect(ContactMessage::STATUSES)->map(fn ($label) => __($label))->all(),
        ]);
    }

    public function update(ReplyContactMessageRequest $request, ContactMessage $message): RedirectResponse
    {
        $old = $message->only(['status', 'reply']);
        $reply = trim((string) $request->validated('reply'));

        $message->status = $request->validated('status');
        if ($reply !== '' && $reply !== $message->reply) {
            $message->fill([
                'reply' => $reply,
                'replied_by' => $request->user()->id,
                'replied_at' => now(),
                'reply_read_at' => null,
            ]);
        }
        $message->save();

        ActivityLogger::log('contact.replied', $message, "ตอบข้อความ: {$message->subject}", $old, $message->only(['status', 'reply']));

        Inertia::flash('toast', ['type' => 'success', 'message' => __('บันทึกคำตอบเรียบร้อยแล้ว — ผู้ส่งจะเห็นคำตอบในหน้าติดต่อผู้ดูแลระบบ')]);

        return to_route('admin.messages.show', $message);
    }

    public function destroy(ContactMessage $message): RedirectResponse
    {
        ActivityLogger::log('contact.deleted', $message, "ลบข้อความ: {$message->subject}", $message->only(['user_id', 'subject', 'status']));
        $message->delete();

        Inertia::flash('toast', ['type' => 'success', 'message' => __('ลบข้อความเรียบร้อยแล้ว')]);

        return to_route('admin.messages.index');
    }
}
