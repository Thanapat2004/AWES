<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Admin\UserImporter;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;

/**
 * นำเข้าผู้ใช้จาก CSV — preview first, then confirm (docs/admin.md §5).
 */
class UserImportController extends Controller
{
    private const SESSION_KEY = 'admin.user-import';

    public function __construct(private UserImporter $importer) {}

    public function show(Request $request): Response
    {
        return Inertia::render('admin/users/import', [
            'preview' => $request->session()->get(self::SESSION_KEY),
            'maxRows' => UserImporter::MAX_ROWS,
        ]);
    }

    public function preview(Request $request): RedirectResponse
    {
        $request->validate(
            ['file' => ['required', 'file', 'extensions:csv,txt', 'max:2048']],
            ['file.required' => __('กรุณาเลือกไฟล์ CSV'), 'file.extensions' => __('ต้องเป็นไฟล์ .csv เท่านั้น')],
        );

        $result = $this->importer->preview($request->file('file')->getRealPath());

        if ($result['error'] !== null) {
            throw ValidationException::withMessages(['file' => $result['error']]);
        }

        $request->session()->put(self::SESSION_KEY, [
            'fileName' => $request->file('file')->getClientOriginalName(),
            'rows' => $result['rows'],
        ]);

        return to_route('admin.users.import.show');
    }

    public function store(Request $request): RedirectResponse
    {
        $preview = $request->session()->pull(self::SESSION_KEY);

        if ($preview === null) {
            throw ValidationException::withMessages(['file' => __('รายการตัวอย่างหมดอายุแล้ว กรุณาอัปโหลดไฟล์อีกครั้ง')]);
        }

        $counts = $this->importer->import($preview['rows']);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('นำเข้าข้อมูลเรียบร้อยแล้ว: เพิ่ม :created คน · ปรับปรุง :updated คน', ['created' => $counts['created'], 'updated' => $counts['updated']])]);

        return to_route('admin.users.index');
    }

    public function cancel(Request $request): RedirectResponse
    {
        $request->session()->forget(self::SESSION_KEY);

        return to_route('admin.users.import.show');
    }
}
