<?php

namespace App\Services\Admin;

use App\Support\ActivityLogger;
use Illuminate\Database\Query\Builder;
use Illuminate\Database\QueryException;
use Illuminate\Support\Carbon;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Route;
use Illuminate\Support\Facades\Schema;
use Illuminate\Support\Facades\Validator;
use Illuminate\Support\Str;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;

/**
 * DB browser (docs/admin.md §8). Table names come only from config('admin.database.tables') and column
 * names only from the live schema — nothing typed by the user is put into SQL except as bound values.
 * There is no free SQL.
 */
class DatabaseBrowser
{
    /** never editable, whatever the table */
    private const READONLY_COLUMNS = ['id', 'created_at', 'updated_at'];

    /** columns hidden everywhere even if a table forgets to list them */
    private const ALWAYS_HIDDEN = ['password', 'remember_token', 'two_factor_secret', 'two_factor_recovery_codes'];

    /** column used as the human label of a row (FK choices, links) */
    private const LABEL_COLUMNS = ['name', 'role_name', 'title', 'period_name', 'year_name', 'category_name', 'sub_task_name', 'form_title', 'first_name', 'code', 'action'];

    /**
     * @return array<string, array<string, mixed>>
     */
    public static function tables(): array
    {
        return config('admin.database.tables');
    }

    /**
     * @return array<string, mixed>
     */
    public function config(string $table): array
    {
        return self::tables()[$table] ?? abort(404);
    }

    public function can(string $table, string $action): bool
    {
        $mode = $this->config($table)['mode'];

        return match ($action) {
            'read' => $mode !== 'count',
            'create', 'update' => $mode === 'crud',
            'delete' => in_array($mode, ['crud', 'read_delete'], true),
            default => false,
        };
    }

    /**
     * @return list<array<string, mixed>>
     */
    public function summary(): array
    {
        $sizes = $this->sizes();

        return collect(self::tables())
            ->filter(fn ($cfg, $table) => Schema::hasTable($table))
            ->map(fn (array $cfg, string $table) => [
                'name' => $table,
                'label' => $cfg['label'] ?? $table,
                'mode' => $cfg['mode'],
                'warn' => (bool) ($cfg['warn'] ?? false),
                'rows' => DB::table($table)->count(),
                'bytes' => $sizes[$table] ?? null,
                'screen' => isset($cfg['screen']) && Route::has($cfg['screen']) ? route($cfg['screen']) : null,
            ])
            ->values()
            ->all();
    }

    /**
     * Columns in their real order, secrets removed, with the input kind and the FK target.
     *
     * @return list<array<string, mixed>>
     */
    public function columns(string $table): array
    {
        $hidden = [...self::ALWAYS_HIDDEN, ...($this->config($table)['hidden'] ?? [])];
        $json = $this->config($table)['json'] ?? [];
        $foreign = collect(Schema::getForeignKeys($table))
            ->filter(fn ($fk) => count($fk['columns']) === 1)
            ->mapWithKeys(fn ($fk) => [$fk['columns'][0] => $fk['foreign_table']]);
        $unique = collect(Schema::getIndexes($table))
            ->filter(fn ($i) => $i['unique'] && ! $i['primary'] && count($i['columns']) === 1)
            ->map(fn ($i) => $i['columns'][0])
            ->all();

        return collect(Schema::getColumns($table))
            ->reject(fn ($c) => in_array($c['name'], $hidden, true))
            ->map(fn (array $c) => [
                'name' => $c['name'],
                'type' => $c['type'],
                'kind' => $this->kind($c, in_array($c['name'], $json, true)),
                'nullable' => (bool) $c['nullable'],
                'default' => $c['default'],
                'length' => preg_match('/^(?:var)?char\((\d+)\)/', (string) $c['type'], $m) ? (int) $m[1] : null,
                'readonly' => in_array($c['name'], self::READONLY_COLUMNS, true) || $c['auto_increment'] || $c['generation'] !== null,
                'required' => ! $c['nullable'] && $c['default'] === null && ! $c['auto_increment'] && ! in_array($c['name'], self::READONLY_COLUMNS, true),
                'unique' => in_array($c['name'], $unique, true),
                'foreign' => $foreign[$c['name']] ?? null,
                'foreignBrowsable' => isset($foreign[$c['name']], self::tables()[$foreign[$c['name']]]) && $this->can($foreign[$c['name']], 'read'),
            ])
            ->values()
            ->all();
    }

