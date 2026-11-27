<?php

/*
| Admin area settings — docs/admin.md §6.2, §8.1, §3.5.
*/

return [

    'announcements' => [
        // kind => allowed extensions, the real mime types they may have, max size (KB)
        'types' => [
            'image' => [
                'extensions' => ['jpg', 'jpeg', 'png', 'webp', 'gif'],
                'mimes' => ['image/jpeg', 'image/png', 'image/webp', 'image/gif'],
                'max_kb' => 10 * 1024,
            ],
            'pdf' => [
                'extensions' => ['pdf'],
                'mimes' => ['application/pdf'],
                'max_kb' => 20 * 1024,
            ],
            'office' => [
                'extensions' => ['docx', 'xlsx', 'pptx'],
                'mimes' => [
                    'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
                    'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
                    'application/vnd.openxmlformats-officedocument.presentationml.presentation',
                    'application/zip', 'application/octet-stream',
                ],
                'max_kb' => 20 * 1024,
            ],
            'other' => [
                'extensions' => ['zip'],
                'mimes' => ['application/zip', 'application/x-zip-compressed'],
                'max_kb' => 20 * 1024,
            ],
        ],
        'max_files' => 10,
        'max_total_kb' => 50 * 1024,
        // images are re-encoded to WebP (GD) — this also strips EXIF
        'image_max_side' => 1600,
        'thumb_side' => 400,
        'webp_quality' => 80,
        'trash_days' => 30,
    ],

    'database' => [
        // table => mode (crud | read | read_delete | count) + options; tables not listed are never shown.
        'tables' => [
            'users' => ['label' => 'บัญชีผู้ใช้', 'mode' => 'crud', 'hidden' => ['password', 'remember_token', 'two_factor_secret', 'two_factor_recovery_codes'], 'screen' => 'admin.users.index'],
            'roles' => ['label' => 'บทบาท', 'mode' => 'crud', 'protected_rows' => ['role_name' => ['admin', 'teacher', 'supervisor']]],
            'teachers' => ['label' => 'ข้อมูลครู', 'mode' => 'crud', 'screen' => 'admin.users.index'],
            'academic_years' => ['label' => 'ปีการศึกษา', 'mode' => 'crud', 'screen' => 'admin.academic-years.index'],
            'evaluation_periods' => ['label' => 'รอบการประเมิน', 'mode' => 'crud', 'screen' => 'admin.periods.index'],
            'evaluation_period_extensions' => ['label' => 'การขยายเวลารายคน', 'mode' => 'crud'],
            'teacher_evaluations' => ['label' => 'แบบประเมินของครู', 'mode' => 'read', 'warn' => true],
            'evaluation_component_scores' => ['label' => 'คะแนนรายองค์ประกอบ', 'mode' => 'read', 'warn' => true, 'json' => ['details']],
            'evaluation_results' => ['label' => 'ผลการประเมิน', 'mode' => 'read', 'warn' => true],
            'sar_forms' => ['label' => 'แบบ SAR', 'mode' => 'crud'],
            'sar_submissions' => ['label' => 'การส่ง SAR', 'mode' => 'crud', 'warn' => true],
            'work_categories' => ['label' => 'กลุ่มงาน', 'mode' => 'crud'],
            'sub_tasks' => ['label' => 'งาน / คณะกรรมการ', 'mode' => 'crud'],
            'duty_assignments' => ['label' => 'หน้าที่ตามคำสั่ง', 'mode' => 'crud'],
            'announcements' => ['label' => 'ป้ายประกาศ', 'mode' => 'crud', 'screen' => 'admin.announcements.index'],
            'announcement_attachments' => ['label' => 'ไฟล์แนบประกาศ', 'mode' => 'read'],
            'activity_logs' => ['label' => 'บันทึกกิจกรรม', 'mode' => 'read'],
            'contact_messages' => ['label' => 'ข้อความถึงผู้ดูแลระบบ', 'mode' => 'read_delete', 'screen' => 'admin.messages.index'],
            // never shown (framework / server tables — check them in Plesk): password_reset_tokens, cache, cache_locks,
            // jobs, job_batches, failed_jobs, migrations, sessions, passkeys
        ],
        'per_page' => 50,
    ],

    // Keys removed from activity log properties (matched case-insensitively as a substring of the key).
    'redact' => ['password', 'remember_token', 'two_factor_secret', 'two_factor_recovery_codes', 'token', 'credential', 'payload', 'secret'],

    'log_retention_days' => 365,

];
