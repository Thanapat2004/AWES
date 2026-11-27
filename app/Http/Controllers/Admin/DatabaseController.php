<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Services\Admin\DatabaseBrowser;
use App\Support\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Str;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\BinaryFileResponse;
use Symfony\Component\HttpFoundation\StreamedResponse;
use ZipArchive;

/**
 * ฐานข้อมูล — whitelisted tables only (docs/admin.md §8). `{table}` is constrained to the whitelist in the route.
 */
class DatabaseController extends Controller
{
    public function __construct(private DatabaseBrowser $db, private Request $request) {}

    public function index(): Response
    {
        return Inertia::render('admin/database/index', ['tables' => $this->db->summary()]);
    }

    public function table(Request $request, string $table): Response
    {
        abort_unless($this->db->can($table, 'read'), 404);
        abort_unless($request->user()->isAdmin() || $this->db->can($table, 'read'), 403);
        $filters = $this->filters($request);
        $columns = $this->db->columns($table);
        $rows = $this->db->query($table, $filters)->paginate(config('admin.database.per_page'))->withQueryString();

        return Inertia::render('admin/database/table', [
            'table' => $this->meta($table),
            'columns' => $columns,
            'rows' => $rows->through(fn ($row) => collect((array) $row)->map(fn ($v) => is_string($v) && mb_strlen($v) > 120 ? ['truncated' => mb_substr($v, 0, 120), 'full' => mb_substr($v, 0, 20000)] : $v)->all()),
            'filters' => $filters,
        ]);
    }

    public function create(string $table): Response
    {
        abort_unless($request->user()->isAdmin() || $this->db->can($table, 'create'), 403);
        abort_unless($this->db->can($table, 'create'), 404);

        return $this->form($table, null);
    }

    public function edit(string $table, int $id): Response
    {
        abort_unless($request->user()->isAdmin() || $this->db->can($table, 'update'), 403);
        abort_unless($this->db->can($table, 'update'), 404);

        return $this->form($table, $this->db->find($table, $id) ?? abort(404));
    }

