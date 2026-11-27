<?php

namespace App\Http\Controllers;

use App\Http\Requests\StoreContactMessageRequest;
use App\Models\ContactMessage;
use App\Support\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

/**
 * ติดต่อผู้ดูแลระบบ — teachers and supervisors send a message and read the admin's reply (docs/admin.md §14).
 */
class ContactController extends Controller
{
    public function index(Request $request): Response
    {
        $messages = ContactMessage::where('user_id', $request->user()->id)
            ->with('replier:id,name')
            ->latest()
            ->limit(50)
            ->get();

        // replies not seen before this visit are marked "ใหม่" once, then count as read (clears the sidebar badge)
        $unread = $messages->filter->hasUnreadReply()->pluck('id');
        // (not on a hover prefetch, nor while an admin is signed in as this user)
        if ($unread->isNotEmpty() && ! $request->prefetch() && ! $request->session()->has('impersonator_id')) {
            ContactMessage::whereKey($unread)->update(['reply_read_at' => now()]);
        }

        return Inertia::render('contact', [
            'messages' => $messages->map(fn (ContactMessage $m) => [
                ...$m->present(),
                'isNewReply' => $unread->contains($m->id),
            ])->all(),
            'categories' => collect(ContactMessage::CATEGORIES)
                ->map(fn (string $label, string $key) => ['key' => $key, 'label' => __($label)])
                ->values()
                ->all(),
        ]);
    }

    public function store(StoreContactMessageRequest $request): RedirectResponse
    {
        $message = ContactMessage::create([
            ...$request->validated(),
            'user_id' => $request->user()->id,
            'status' => 'new',
        ]);

        ActivityLogger::log('contact.sent', $message, "ส่งข้อความถึงผู้ดูแลระบบ: {$message->subject}");

        Inertia::flash('toast', ['type' => 'success', 'message' => __('ส่งข้อความถึงผู้ดูแลระบบเรียบร้อยแล้ว — ท่านสามารถติดตามคำตอบได้ที่หน้านี้')]);

        return to_route('contact.index');
    }
}
