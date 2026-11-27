<?php
$db = new PDO("sqlite:database/database.sqlite");
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
echo "=== supervisors signatures ===\n";
foreach ($db->query("SELECT u.id, u.name, u.email, u.signature_path FROM users u JOIN roles r ON r.id=u.role_id WHERE r.role_name='supervisor' ORDER BY u.id")->fetchAll(PDO::FETCH_ASSOC) as $r) {
    echo "id={$r['id']} name={$r['name']} sig=" . ($r['signature_path'] ?? 'NULL') . "\n";
}
echo "\n=== summary ===\n";
$sup = $db->query("SELECT COUNT(*) c FROM users u JOIN roles r ON r.id=u.role_id WHERE r.role_name='supervisor' AND u.signature_path IS NOT NULL")->fetch();
$tea = $db->query("SELECT COUNT(*) c FROM users u JOIN teachers t ON t.user_id=u.id WHERE u.role_id=3 AND u.signature_path IS NOT NULL")->fetch();
echo "supervisors_with_sig=" . $sup['c'] . " / 5\n";
echo "teachers_with_sig=" . $tea['c'] . " / 87\n";
