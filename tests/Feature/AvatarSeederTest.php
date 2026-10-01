<?php

use App\Models\Teacher;
use Database\Seeders\AvatarSeeder;
use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('public');
});

/**
 * A teacher account whose email is in the avatars manifest, and its photo file name.
 *
 * @return array{Teacher, string}
 */
function teacherInManifest(): array
{
    $manifest = json_decode(file_get_contents(database_path('seeders/data/avatars/avatars_manifest.json')), true);
    $item = collect($manifest['items'])->firstWhere('matched_by', 'email');

    $teacher = Teacher::factory()->create();
    $teacher->user->update(['email' => strtoupper($item['email'])]);

    return [$teacher, $item['file']];
}

test('the seeder copies the photo and sets avatar_url for teachers without one', function () {
    [$teacher, $file] = teacherInManifest();

    $this->seed(AvatarSeeder::class);

    $teacher = $teacher->fresh();
    expect($teacher->avatar_url)->toBe("avatars/{$file}")
        ->and($teacher->avatar_src)->toBe(Storage::disk('public')->url("avatars/{$file}"));
    Storage::disk('public')->assertExists("avatars/{$file}");
});

test('re-running the seeder never replaces a photo that was changed later', function () {
    [$teacher] = teacherInManifest();
    $teacher->update(['avatar_url' => 'avatars/uploaded-by-teacher.webp']);

    $this->seed(AvatarSeeder::class);
    $this->seed(AvatarSeeder::class);

    expect($teacher->fresh()->avatar_url)->toBe('avatars/uploaded-by-teacher.webp');
});

test('avatar_src is null without a photo', function () {
    expect(Teacher::factory()->create(['avatar_url' => null])->avatar_src)->toBeNull();
});
