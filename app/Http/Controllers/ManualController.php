<?php

namespace App\Http\Controllers;

use Illuminate\Http\Request;
use Illuminate\Support\Facades\Route;
use Inertia\Inertia;
use Inertia\Response;

class ManualController extends Controller
{
    /**
     * คู่มือการใช้งาน — the manuals the signed-in role may read (config/user_manual.php), one tab each.
     * The config is the Thai source text; every displayed string goes through __() (lang/{en,zh}.json).
     */
    public function __invoke(Request $request): Response
    {
        $role = (string) $request->user()->loadMissing('role')->role?->role_name;
        $keys = config("user_manual.audience.{$role}", ['common']);

        $manuals = collect($keys)->map(fn (string $key) => [
            'key' => $key,
            'label' => __(config("user_manual.manuals.{$key}.label")),
            'summary' => __(config("user_manual.manuals.{$key}.summary")),
            'chapters' => collect(config("user_manual.manuals.{$key}.chapters"))->map(fn (array $chapter) => [
                'id' => $chapter['id'],
                'title' => __($chapter['title']),
                'icon' => $chapter['icon'],
                'intro' => __($chapter['intro']),
                'steps' => array_map(__(...), $chapter['steps']),
                'tips' => array_map(__(...), $chapter['tips'] ?? []),
                'link' => isset($chapter['link']) && Route::has($chapter['link']['route'])
                    ? ['url' => route($chapter['link']['route'], absolute: false), 'label' => __($chapter['link']['label'])]
                    : null,
            ])->all(),
        ])->values()->all();

        return Inertia::render('manual', [
            'manuals' => $manuals,
            // own role first; admin also reads the supervisor/teacher manuals to help users
            'initial' => $keys[1] ?? $keys[0],
        ]);
    }
}
