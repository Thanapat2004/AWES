<?php
$db = new PDO("sqlite:database/database.sqlite");
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
echo "=== supervisors (ผู้บริหาร) signatures ===\n";
foreach ($db->query("SELECT u.id, u.name, u.email, u.signature_path FROM users u JOIN roles r ON r.id=u.role_id WHERE r.role_name='supervisor' ORDER BY u.id")->fetchAll(PDO::FETCH_ASSOC) as $r) {
    echo "id={$r['id']} name={$r['name']} sig=" . ($r['signature_path'] ?? 'NULL') . "\n";
}
echo "\n=== teachers (ครู) with signature ===\n";
$teachers = $db->query("SELECT COUNT(*) c FROM users u JOIN teachers t ON t.user_id=u.id WHERE u.role_id=3 AND u.signature_path IS NOT NULL")->fetch();
echo "teachers_with_sig=" . $teachers['c'] . "\n";
