<?php

namespace App\Http\Controllers\Teacher;

use App\Http\Controllers\Controller;
use Illuminate\Http\Request;
use Inertia\Inertia;
use Inertia\Response;

class GuideController extends Controller
{
    /**
     * คู่มือการประเมิน — every instruction section of the teacher's form on one printable page.
     */
    public function __invoke(Request $request): Response
    {
        $standing = $request->user()->teacher?->academic_standing;
        $key = config("evaluation_forms.by_standing.{$standing}", config('evaluation_forms.default'));
        $form = config("evaluation_forms.forms.{$key}");

        return Inertia::render('teacher/guide', [
            'formTitle' => $form['title'],
            'formSubtitle' => $form['subtitle'],
            'instructions' => $form['instructions'],
            'levelHints' => $form['level_hints'],
        ]);
    }
}
