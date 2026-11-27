<?php
require __DIR__ . '/../vendor/autoload.php';
$app = require __DIR__ . '/../bootstrap/app.php';
$app->make(Illuminate\Contracts\Console\Kernel::class)->bootstrap();

use Illuminate\Support\Facades\Auth;
use Illuminate\Support\Facades\DB;

$db = DB::connection();
$stmt = $db->select("SELECT id, name, email, password, is_active, must_change_password, email_verified_at FROM users WHERE email='admin@phanphit.ac.th'");
foreach ($stmt as $r) {
    echo "db row: name={$r->name} active=" . var_export($r->is_active, true) . " must_change=" . var_export($r->must_change_password, true) . "\n";
}

// simulate the custom authenticateUsing callback
$login = 'admin@phanphit.ac.th';
$user = App\Models\User::where('email', $login)->first();
echo "user found: " . ($user ? $user->name : 'NO') . "\n";
if ($user) {
    echo "password_verify(ppk123456)=" . var_export(Hash::check('ppk123456', $user->password), true) . "\n";
    echo "is_active=" . var_export($user->is_active, true) . "\n";
    echo "email_verified_at=" . $user->email_verified_at . "\n";
}

// attempt login
if (Auth::attempt(['email' => 'admin@phanphit.ac.th', 'password' => 'ppk123456'], false)) {
    echo "Auth::attempt OK, logged in user id=" . Auth::id() . " name=" . Auth::user()->name . "\n";
} else {
    echo "Auth::attempt FAILED\n";
}
