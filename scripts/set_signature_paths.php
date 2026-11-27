<?php
// Set signature_path on users for all teachers (pointing to generated PNGs).
$dbPath = '/Users/tanapatboonphad/Projects/awes/database/database.sqlite';
$db = new PDO('sqlite:' . $dbPath);
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$teachers = $db->query("SELECT u.id, u.name FROM users u JOIN roles r ON r.id=u.role_id WHERE r.role_name='teacher' ORDER BY u.id")->fetchAll(PDO::FETCH_ASSOC);

$db->exec("UPDATE users SET signature_path = NULL"); // clear any stale
$cnt = 0;
foreach ($teachers as $t) {
    $id = (int)$t['id'];
    $path = "signatures/teacher_{$id}.png";
    $db->exec("UPDATE users SET signature_path = '{$path}' WHERE id = {$id}");
    $cnt++;
}
echo "Updated signature_path for {$cnt} teachers\n";
