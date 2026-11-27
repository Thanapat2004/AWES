<?php
$db = new PDO("sqlite:/Users/tanapatboonphad/Projects/awes/database/database.sqlite");
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$stmt = $db->query("SELECT id, name, email, username, role_id, is_active, must_change_password, email_verified_at, signature_path FROM users WHERE email='admin@phanphit.ac.th' OR username='admin'");
foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $r) { print_r($r); }
echo "---roles---\n";
foreach ($db->query("SELECT id, role_name FROM roles")->fetchAll(PDO::FETCH_ASSOC) as $r) { print_r($r); }
