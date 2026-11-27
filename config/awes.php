<?php

return [

    /*
    |--------------------------------------------------------------------------
    | ชื่อระบบ (แสดงทุกหน้า — ดู docs/branding.md)
    |--------------------------------------------------------------------------
    |
    | full  = ชื่อเต็ม ใช้ใน <title>, หน้า login, อีเมล, เอกสารพิมพ์
    | line1 / line2 = ชื่อเต็มแบบแบ่ง 2 บรรทัด (sidebar / พื้นที่แคบ)
    |
    */

    // Academic year of the duty order shown on the org chart (null = the academic year marked current)
    'current_academic_year' => env('AWES_CURRENT_ACADEMIC_YEAR'),

    /*
    |--------------------------------------------------------------------------
    | แผนผังองค์กร (docs/org-chart.md)
    |--------------------------------------------------------------------------
    |
    | Bodies outside the line of command of the school — fixed text, no table. `board` sits above the director,
    | `associations` beside the director with dashed lines (advisory, not command).
    |
    */

    'org_chart' => [
        'external' => [
            'board' => 'คณะกรรมการสถานศึกษาขั้นพื้นฐาน',
            'associations' => ['ชมรม/สมาคมผู้ปกครองและครู', 'ชมรม/สมาคมศิษย์เก่า'],
        ],
    ],

    // สังกัด as printed on the official evaluation form (the screen uses evaluation_forms.affiliation)
    'affiliation' => 'สำนักงานเขตพื้นที่การศึกษามัธยมศึกษาเชียงราย',

    // School identity on the sign-in pages. The support contact can be overridden in .env.
    'school' => [
        'name' => 'โรงเรียนพานพิทยาคม',
        'name_en' => env('AWES_SCHOOL_NAME_EN', 'PHAN PITTAYAKOM SCHOOL'),
        'initials' => 'พ.พ.',
        'address' => 'ต.เมืองพาน อ.พาน จ.เชียงราย 57120',
        'email_domain' => 'phanphit.ac.th',
        'support_name' => env('AWES_SUPPORT_NAME', 'ศูนย์เทคโนโลยีเพื่อการศึกษา (ICT Center)'),
        'support_email' => env('AWES_SUPPORT_EMAIL', 'officer@phanphit.ac.th'),
    ],

    'brand' => [
        'full' => env('APP_NAME', 'ระบบประเมินภาระงานครูโรงเรียนพานพิทยาคม'),
        'line1' => 'ระบบประเมินภาระงานครู',
        'line2' => 'โรงเรียนพานพิทยาคม',
        // the official English name + acronym, shown on the sign-in page in every language
        'name_en' => 'Academic Workload Evaluation System',
        'acronym' => 'AWES',
    ],

    /*
    |--------------------------------------------------------------------------
    | ภาษาของหน้าจอ (docs/i18n.md)
    |--------------------------------------------------------------------------
    |
    | Thai is the default and the source text: every other language is a lookup keyed by the Thai string
    | (lang/{locale}.json for Laravel, resources/js/locales/{locale}.json for React). The choice is kept in
    | the `locale` cookie, so it also works on the sign-in page. Official content stays Thai: the evaluation
    | indicators (config/evaluation_forms.php), the exported Word/PDF forms, and data typed by users.
    |
    */

    'locales' => [
        'th' => 'ไทย',
        'en' => 'English',
        'zh' => '中文',
    ],

    'default_locale' => 'th',

    /*
    |--------------------------------------------------------------------------
    | กลุ่มสาระ (teachers.department)
    |--------------------------------------------------------------------------
    |
    | slug => name, in the order of docs/seed-teachers.md §5.1. URLs and filters
    | accept only these slugs, never free text.
    |
    */

    'departments' => [
        'thai' => 'ภาษาไทย',
        'math' => 'คณิตศาสตร์',
        'science' => 'วิทยาศาสตร์',
        'technology' => 'เทคโนโลยี',
        'social' => 'สังคมศึกษา ศาสนาและวัฒนธรรม',
        'health-pe' => 'สุขศึกษาและพลศึกษา',
        'arts' => 'ศิลปศึกษาและดนตรี',
        'career' => 'การงานอาชีพ',
        'foreign-languages' => 'ภาษาต่างประเทศ',
        'activities' => 'กิจกรรมพัฒนาผู้เรียน',
    ],

    // ฝ่ายบริหาร — the department of the executives (not a กลุ่มสาระ)
    'executive_department' => 'ฝ่ายบริหาร',

    /*
    | Choices on the admin user form (docs/admin.md §5.1) — spelt like the seeded data.
    */
    'prefixes' => ['นาย', 'นาง', 'นางสาว', 'น.ส.', 'ว่าที่ ร.ต.', 'ว่าที่ ร.ต.หญิง', 'ดร.'],
    'positions' => ['ครู', 'ครูผู้ช่วย', 'รองผู้อำนวยการ', 'ผู้อำนวยการ'],
    'academic_ranks' => ['คศ.1', 'คศ.2', 'คศ.3', 'คศ.4', 'คศ.5'],
    'academic_standings' => ['ชำนาญการ', 'ชำนาญการพิเศษ', 'เชี่ยวชาญ', 'เชี่ยวชาญพิเศษ'],
    // accounts of these roles must use the school domain (admin is exempt)
    'email_domain' => 'phanphit.ac.th',

    // Teachers whose department is empty are grouped under this slug.
    'unassigned_department' => ['slug' => 'unassigned', 'name' => 'ยังไม่ระบุกลุ่มสาระ'],

    // เป้าหมายอัตราการส่ง (เส้นประใน G2)
    'submission_target_percent' => 80,

];