    /**
     * @param  array{search?: ?string, column?: ?string, op?: ?string, value?: ?string, sort?: ?string, direction?: ?string}  $filters
     */
    public function query(string $table, array $filters): Builder
    {
        $columns = collect($this->columns($table));
        $names = $columns->pluck('name')->all();
        $query = DB::table($table)->select($names);

        if (($search = trim((string) ($filters['search'] ?? ''))) !== '') {
            $like = '%'.addcslashes($search, '%_\\').'%';
            $textColumns = $columns->whereIn('kind', ['string', 'text', 'json'])->pluck('name');
            $query->where(function (Builder $q) use ($textColumns, $like, $search) {
                foreach ($textColumns as $column) {
                    $q->orWhere($column, 'like', $like);
                }

                if (ctype_digit($search)) {
                    $q->orWhere('id', (int) $search);
                }
            });
        }

        $column = $filters['column'] ?? null;

        if ($column !== null && in_array($column, $names, true)) {
            match ($filters['op'] ?? 'eq') {
                'eq' => $query->where($column, (string) ($filters['value'] ?? '')),
                'contains' => $query->where($column, 'like', '%'.addcslashes((string) ($filters['value'] ?? ''), '%_\\').'%'),
                'null' => $query->whereNull($column),
                'not_null' => $query->whereNotNull($column),
                default => null,
            };
        }

        $sort = in_array($filters['sort'] ?? null, $names, true) ? $filters['sort'] : (in_array('id', $names, true) ? 'id' : $names[0]);

        return $query->orderBy($sort, ($filters['direction'] ?? 'desc') === 'asc' ? 'asc' : 'desc');
    }

    /**
     * @return array<string, mixed>|null
     */
    public function find(string $table, int $id): ?array
    {
        $row = DB::table($table)->select(collect($this->columns($table))->pluck('name')->all())->where('id', $id)->first();

        return $row ? (array) $row : null;
    }

    /**
     * Choices for FK columns whose target table is small enough (≤ 500 rows): id → label.
     *
     * @return array<string, list<array{id: int, label: string}>>
     */
    public function foreignOptions(string $table): array
    {
        $options = [];

        foreach ($this->columns($table) as $column) {
            $target = $column['foreign'];

            if ($target === null || ! Schema::hasTable($target) || DB::table($target)->count() > 500) {
                continue;
            }

            $label = collect(self::LABEL_COLUMNS)->first(fn ($c) => Schema::hasColumn($target, $c));
            $options[$column['name']] = DB::table($target)
                ->select(array_filter(['id', $label]))
                ->orderBy($label ?? 'id')
                ->get()
                ->map(fn ($r) => ['id' => (int) $r->id, 'label' => $label ? "#{$r->id} · {$r->{$label}}" : "#{$r->id}"])
                ->all();
        }

        return $options;
    }

    /**
     * @param  array<string, mixed>  $input  raw form values (column => value), `null` = NULL
     */
    public function create(string $table, array $input, bool $acknowledged): int
    {
        abort_unless($this->can($table, 'create'), 403);
        $this->guardWarning($table, $acknowledged);
        $values = $this->validated($table, $input, null);

        if (Schema::hasColumn($table, 'created_at')) {
            $values['created_at'] = now();
        }

        if (Schema::hasColumn($table, 'updated_at')) {
            $values['updated_at'] = now();
        }

        $id = DB::transaction(fn () => DB::table($table)->insertGetId($values));
        ActivityLogger::log('db.created', null, "เพิ่มแถว #{$id} ในตาราง {$table}", null, ['table' => $table, 'id' => $id, ...$values]);

        return (int) $id;
    }

