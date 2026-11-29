<?php

namespace App\Http\Controllers\Admin;

use App\Http\Controllers\Controller;
use App\Models\AcademicYear;
use App\Models\SarForm;
use App\Support\ActivityLogger;
use Illuminate\Http\RedirectResponse;
use Illuminate\Http\Request;
use Illuminate\Validation\Rule;
use Inertia\Inertia;
use Inertia\Response;

/**
 * จัดการเทมเพลตรายงาน SAR Infographic (admin เพิ่ม/แก้ไข/เปิด-ปิด/ตั้งค่าเริ่มต้น)
 */
class SarTemplateController extends Controller
{
    public const LAYOUTS = [
        'infographic-classic' => 'มาตรฐานโรงเรียน (2 หน้า ม่วง-ส้ม)',
        'infographic-modern' => 'โมเดิร์น (โทนม่วงพาสเทล)',
        'infographic-minimal' => 'ทางการมินิมอล (ขาว-ม่วง ประหยัดหมึก)',
    ];

    public function index(): Response
    {
        $templates = SarForm::with('academicYear')
            ->withCount('submissions')
            ->orderByDesc('is_default')
            ->orderByDesc('is_active')
            ->orderBy('id')
            ->get()
            ->map(fn (SarForm $form) => [
                'id' => $form->id,
                'academicYearId' => $form->academic_year_id,
                'academicYearLabel' => $form->academicYear
                    ? "{$form->academicYear->year_name}/{$form->academicYear->semester}"
                    : '-',
                'formTitle' => $form->form_title,
                'description' => $form->description,
                'layoutKey' => $form->layout_key ?: 'infographic-classic',
                'themeConfig' => array_merge(SarForm::defaultTheme(), $form->theme_config ?? []),
                'isActive' => (bool) $form->is_active,
                'isDefault' => (bool) $form->is_default,
                'submissionsCount' => $form->submissions_count,
                'updatedAt' => $form->updated_at?->toIso8601String(),
            ]);

        $academicYears = AcademicYear::orderByDesc('year_name')
            ->orderByDesc('semester')
            ->get()
            ->map(fn (AcademicYear $y) => [
                'id' => $y->id,
                'label' => "{$y->year_name}/{$y->semester}".($y->is_current ? ' (ปัจจุบัน)' : ''),
                'isCurrent' => (bool) $y->is_current,
            ]);

        return Inertia::render('admin/sar-templates/index', [
            'templates' => $templates,
            'academicYears' => $academicYears,
            'layouts' => collect(self::LAYOUTS)->map(fn ($label, $key) => [
                'key' => $key,
                'label' => $label,
            ])->values()->all(),
            'defaultTheme' => SarForm::defaultTheme(),
        ]);
    }

    public function store(Request $request): RedirectResponse
    {
        $data = $this->validated($request);

        if ($data['is_default']) {
            SarForm::query()->update(['is_default' => false]);
        }

        $form = SarForm::create($data);

        ActivityLogger::log('sar_template.created', $form, "สร้างเทมเพลต SAR: {$form->form_title}");
        Inertia::flash('toast', ['type' => 'success', 'message' => __('เพิ่มเทมเพลต SAR เรียบร้อยแล้ว')]);

        return back();
    }

    public function update(Request $request, SarForm $sarForm): RedirectResponse
    {
        $data = $this->validated($request);

        if ($data['is_default']) {
            SarForm::where('id', '!=', $sarForm->id)->update(['is_default' => false]);
            $data['is_active'] = true;
        }

        $sarForm->update($data);

        ActivityLogger::log('sar_template.updated', $sarForm, "แก้ไขเทมเพลต SAR: {$sarForm->form_title}");
        Inertia::flash('toast', ['type' => 'success', 'message' => __('บันทึกการแก้ไขเทมเพลต SAR แล้ว')]);

        return back();
    }

    public function toggle(SarForm $sarForm): RedirectResponse
    {
        if ($sarForm->is_default && $sarForm->is_active) {
            return back()->withErrors(['template' => __('ไม่สามารถปิดใช้งานเทมเพลตหลักได้ กรุณาตั้งเทมเพลตอื่นเป็นค่าเริ่มต้นก่อน')]);
        }

        $sarForm->update(['is_active' => ! $sarForm->is_active]);

        ActivityLogger::log('sar_template.toggled', $sarForm, ($sarForm->is_active ? 'เปิดใช้งาน' : 'ปิดใช้งาน')."เทมเพลต SAR: {$sarForm->form_title}");
        Inertia::flash('toast', ['type' => 'success', 'message' => $sarForm->is_active ? __('เปิดใช้งานเทมเพลตแล้ว') : __('ปิดใช้งานเทมเพลตแล้ว')]);

        return back();
    }

    public function setDefault(SarForm $sarForm): RedirectResponse
    {
        SarForm::query()->update(['is_default' => false]);
        $sarForm->update(['is_default' => true, 'is_active' => true]);

        ActivityLogger::log('sar_template.default', $sarForm, "ตั้งเป็นเทมเพลต SAR หลัก: {$sarForm->form_title}");
        Inertia::flash('toast', ['type' => 'success', 'message' => __('ตั้งเป็นเทมเพลตเริ่มต้นเรียบร้อยแล้ว')]);

        return back();
    }

    public function destroy(SarForm $sarForm): RedirectResponse
    {
        if ($sarForm->is_default) {
            return back()->withErrors(['template' => __('ไม่สามารถลบเทมเพลตเริ่มต้นได้')]);
        }

        if ($sarForm->submissions()->exists()) {
            return back()->withErrors(['template' => __('มีครูเลือกใช้เทมเพลตนี้อยู่ในระบบ กรุณาปิดใช้งานแทนการลบ')]);
        }

        $title = $sarForm->form_title;
        $sarForm->delete();

        ActivityLogger::log('sar_template.deleted', null, "ลบเทมเพลต SAR: {$title}");
        Inertia::flash('toast', ['type' => 'success', 'message' => __('ลบเทมเพลต SAR แล้ว')]);

        return back();
    }

    /**
     * @return array<string, mixed>
     */
    private function validated(Request $request): array
    {
        $v = $request->validate([
            'academic_year_id' => ['required', 'exists:academic_years,id'],
            'form_title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string', 'max:1000'],
            'layout_key' => ['required', Rule::in(array_keys(self::LAYOUTS))],
            'is_active' => ['boolean'],
            'is_default' => ['boolean'],
            'theme_config' => ['required', 'array'],
            'theme_config.primary' => ['required', 'string', 'max:20'],
            'theme_config.pill' => ['required', 'string', 'max:20'],
            'theme_config.pill_text' => ['required', 'string', 'max:20'],
            'theme_config.sec1_bg' => ['required', 'string', 'max:20'],
            'theme_config.sec2_bg' => ['required', 'string', 'max:20'],
            'theme_config.sec3_bg' => ['required', 'string', 'max:20'],
            'theme_config.sec4_bg' => ['required', 'string', 'max:20'],
            'theme_config.sec5_bg' => ['required', 'string', 'max:20'],
            'theme_config.sec6_bg' => ['required', 'string', 'max:20'],
            'theme_config.footer_credit' => ['nullable', 'string', 'max:255'],
        ]);

        $v['is_active'] = (bool) ($v['is_active'] ?? true);
        $v['is_default'] = (bool) ($v['is_default'] ?? false);

        return $v;
    }
}
