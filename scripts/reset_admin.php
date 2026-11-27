<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;

$id = 1;
$hash = Hash::make('Phanphit@2569');
DB::table('users')->where('id', $id)->update([
    'password' => $hash,
    'must_change_password' => 0,
]);
echo "admin password reset to 'Phanphit@2569', must_change_password=0\n";