    public function store(Request $request, string $table): RedirectResponse
    {
        abort_unless($request->user()->isAdmin() || $this->db->can($table, 'create'), 403);
        abort_unless($this->db->can($table, 'create'), 404);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('เพิ่มแถว #:id เรียบร้อยแล้ว', ['id' => $id])]);

        return to_route('admin.database.table', ['table' => $table, 'column' => 'id', 'op' => 'eq', 'value' => $id]);
    }

    public function update(Request $request, string $table, int $id): RedirectResponse
    {
        abort_unless($request->user()->isAdmin() || $this->db->can($table, 'update'), 403);
        abort_unless($this->db->can($table, 'update'), 404);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('บันทึกแถว #:id เรียบร้อยแล้ว', ['id' => $id])]);

        return to_route('admin.database.table', $table);
    }

    public function destroy(Request $request, string $table, int $id): RedirectResponse
    {
        abort_unless($request->user()->isAdmin() || $this->db->can($table, 'delete'), 403);
        abort_unless($this->db->can($table, 'delete'), 404);
        $request->validate(
            ['confirm_id' => ['required', 'in:'.$id]],
            ['confirm_id.required' => __('กรุณากรอก id ของแถวเพื่อยืนยัน'), 'confirm_id.in' => __('id ที่กรอกไม่ตรงกับแถวที่จะลบ')],
        );
        $this->db->delete($table, $id);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('ลบแถว #:id เรียบร้อยแล้ว', ['id' => $id])]);

        return back();
    }

    /**
     * CSV of the filtered rows, 1000 at a time; hidden columns are never exported.
     */
    public function export(Request $request, string $table): StreamedResponse
    {
        abort_unless($request->user()->isAdmin() || $this->db->can($table, 'read'), 403);
        abort_unless($this->db->can($table, 'read'), 404);
        $filters = $this->filters($request);
        $columns = collect($this->db->columns($table))->pluck('name')->all();
        ActivityLogger::log('db.exported', null, "ส่งออกตาราง {$table} เป็น CSV", new: ['table' => $table, 'filters' => array_filter($filters)]);

        return response()->streamDownload(function () use ($table, $filters, $columns) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, $columns);
            $this->db->query($table, $filters)->chunk(1000, function ($rows) use ($out) {
                foreach ($rows as $row) {
                    fputcsv($out, array_values((array) $row));
                }
            });
            fclose($out);
        }, "{$table}_".now()->format('Ymd_His').'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * ZIP with one CSV per whitelisted table (except `count` tables) + manifest.json. No mysqldump on Plesk.
     */
    public function backup(): BinaryFileResponse
    {
        abort_unless($request->user()->isAdmin(), 403);
        $path = storage_path('app/backup-'.Str::random(12).'.zip');
        $zip = new ZipArchive;
        $zip->open($path, ZipArchive::CREATE | ZipArchive::OVERWRITE);
        $manifest = ['created_at' => now()->toIso8601String(), 'app' => config('app.name'), 'commit' => self::commit(), 'tables' => []];

        foreach (DatabaseBrowser::tables() as $table => $cfg) {
            if ($cfg['mode'] === 'count' || ! Schema::hasTable($table)) {
                continue;
            }

            $columns = collect($this->db->columns($table))->pluck('name')->all();
            $csv = fopen('php://temp', 'w+');
            fwrite($csv, "\xEF\xBB\xBF");
            fputcsv($csv, $columns);
            $count = 0;
            DB::table($table)->select($columns)->orderBy('id')->chunk(1000, function ($rows) use ($csv, &$count) {
                foreach ($rows as $row) {
                    fputcsv($csv, array_values((array) $row));
                    $count++;
                }
            });
            rewind($csv);
            $zip->addFromString("{$table}.csv", (string) stream_get_contents($csv));
            fclose($csv);
            $manifest['tables'][$table] = $count;
        }

        $zip->addFromString('manifest.json', (string) json_encode($manifest, JSON_PRETTY_PRINT | JSON_UNESCAPED_UNICODE));
        $zip->close();
        ActivityLogger::log('db.backup', null, 'ดาวน์โหลดสำรองข้อมูล (CSV ทุกตาราง)', new: ['tables' => count($manifest['tables'])]);

        return response()->download($path, 'awes-backup-'.now()->format('Ymd_His').'.zip')->deleteFileAfterSend();
    }

    public static function commit(): ?string
    {
        $head = base_path('.git/HEAD');

        if (! is_readable($head)) {
            return null;
        }

        $ref = trim((string) file_get_contents($head));

        if (str_starts_with($ref, 'ref: ')) {
            $file = base_path('.git/'.substr($ref, 5));

            return is_readable($file) ? substr(trim((string) file_get_contents($file)), 0, 12) : null;
        }

        return substr($ref, 0, 12);
    }

    /**
     * @param  array<string, mixed>|null  $row
     */
    private function form(string $table, ?array $row): Response
    {
        return Inertia::render('admin/database/row-form', [
            'table' => $this->meta($table),
            'columns' => $this->db->columns($table),
            'row' => $row,
            'foreignOptions' => $this->db->foreignOptions($table),
        ]);
    }

    /**
     * @return array<string, mixed>
     */
    private function meta(string $table): array
    {
        $cfg = $this->db->config($table);

        return [
            'name' => $table,
            'label' => $cfg['label'] ?? $table,
            'mode' => $cfg['mode'],
            'warn' => (bool) ($cfg['warn'] ?? false),
            'screen' => isset($cfg['screen']) && Route::has($cfg['screen']) ? route($cfg['screen']) : null,
            'canCreate' => $this->db->can($table, 'create'),
            'canUpdate' => $this->db->can($table, 'update'),
            'canDelete' => $this->db->can($table, 'delete'),
        ];
    }

    /**
     * @return array{search: ?string, column: ?string, op: ?string, value: ?string, sort: ?string, direction: ?string}
     */
    private function filters(Request $request): array
    {
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'column' => ['nullable', 'string', 'max:64'],
            'op' => ['nullable', 'in:eq,contains,null,not_null'],
            'value' => ['nullable', 'string', 'max:255'],
            'sort' => ['nullable', 'string', 'max:64'],
            'direction' => ['nullable', 'in:asc,desc'],
        ]);

        return [
            'search' => $data['search'] ?? null,
            'column' => $data['column'] ?? null,
            'op' => $data['op'] ?? null,
            'value' => $data['value'] ?? null,
            'sort' => $data['sort'] ?? null,
            'direction' => $data['direction'] ?? null,
        ];
    }
}
