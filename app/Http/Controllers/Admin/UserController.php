<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Http\Requests\Admin\SaveUserRequest;
use App\Models\ActivityLog;
use App\Models\Role;
use App\Models\TeacherEvaluation;
use App\Models\User;
use App\Models\WorkCategory;
use App\Services\Admin\UserManager;
use App\Support\ActivityLogger;
use Illuminate\Database\Eloquent\Builder;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\Storage;
use Illuminate\Validation\Rule;
use Illuminate\Validation\ValidationException;
use Inertia\Inertia;
use Inertia\Response;
use Symfony\Component\HttpFoundation\StreamedResponse;

/**
 * จัดการผู้ใช้ — docs/admin.md §5.
 */
class UserController extends Controller
{
    private const SORTS = ['name', 'username', 'email', 'created_at'];

    public function __construct(private UserManager $users) {}

    public function index(Request $request): Response
    {
        $filters = $this->filters($request);
        $users = $this->query($filters)
            ->with(['role', 'teacher.workGroup'])
            ->paginate(25)
            ->withQueryString();

        return Inertia::render('admin/users/index', [
            'users' => $users->through(fn (User $user) => $this->row($user)),
            'filters' => $filters,
            'options' => $this->options(),
            'counts' => [
                'total' => User::count(),
                'inactive' => User::where('is_active', false)->count(),
                'mustChange' => User::where('must_change_password', true)->count(),
            ],
        ]);
    }

    public function create(): Response
    {
        return Inertia::render('admin/users/form', [
            'user' => null,
            'options' => $this->options(),
        ]);
    }

    public function store(SaveUserRequest $request): RedirectResponse
    {
        $user = $this->users->save(null, $request->validated(), $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('สร้างบัญชี :name เรียบร้อยแล้ว (ใช้รหัสผ่านเริ่มต้น)', ['name' => $user->name])]);

