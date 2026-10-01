<?php

return [

    /*
    |--------------------------------------------------------------------------
    | Seeder Credentials
    |--------------------------------------------------------------------------
    |
    | Used by RoleSeeder / TeacherSeeder / AdminSeeder. Read through config so
    | the values still work after `php artisan config:cache` on production.
    |
    */

    // Passwords come from .env only — never write them in code, seeders or docs.
    'default_password' => env('SEED_DEFAULT_PASSWORD'),

    // ผู้อำนวยการ has no email in the source file yet — confirm with the school (docs/supervisor.md §1)
    'director_email' => env('SEED_DIRECTOR_EMAIL', 'krai@phanphit.ac.th'),

    'admin_username' => env('SEED_ADMIN_USERNAME', 'admin'),

    'admin_email' => env('SEED_ADMIN_EMAIL'),

    'admin_password' => env('SEED_ADMIN_PASSWORD'),

];
