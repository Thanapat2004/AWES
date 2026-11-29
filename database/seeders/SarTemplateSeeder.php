<?php

namespace Database\Seeders;

use App\Models\AcademicYear;
use App\Models\SarForm;
use Illuminate\Database\Seeder;

class SarTemplateSeeder extends Seeder
{
    public function run(): void
    {
        $year = AcademicYear::where('is_current', true)->first()
            ?? AcademicYear::orderByDesc('id')->first()
            ?? AcademicYear::create([
                'year_name' => '2569',
                'semester' => 2,
                'is_current' => true,
                'achievement_target_percent' => 68.00,
            ]);

        $templates = [
            [
                'form_title' => 'เทมเพลตมาตรฐานโรงเรียน (ม่วง-ส้ม Infographic)',
                'description' => 'รูปแบบ Infographic 2 หน้าตามตัวอย่างต้นแบบของโรงเรียน พิมพ์สีสดใส ครบทั้ง 6 ตอน พร้อมกราฟโดนัทและตารางผลสัมฤทธิ์',
                'layout_key' => 'infographic-classic',
                'is_active' => true,
                'is_default' => true,
                'theme_config' => [
                    'primary' => '#5b21b6',
                    'pill' => '#f97316',
                    'pill_text' => '#ffffff',
                    'sec1_bg' => '#fce7d2',
                    'sec2_bg' => '#d8c2e8',
                    'sec3_bg' => '#fde68a',
                    'sec4_bg' => '#d8c2e8',
                    'sec5_bg' => '#e5e7eb',
                    'sec6_bg' => '#fde68a',
                    'footer_credit' => 'จัดทำโดย งานประกันคุณภาพการศึกษา',
                ],
            ],
            [
                'form_title' => 'เทมเพลตโมเดิร์น (ม่วง-พาสเทล)',
                'description' => 'โทนสีม่วงประจำโรงเรียนพานพิทยาคม สะอาดตา เหมาะสำหรับงานนำเสนอและรายงานผลงานทางวิชาการ',
                'layout_key' => 'infographic-modern',
                'is_active' => true,
                'is_default' => false,
                'theme_config' => [
                    'primary' => '#4c1d95',
                    'pill' => '#5b21b6',
                    'pill_text' => '#ffffff',
                    'sec1_bg' => '#f3e8ff',
                    'sec2_bg' => '#ede9fe',
                    'sec3_bg' => '#fef3c7',
                    'sec4_bg' => '#ede9fe',
                    'sec5_bg' => '#f1f5f9',
                    'sec6_bg' => '#fef3c7',
                    'footer_credit' => 'จัดทำโดย งานประกันคุณภาพการศึกษา',
                ],
            ],
            [
                'form_title' => 'เทมเพลตทางการ (ขาว-ม่วง มินิมอล)',
                'description' => 'เน้นพื้นหลังสีขาวขอบเส้นชัดเจน ประหยัดหมึกพิมพ์ อ่านง่ายทั้งแบบสีและขาวดำ',
                'layout_key' => 'infographic-minimal',
                'is_active' => true,
                'is_default' => false,
                'theme_config' => [
                    'primary' => '#1e1b4b',
                    'pill' => '#312e81',
                    'pill_text' => '#ffffff',
                    'sec1_bg' => '#ffffff',
                    'sec2_bg' => '#f8fafc',
                    'sec3_bg' => '#ffffff',
                    'sec4_bg' => '#f8fafc',
                    'sec5_bg' => '#ffffff',
                    'sec6_bg' => '#f8fafc',
                    'footer_credit' => 'จัดทำโดย งานประกันคุณภาพการศึกษา',
                ],
            ],
        ];

        foreach ($templates as $tpl) {
            SarForm::updateOrCreate(
                ['form_title' => $tpl['form_title']],
                [
                    'academic_year_id' => $year->id,
                    'description' => $tpl['description'],
                    'layout_key' => $tpl['layout_key'],
                    'theme_config' => $tpl['theme_config'],
                    'is_active' => $tpl['is_active'],
                    'is_default' => $tpl['is_default'],
                ]
            );
        }
    }
}