        return to_route('admin.users.show', $user);
    }

    public function show(User $user): Response
    {
        $user->load(['role', 'teacher.workGroup', 'teacher.dutyAssignments.workCategory', 'teacher.dutyAssignments.subTask']);

        return Inertia::render('admin/users/show', [
            'user' => [
                ...$this->row($user),
                'hasSignature' => $user->signature_path !== null,
                'isLocked' => $this->users->isLocked($user),
                'isSelf' => $user->is(request()->user()),
                'createdAt' => $user->created_at?->toIso8601String(),
            ],
            'duties' => $user->teacher?->dutyAssignments
                ->sortBy([['academic_year', 'desc'], ['sort_order', 'asc']])
                ->map(fn ($duty) => [
                    'id' => $duty->id,
                    'academicYear' => $duty->academic_year,
                    'group' => $duty->workCategory?->category_name,
                    'section' => $duty->subTask ? trim("{$duty->subTask->code}. {$duty->subTask->sub_task_name}") : null,
                    'roleTitle' => $duty->role_title,
                ])->values()->all() ?? [],
            'evaluations' => $user->teacher
                ? TeacherEvaluation::with(['period.academicYear', 'result'])
                    ->where('teacher_id', $user->teacher->id)
                    ->latest()
                    ->get()
                    ->map(fn (TeacherEvaluation $e) => [
                        'id' => $e->id,
                        'period' => "{$e->period->period_name} · {$e->period->academicYear->year_name}/{$e->period->academicYear->semester}",
                        'status' => $e->status->value,
                        'totalSupervisor' => $e->result?->total_supervisor_score,
                        'resultLevel' => $e->result?->result_level,
                        'url' => route('supervisor.evaluations.show', $e),
                    ])->all()
                : [],
            'logs' => ActivityLog::query()
                ->where(fn ($q) => $q->where('user_id', $user->id)
                    ->orWhere(fn ($q) => $q->where('subject_type', $user->getMorphClass())->where('subject_id', $user->id)))
                ->with('user:id,name')
                ->latest('id')
                ->limit(20)
                ->get()
                ->map(fn (ActivityLog $log) => [
                    'id' => $log->id,
                    'action' => $log->action,
                    'description' => $log->description,
                    'by' => $log->user?->name,
                    'ip' => $log->ip,
                    'at' => $log->created_at?->toIso8601String(),
                ])->all(),
        ]);
    }

    public function edit(User $user): Response
    {
        $user->load(['role', 'teacher']);

        return Inertia::render('admin/users/form', [
            'user' => [
                ...$this->row($user),
                'teacher' => $user->teacher?->only([
                    'prefix', 'first_name', 'last_name', 'position', 'academic_rank', 'academic_standing',
                    'administrative_title', 'department', 'is_department_head', 'work_category_id', 'phone_number',
                ]),
                'hasSignature' => $user->signature_path !== null,
                'isSelf' => $user->is(request()->user()),
            ],
            'options' => $this->options(),
        ]);
    }

    public function update(SaveUserRequest $request, User $user): RedirectResponse
    {
        $this->users->save($user, $request->validated(), $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('บันทึกข้อมูลผู้ใช้เรียบร้อยแล้ว')]);

        return to_route('admin.users.show', $user);
    }

    public function destroy(Request $request, User $user): RedirectResponse
    {
        $this->users->delete($user, $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('ลบผู้ใช้เรียบร้อยแล้ว')]);

        return to_route('admin.users.index');
    }

    public function toggleActive(Request $request, User $user): RedirectResponse
    {
        $this->users->setActive($user, ! $user->is_active, $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => $user->is_active ? __('เปิดใช้งานบัญชีเรียบร้อยแล้ว') : __('ปิดใช้งานบัญชีเรียบร้อยแล้ว')]);

        return back();
    }

    public function resetPassword(Request $request, User $user): RedirectResponse
    {
        $this->users->resetPassword($user, $request->user());

        Inertia::flash('toast', ['type' => 'success', 'message' => __('รีเซ็ตเป็นรหัสผ่านเริ่มต้นเรียบร้อยแล้ว — ผู้ใช้ต้องเปลี่ยนรหัสผ่านเมื่อเข้าสู่ระบบ')]);

        return back();
    }

    public function unlock(User $user): RedirectResponse
    {
        $this->users->unlock($user);

        Inertia::flash('toast', ['type' => 'success', 'message' => __('ล้างการล็อกการเข้าสู่ระบบเรียบร้อยแล้ว')]);

        return back();
    }

    /**
     * Signature image of an executive, shown only in the admin area (private disk).
     */
    public function signature(User $user): \Symfony\Component\HttpFoundation\Response
    {
        abort_unless($user->signature_path && Storage::disk('local')->exists($user->signature_path), 404);

        return Storage::disk('local')->response($user->signature_path, null, ['Cache-Control' => 'private, no-store']);
    }

    /**
     * Activate / deactivate / reset the password of the ticked users. Rows that are protected (yourself, the
     * last admin) are skipped and counted.
     */
    public function bulk(Request $request): RedirectResponse
    {
        $data = $request->validate([
            'action' => ['required', Rule::in(['activate', 'deactivate', 'reset-password'])],
            'ids' => ['required', 'array', 'min:1', 'max:200'],
            'ids.*' => ['integer', 'exists:users,id'],
        ], ['ids.required' => __('กรุณาเลือกผู้ใช้อย่างน้อย 1 คน')]);

        $done = 0;
        $skipped = 0;

        foreach (User::whereIn('id', $data['ids'])->get() as $user) {
            try {
                match ($data['action']) {
                    'activate' => $this->users->setActive($user, true, $request->user()),
                    'deactivate' => $this->users->setActive($user, false, $request->user()),
                    'reset-password' => $this->users->resetPassword($user, $request->user()),
                };
                $done++;
            } catch (ValidationException) {
                $skipped++;
            }
        }

        Inertia::flash('toast', [
            'type' => $skipped > 0 ? 'warning' : 'success',
            'message' => $skipped > 0
                ? __('ดำเนินการเรียบร้อยแล้ว :done บัญชี · ข้าม :skipped บัญชี (บัญชีของตนเองหรือผู้ดูแลระบบคนสุดท้าย)', ['done' => $done, 'skipped' => $skipped])
                : __('ดำเนินการเรียบร้อยแล้ว :done บัญชี', ['done' => $done]),
        ]);

        return back();
    }

    /**
     * CSV of the filtered list (no passwords), UTF-8 with BOM so Excel reads Thai.
     */
    public function export(Request $request): StreamedResponse
    {
        $filters = $this->filters($request);
        ActivityLogger::log('user.exported', null, 'ส่งออกรายชื่อผู้ใช้เป็น CSV', new: ['filters' => array_filter($filters)]);

        return response()->streamDownload(function () use ($filters) {
            $out = fopen('php://output', 'w');
            fwrite($out, "\xEF\xBB\xBF");
            fputcsv($out, ['username', 'email', 'role', 'prefix', 'first_name', 'last_name', 'position', 'academic_rank', 'academic_standing', 'department', 'work_group', 'is_department_head', 'is_active', 'must_change_password']);

            $this->query($filters)->with(['role', 'teacher.workGroup'])->chunk(500, function ($users) use ($out) {
                foreach ($users as $user) {
                    $t = $user->teacher;
                    fputcsv($out, [
                        $user->username, $user->email, $user->role?->role_name,
                        $t?->prefix, $t?->first_name ?? $user->name, $t?->last_name, $t?->position,
                        $t?->academic_rank, $t?->academic_standing, $t?->department, $t?->workGroup?->category_name,
                        $t?->is_department_head ? 1 : 0, $user->is_active ? 1 : 0, $user->must_change_password ? 1 : 0,
                    ]);
                }
            });

            fclose($out);
        }, 'users_'.now()->format('Ymd_His').'.csv', ['Content-Type' => 'text/csv; charset=UTF-8']);
    }

    /**
     * @return array{search: ?string, role: ?string, department: ?string, workGroup: ?int, status: ?string, sort: string, direction: string}
     */
    private function filters(Request $request): array
    {
        $data = $request->validate([
            'search' => ['nullable', 'string', 'max:100'],
            'role' => ['nullable', Rule::in(['admin', 'supervisor', 'teacher'])],
            'department' => ['nullable', 'string', 'max:100'],
            'workGroup' => ['nullable', 'integer'],
            'status' => ['nullable', Rule::in(['active', 'inactive', 'must_change'])],
            'sort' => ['nullable', Rule::in(self::SORTS)],
            'direction' => ['nullable', Rule::in(['asc', 'desc'])],
        ]);

        return [
            'search' => $data['search'] ?? null,
            'role' => $data['role'] ?? null,
            'department' => $data['department'] ?? null,
            'workGroup' => isset($data['workGroup']) ? (int) $data['workGroup'] : null,
            'status' => $data['status'] ?? null,
            'sort' => $data['sort'] ?? 'name',
            'direction' => $data['direction'] ?? 'asc',
        ];
    }

    /**
     * @param  array<string, mixed>  $filters
     * @return Builder<User>
     */
    private function query(array $filters): Builder
    {
        return User::query()
            ->when($filters['search'], function (Builder $q, string $search) {
                $like = '%'.addcslashes($search, '%_\\').'%';
                $q->where(fn (Builder $q) => $q->where('name', 'like', $like)
                    ->orWhere('username', 'like', $like)
                    ->orWhere('email', 'like', $like)
                    ->orWhereHas('teacher', fn (Builder $t) => $t->where('first_name', 'like', $like)->orWhere('last_name', 'like', $like)));
            })
            ->when($filters['role'], fn (Builder $q, string $role) => $q->whereRelation('role', 'role_name', $role))
            ->when($filters['department'], fn (Builder $q, string $d) => $q->whereRelation('teacher', 'department', $d))
            ->when($filters['workGroup'], fn (Builder $q, int $id) => $q->whereRelation('teacher', 'work_category_id', $id))
            ->when($filters['status'], fn (Builder $q, string $status) => match ($status) {
                'active' => $q->where('is_active', true),
                'inactive' => $q->where('is_active', false),
                'must_change' => $q->where('must_change_password', true),
            })
            ->orderBy($filters['sort'], $filters['direction'])
            ->orderBy('id');
    }

    /**
     * @return array<string, mixed>
     */
    private function row(User $user): array
    {
        $teacher = $user->teacher;

        return [
            'id' => $user->id,
            'name' => $user->name,
            'username' => $user->username,
            'email' => $user->email,
            'role' => $user->role?->role_name,
            'roleId' => $user->role_id,
            'isActive' => $user->is_active,
            'mustChangePassword' => $user->must_change_password,
            'avatarUrl' => $teacher?->avatar_src,
            'position' => $teacher?->position,
            'academicStanding' => $teacher?->academic_standing,
            'department' => $teacher?->department,
            'isDepartmentHead' => (bool) $teacher?->is_department_head,
            'workGroup' => $teacher?->workGroup?->category_name,
            'hasTeacher' => $teacher !== null,
        ];
    }

    /**
     * @return array<string, mixed>
     */
    private function options(): array
    {
        return [
            'roles' => Role::orderBy('id')->get(['id', 'role_name'])->map(fn (Role $r) => [
                'id' => $r->id,
                'name' => $r->role_name,
                'label' => ['admin' => __('ผู้ดูแลระบบ'), 'supervisor' => __('ผู้บริหาร'), 'teacher' => __('ครู')][$r->role_name] ?? $r->role_name,
            ])->all(),
            'departments' => [...array_values(config('awes.departments')), config('awes.executive_department')],
            'workGroups' => WorkCategory::orderBy('sort_order')->get(['id', 'category_name'])->map(fn ($w) => ['id' => $w->id, 'name' => $w->category_name])->all(),
            'prefixes' => config('awes.prefixes'),
            'positions' => config('awes.positions'),
            'academicRanks' => config('awes.academic_ranks'),
            'academicStandings' => config('awes.academic_standings'),
            'emailDomain' => config('awes.email_domain'),
        ];
    }
}