    /**
     * @param  array<string, mixed>  $input
     */
    public function update(string $table, int $id, array $input, bool $acknowledged): void
    {
        abort_unless($this->can($table, 'update'), 403);
        $this->guardWarning($table, $acknowledged);
        $old = $this->find($table, $id) ?? abort(404);
        $this->guardProtectedRow($table, $old);
        $values = $this->validated($table, $input, $id);

        if (Schema::hasColumn($table, 'updated_at')) {
            $values['updated_at'] = now();
        }

        DB::transaction(fn () => DB::table($table)->where('id', $id)->update($values));

        $changed = collect($values)->except('updated_at')->filter(fn ($v, $k) => (string) ($old[$k] ?? '') !== (string) $v);
        ActivityLogger::log(
            'db.updated',
            null,
            "แก้ไขแถว #{$id} ในตาราง {$table}",
            ['table' => $table, 'id' => $id, ...collect($old)->only($changed->keys())->all()],
            ['table' => $table, 'id' => $id, ...$changed->all()],
        );
    }

    public function delete(string $table, int $id): void
    {
        abort_unless($this->can($table, 'delete'), 403);
        $old = $this->find($table, $id) ?? abort(404);
        $this->guardProtectedRow($table, $old);

        try {
            DB::transaction(fn () => DB::table($table)->where('id', $id)->delete());
        } catch (QueryException $e) {
            if (! $this->isForeignKeyViolation($e)) {
                throw $e;
            }

            throw ValidationException::withMessages(['row' => $this->referencedMessage($table, $id)]);
        }

        ActivityLogger::log('db.deleted', null, "ลบแถว #{$id} จากตาราง {$table}", ['table' => $table, ...$old]);
    }

    /**
     * Rules from the column types: length, nullable, numbers, dates, JSON, FK exists, single-column unique.
     *
     * @param  array<string, mixed>  $input
     * @return array<string, mixed>
     */
    private function validated(string $table, array $input, ?int $id): array
    {
        $columns = collect($this->columns($table))->reject(fn ($c) => $c['readonly']);
        $data = [];
        $rules = [];

        foreach ($columns as $c) {
            if (! array_key_exists($c['name'], $input)) {
                continue;
            }

            $value = $input[$c['name']];
            $data[$c['name']] = $value === '' && $c['nullable'] && $c['kind'] !== 'string' && $c['kind'] !== 'text' ? null : $value;
            $rule = [$c['nullable'] ? 'nullable' : 'required'];
            $rule[] = match ($c['kind']) {
                'boolean' => 'boolean',
                'integer' => 'integer',
                'number' => 'numeric',
                'date', 'datetime' => 'date',
                'time' => 'date_format:H:i,H:i:s',
                'json' => 'json',
                default => 'string',
            };

            if ($c['length']) {
                $rule[] = "max:{$c['length']}";
            }

            if ($c['foreign']) {
                $rule[] = Rule::exists($c['foreign'], 'id');
            }

            if ($c['unique']) {
                $rule[] = Rule::unique($table, $c['name'])->ignore($id);
            }

            $rules[$c['name']] = $rule;
        }

        if ($id === null) {
            foreach ($columns->where('required', true) as $c) {
                $rules[$c['name']] ??= ['required'];
            }
        }

        $validated = Validator::make($data, $rules, [], $columns->mapWithKeys(fn ($c) => [$c['name'] => $c['name']])->all())->validate();

        return collect($validated)->map(function ($value, $name) use ($columns) {
            $kind = $columns->firstWhere('name', $name)['kind'];

            return match (true) {
                $value === null => null,
                $kind === 'boolean' => filter_var($value, FILTER_VALIDATE_BOOL) ? 1 : 0,
                $kind === 'datetime' => Carbon::parse($value)->format('Y-m-d H:i:s'),
                $kind === 'date' => Carbon::parse($value)->format('Y-m-d'),
                $kind === 'json' => json_encode(json_decode((string) $value, true), JSON_UNESCAPED_UNICODE),
                default => $value,
            };
        })->all();
    }

