<?php

use Illuminate\Support\Facades\Storage;

beforeEach(function () {
    Storage::fake('public');
    Storage::fake('local');
});

test('legacy public evidence remains untouched during a dry run', function () {
    Storage::disk('public')->put('evidence/42/plan.pdf', 'legacy evidence');

    $this->artisan('evidence:secure')
        ->expectsOutputToContain('Dry run')
        ->assertSuccessful();

    Storage::disk('public')->assertExists('evidence/42/plan.pdf');
    Storage::disk('local')->assertMissing('evidence/42/plan.pdf');
});

test('legacy public evidence is copied and removed only when explicitly applied', function () {
    Storage::disk('public')->put('evidence/42/plan.pdf', 'legacy evidence');

    $this->artisan('evidence:secure', ['--apply' => true])->assertSuccessful();

    Storage::disk('local')->assertExists('evidence/42/plan.pdf');
    Storage::disk('public')->assertMissing('evidence/42/plan.pdf');
    expect(Storage::disk('local')->get('evidence/42/plan.pdf'))->toBe('legacy evidence');
});
