<?php

use App\Enums\AnnouncementCategory;
use App\Models\ActivityLog;
use App\Models\Announcement;
use App\Models\Role;
use App\Models\User;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;

beforeEach(fn () => Storage::fake('local'));

function annUser(string $role): User
{
    return User::factory()->create(['role_id' => Role::firstOrCreate(['role_name' => $role])->id]);
}

function announcement(array $attributes = []): Announcement
{
    return Announcement::create([
        'title' => 'ประชุมครู', 'body' => 'เนื้อหา **สำคัญ**', 'category' => AnnouncementCategory::General,
        'audience' => 'all', 'status' => 'published', 'published_at' => now()->subHour(), ...$attributes,
    ]);
}

test('teachers see only published, live announcements meant for them — pinned first', function () {
    $teacher = annUser('teacher');
    $visible = announcement(['title' => 'เห็น']);
    $pinned = announcement(['title' => 'ปักหมุด', 'is_pinned' => true, 'published_at' => now()->subDays(3)]);
    announcement(['title' => 'ร่าง', 'status' => 'draft']);
    announcement(['title' => 'ล่วงหน้า', 'published_at' => now()->addDay()]);
    announcement(['title' => 'หมดอายุ', 'expires_at' => now()->subMinute()]);
    announcement(['title' => 'ผู้บริหาร', 'audience' => 'supervisor']);

    expect(Announcement::visibleTo($teacher)->pluck('title')->all())->toBe(['ปักหมุด', 'เห็น']);

    $this->actingAs($teacher)->get(route('announcements.index'))
        ->assertOk()
        ->assertInertia(fn ($p) => $p->component('announcements/index')->has('announcements.data', 2));

    $hidden = Announcement::where('title', 'ผู้บริหาร')->sole();
    $this->actingAs($teacher)->get(route('announcements.show', $hidden))->assertNotFound();
    $this->actingAs(annUser('supervisor'))->get(route('announcements.show', $hidden))->assertOk();
});

test('admin creates a draft, then publishes it; publishing is logged', function () {
    $admin = annUser('admin');

    $this->actingAs($admin)->post(route('admin.announcements.store'))->assertRedirect();
    $draft = Announcement::sole();

    $this->actingAs($admin)->put(route('admin.announcements.update', $draft), [
        'title' => 'ส่งแบบประเมิน', 'body' => '- ภายใน 15 ต.ค.', 'category' => 'evaluation', 'audience' => 'teacher',
        'status' => 'published', 'is_pinned' => true,
    ])->assertRedirect(route('admin.announcements.index'));

    expect($draft->fresh())
        ->status->toBe('published')
        ->published_at->not->toBeNull()
        ->and(ActivityLog::where('action', 'announcement.published')->exists())->toBeTrue();
});

test('images are converted to WebP with a thumb; svg and php files are refused', function () {
    $admin = annUser('admin');
    $a = announcement();

    $this->actingAs($admin)->postJson(route('admin.announcements.attachments.store', $a), [
        'file' => UploadedFile::fake()->image('photo.jpg', 3000, 2000),
    ])->assertCreated()->assertJsonPath('kind', 'image')->assertJsonPath('width', 1600);

    $attachment = $a->attachments()->sole();
    Storage::disk('local')->assertExists([$attachment->path, $attachment->thumb_path]);
    expect($attachment->mime)->toBe('image/webp')->and($attachment->is_cover)->toBeTrue();

    $svg = UploadedFile::fake()->createWithContent('x.svg', '<svg xmlns="http://www.w3.org/2000/svg"><script>alert(1)</script></svg>');
    $this->actingAs($admin)->postJson(route('admin.announcements.attachments.store', $a), ['file' => $svg])->assertJsonValidationErrors('file');

    $php = UploadedFile::fake()->createWithContent('shell.php', '<?php echo 1;');
    $this->actingAs($admin)->postJson(route('admin.announcements.attachments.store', $a), ['file' => $php])->assertJsonValidationErrors('file');

    // a PHP file renamed to .pdf is caught by its real mime type
    $fake = UploadedFile::fake()->createWithContent('report.pdf', '<?php echo 1;');
    $this->actingAs($admin)->postJson(route('admin.announcements.attachments.store', $a), ['file' => $fake])->assertJsonValidationErrors('file');

    expect($a->attachments()->count())->toBe(1);
});

test('the file route checks who may see the announcement', function () {
    $admin = annUser('admin');
    $a = announcement(['audience' => 'supervisor']);
    $this->actingAs($admin)->postJson(route('admin.announcements.attachments.store', $a), [
        'file' => UploadedFile::fake()->createWithContent('doc.pdf', "%PDF-1.4\n1 0 obj<<>>endobj\ntrailer<<>>\n%%EOF"),
    ])->assertCreated();
    $attachment = $a->attachments()->sole();
    $params = ['announcement' => $a, 'attachment' => $attachment];

    $this->actingAs(annUser('teacher'))->get(route('announcements.file', [...$params, 'mode' => 'inline']))->assertNotFound();
    $this->actingAs(annUser('supervisor'))->get(route('announcements.file', [...$params, 'mode' => 'inline']))
        ->assertOk()->assertHeader('Content-Type', 'application/pdf');
    $this->actingAs(annUser('supervisor'))->get(route('announcements.file', [...$params, 'mode' => 'download']))
        ->assertOk()->assertDownload();
});

test('deleted announcements go to the trash and can be restored', function () {
    $admin = annUser('admin');
    $a = announcement();

    $this->actingAs($admin)->delete(route('admin.announcements.destroy', $a))->assertRedirect();
    expect(Announcement::visibleTo(annUser('teacher'))->count())->toBe(0);

    $this->actingAs($admin)->get(route('admin.announcements.index', ['trashed' => 1]))
        ->assertInertia(fn ($p) => $p->has('announcements.data', 1));

    $this->actingAs($admin)->post(route('admin.announcements.restore', $a->id))->assertRedirect();
    expect($a->fresh()->trashed())->toBeFalse();
});

test('teachers cannot manage announcements', function () {
    $teacher = annUser('teacher');
    $a = announcement();

    $this->actingAs($teacher)->post(route('admin.announcements.store'))->assertRedirect(route('dashboard'));
    $this->actingAs($teacher)->put(route('admin.announcements.update', $a), ['title' => 'x'])->assertRedirect(route('dashboard'));
    expect(Announcement::count())->toBe(1)->and($a->fresh()->title)->toBe('ประชุมครู');
});

test('a picture-only announcement can be published without text; one with neither is refused', function () {
    $admin = annUser('admin');
    $poster = announcement(['title' => '', 'body' => '', 'status' => 'draft', 'published_at' => null]);
    $payload = ['title' => 'โปสเตอร์กิจกรรม', 'body' => '', 'category' => 'general', 'audience' => 'all', 'status' => 'published'];

    // no text and no picture yet → refused
    $this->actingAs($admin)->put(route('admin.announcements.update', $poster), $payload)->assertSessionHasErrors('body');

    $this->actingAs($admin)->postJson(route('admin.announcements.attachments.store', $poster), [
        'file' => UploadedFile::fake()->image('poster.jpg', 1200, 1600),
    ])->assertCreated();

    $this->actingAs($admin)->put(route('admin.announcements.update', $poster), $payload)->assertSessionHasNoErrors();
    expect($poster->fresh())->status->toBe('published')->body->toBe('');
});
