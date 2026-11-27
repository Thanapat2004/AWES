<?php

use App\Models\ActivityLog;
use App\Models\ContactMessage;
use App\Models\Role;
use App\Models\User;

function contactUser(string $role): User
{
    return User::factory()->create(['role_id' => Role::firstOrCreate(['role_name' => $role])->id]);
}

function contactMessage(User $from, array $attributes = []): ContactMessage
{
    return ContactMessage::create([
        'user_id' => $from->id, 'category' => 'account', 'subject' => 'เข้าแบบประเมินไม่ได้',
        'body' => 'กดทำต่อแล้วขึ้นข้อความหมดเวลา', 'status' => 'new', ...$attributes,
    ]);
}

test('a teacher sends a message to the admins and sees it on the contact page', function () {
    $teacher = contactUser('teacher');

    $this->actingAs($teacher)
        ->post(route('contact.store'), ['category' => 'data', 'subject' => 'ขอแก้ไขกลุ่มสาระ', 'body' => 'ระบบแสดงกลุ่มสาระคณิตศาสตร์ แต่ผมอยู่วิทยาศาสตร์'])
        ->assertRedirect(route('contact.index'));

    $message = ContactMessage::sole();
    expect($message->user_id)->toBe($teacher->id)
        ->and($message->status)->toBe('new')
        ->and(ActivityLog::where('action', 'contact.sent')->exists())->toBeTrue();

    $this->actingAs($teacher)->get(route('contact.index'))
        ->assertOk()
        ->assertInertia(fn ($p) => $p->component('contact')
            ->has('messages', 1)
            ->where('messages.0.subject', 'ขอแก้ไขกลุ่มสาระ')
            ->where('messages.0.statusLabel', 'ใหม่')
            ->has('categories', count(ContactMessage::CATEGORIES)));
});

test('supervisors can send too; the message needs a topic, a subject and enough detail', function () {
    $this->actingAs(contactUser('supervisor'))
        ->post(route('contact.store'), ['category' => 'nope', 'subject' => '', 'body' => 'สั้น'])
        ->assertSessionHasErrors(['category' => 'กรุณาเลือกหัวข้อ', 'subject' => 'กรุณากรอกเรื่อง', 'body']);

    expect(ContactMessage::count())->toBe(0);
});

test('admins and guests cannot use the contact page', function () {
    // wrong role → back to their own overview (EnsureRole)
    $this->actingAs(contactUser('admin'))->get(route('contact.index'))->assertRedirect(route('dashboard'));
    $this->actingAs(contactUser('admin'))->post(route('contact.store'), ['category' => 'other', 'subject' => 'x', 'body' => 'ข้อความทดสอบยาวพอ'])->assertRedirect(route('dashboard'));
    expect(ContactMessage::count())->toBe(0);
    auth()->logout();
    $this->get(route('contact.index'))->assertRedirect(route('login'));
});

test('a user only sees their own messages', function () {
    $me = contactUser('teacher');
    contactMessage(contactUser('teacher'), ['subject' => 'ของคนอื่น']);
    contactMessage($me, ['subject' => 'ของฉัน']);

    $this->actingAs($me)->get(route('contact.index'))
        ->assertInertia(fn ($p) => $p->has('messages', 1)->where('messages.0.subject', 'ของฉัน'));
});

test('the admin inbox lists new messages first, opening one marks it in progress', function () {
    $admin = contactUser('admin');
    $teacher = contactUser('teacher');
    $done = contactMessage($teacher, ['subject' => 'เสร็จแล้ว', 'status' => 'resolved']);
    $new = contactMessage($teacher, ['subject' => 'ใหม่ล่าสุด']);

    $this->actingAs($admin)->get(route('admin.messages.index'))
        ->assertOk()
        ->assertInertia(fn ($p) => $p->component('admin/messages/index')
            ->where('messages.data.0.id', $new->id)
            ->has('messages.data.0.senderAvatar')
            ->where('counts.new', 1)
            ->where('counts.resolved', 1)
            ->where('auth.newMessages', 1));

    $this->actingAs($admin)->get(route('admin.messages.show', $new))
        ->assertInertia(fn ($p) => $p->component('admin/messages/show')->where('sender.id', $teacher->id)->has('sender.avatarUrl'));
    expect($new->fresh()->status)->toBe('in_progress')
        ->and($done->fresh()->status)->toBe('resolved');
});

test('the admin replies, the sender gets a badge until they open the contact page', function () {
    $admin = contactUser('admin');
    $teacher = contactUser('teacher');
    $message = contactMessage($teacher);

    $this->actingAs($admin)
        ->put(route('admin.messages.update', $message), ['reply' => 'เปิดให้แก้ใหม่แล้วครับ', 'status' => 'resolved'])
        ->assertRedirect(route('admin.messages.show', $message));

    $message->refresh();
    expect($message->reply)->toBe('เปิดให้แก้ใหม่แล้วครับ')
        ->and($message->status)->toBe('resolved')
        ->and($message->replied_by)->toBe($admin->id)
        ->and($message->reply_read_at)->toBeNull()
        ->and(ActivityLog::where('action', 'contact.replied')->exists())->toBeTrue();

    // the badge shows on any page; a hover prefetch of the contact page doesn't count as reading it
    $this->actingAs($teacher)->get(route('manual'))->assertInertia(fn ($p) => $p->where('auth.contactUnread', 1));
    $this->actingAs($teacher)->withHeaders(['Purpose' => 'prefetch', 'X-Inertia' => 'true'])->get(route('contact.index'));
    expect($message->fresh()->reply_read_at)->toBeNull();
    $this->flushHeaders();
    $this->actingAs($teacher)->get(route('contact.index'))
        ->assertInertia(fn ($p) => $p->where('messages.0.isNewReply', true)->where('messages.0.reply', 'เปิดให้แก้ใหม่แล้วครับ'));
    $this->actingAs($teacher)->get(route('manual'))->assertInertia(fn ($p) => $p->where('auth.contactUnread', 0));
});

test('only admins can open, answer or delete messages', function () {
    $message = contactMessage(contactUser('teacher'));
    $supervisor = contactUser('supervisor');

    $this->actingAs($supervisor)->get(route('admin.messages.index'))->assertRedirect(route('dashboard'));
    $this->actingAs($supervisor)->put(route('admin.messages.update', $message), ['reply' => 'x', 'status' => 'resolved'])->assertRedirect(route('dashboard'));
    $this->actingAs($supervisor)->delete(route('admin.messages.destroy', $message))->assertRedirect(route('dashboard'));
    expect($message->fresh()->reply)->toBeNull();

    $this->actingAs(contactUser('admin'))->delete(route('admin.messages.destroy', $message))->assertRedirect(route('admin.messages.index'));
    expect(ContactMessage::count())->toBe(0)
        ->and(ActivityLog::where('action', 'contact.deleted')->exists())->toBeTrue();
});

test('an admin signed in as a teacher cannot send a message in their name', function () {
    $teacher = contactUser('teacher');

    $this->actingAs($teacher)
        ->withSession(['impersonator_id' => contactUser('admin')->id])
        ->post(route('contact.store'), ['category' => 'other', 'subject' => 'ทดสอบ', 'body' => 'ข้อความที่ไม่ควรถูกส่ง'])
        ->assertRedirect();

    expect(ContactMessage::count())->toBe(0);
});
