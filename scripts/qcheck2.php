<?php
$db = new PDO("sqlite:/Users/tanapatboonphad/Projects/awes/database/database.sqlite");
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$stmt = $db->query("SELECT password, must_change_password FROM users WHERE email='admin@phanphit.ac.th'");
$r = $stmt->fetch(PDO::FETCH_ASSOC);
$hash = $r['password'];
$tests = ['ppk123456','***','admin','krai'];
foreach ($tests as $t) {
    echo "verifypw($t)=" . ($hash && password_verify($t, $hash) ? 'TRUE' : 'FALSE') . "\n";
}
echo "must_change=" . $r['must_change_password'] . "\n";

echo "\n--- fortify.php (login related) ---\n";
echo file_get_contents(__DIR__ . "/../config/fortify.php");