    private function guardWarning(string $table, bool $acknowledged): void
    {
        if (($this->config($table)['warn'] ?? false) && ! $acknowledged) {
            throw ValidationException::withMessages(['acknowledge' => __('กรุณาทำเครื่องหมายยืนยันการรับทราบก่อนบันทึก')]);
        }
    }

    /**
     * @param  array<string, mixed>  $row
     */
    private function guardProtectedRow(string $table, array $row): void
    {
        foreach ($this->config($table)['protected_rows'] ?? [] as $column => $values) {
            if (in_array($row[$column] ?? null, $values, true)) {
                throw ValidationException::withMessages(['row' => __('แถวนี้เป็นข้อมูลหลักของระบบ (:column = :value) — ไม่สามารถแก้ไขหรือลบได้', ['column' => $column, 'value' => $row[$column]])]);
            }
        }
    }

    private function isForeignKeyViolation(QueryException $e): bool
    {
        return ($e->errorInfo[1] ?? null) === 1451 || str_contains($e->getMessage(), 'FOREIGN KEY constraint failed');
    }

    private function referencedMessage(string $table, int $id): string
    {
        $refs = [];

        foreach (array_keys(self::tables()) as $other) {
            if (! Schema::hasTable($other)) {
                continue;
            }

            foreach (Schema::getForeignKeys($other) as $fk) {
                if ($fk['foreign_table'] === $table && count($fk['columns']) === 1) {
                    $count = DB::table($other)->where($fk['columns'][0], $id)->count();

                    if ($count > 0) {
                        $refs[] = __(':table :n แถว', ['table' => $other, 'n' => $count]);
                    }
                }
            }
        }

        return __('ไม่สามารถลบได้ — มีข้อมูลในตาราง :tables อ้างอิงอยู่', ['tables' => $refs ? implode(', ', $refs) : __('อื่น')]);
    }

    /**
     * @param  array<string, mixed>  $c
     */
    private function kind(array $c, bool $json): string
    {
        $type = Str::lower((string) $c['type']);
        $name = Str::lower((string) $c['type_name']);

        return match (true) {
            $json || $name === 'json' => 'json',
            $name === 'boolean' || $name === 'bool' || str_starts_with($type, 'tinyint(1)') || ($name === 'tinyint' && str_starts_with((string) $c['name'], 'is_')) => 'boolean',
            in_array($name, ['int', 'integer', 'bigint', 'smallint', 'mediumint', 'tinyint'], true) => 'integer',
            in_array($name, ['decimal', 'float', 'double', 'numeric', 'real'], true) => 'number',
            $name === 'date' => 'date',
            in_array($name, ['datetime', 'timestamp'], true) => 'datetime',
            $name === 'time' => 'time',
            in_array($name, ['text', 'mediumtext', 'longtext', 'tinytext'], true) => 'text',
            default => 'string',
        };
    }

    /**
     * @return array<string, int>
     */
    private function sizes(): array
    {
        if (! in_array(DB::getDriverName(), ['mysql', 'mariadb'], true)) {
            return [];
        }

        return DB::table('information_schema.TABLES')
            ->where('TABLE_SCHEMA', DB::getDatabaseName())
            ->selectRaw('TABLE_NAME AS name, DATA_LENGTH + INDEX_LENGTH AS bytes')
            ->get()
            ->mapWithKeys(fn ($r) => [$r->name => (int) $r->bytes])
            ->all();
    }
}
