<?php
$db = new PDO("sqlite:database/database.sqlite");
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
echo "=== teacher_evaluations (total) ===\n";
foreach ($db->query("SELECT COUNT(*) c FROM teacher_evaluations")->fetch() as $k=>$v) echo "total=$v\n";
echo "\n=== status distribution ===\n";
foreach ($db->query("SELECT status, COUNT(*) c FROM teacher_evaluations GROUP BY status")->fetchAll() as $r) {
    echo $r['status'] . " = " . $r['c'] . "\n";
}
echo "\n=== evaluation_results ===\n";
foreach ($db->query("SELECT COUNT(*) c FROM evaluation_results")->fetch() as $k=>$v) echo "results=" . $v . "\n";
echo "\n=== evaluation_component_scores ===\n";
foreach ($db->query("SELECT COUNT(*) c FROM evaluation_component_scores")->fetch() as $k=>$v) echo "scores=" . $v . "\n";
echo "\n=== sample teacher_evaluations ===\n";
foreach ($db->query("SELECT id, teacher_id, period_id, status, submitted_at, reviewed_at FROM teacher_evaluations ORDER BY id LIMIT 5")->fetchAll() as $r) {
    print_r($r);
}
