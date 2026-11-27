<?php
$db = new PDO("sqlite:/Users/tanapatboonphad/Projects/awes/database/database.sqlite");
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$stmt = $db->query("SELECT u.id, u.name FROM users u JOIN roles r ON r.id=u.role_id WHERE r.role_name='teacher' ORDER BY u.id");
print_r($stmt->fetchAll(PDO::FETCH_ASSOC));
