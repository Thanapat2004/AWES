<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();
use Illuminate\Support\Facades\Auth;
if (Auth::attempt(['email' => 'admin@phanphit.ac.th', 'password' => 'Phanphit@2569'], false)) {
    echo "ADMIN LOGIN OK id=" . Auth::id() . " name=" . Auth::user()->name . "\n";
} else {
    echo "ADMIN LOGIN FAILED\n";
}
