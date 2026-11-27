<?php
$db = new PDO("sqlite:database/database.sqlite");
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
echo "=== evaluation_periods count ===\n";
foreach ($db->query("SELECT COUNT(*) c FROM evaluation_periods")->fetch() as $k=>$v) echo "periods=$v\n";
echo "\n=== period names ===\n";
foreach ($db->query("SELECT period_name, academic_year_id, status FROM evaluation_periods ORDER BY id")->fetchAll() as $r) {
    echo $r['period_name'], " | AY=", $r['academic_year_id'], " | status=", $r['status'], "\n";
}
echo "\n=== academic_years ===\n";
foreach ($db->query("SELECT id, year_name, semester, is_current FROM academic_years ORDER BY id")->fetchAll() as $r) {
    echo $r['id'], " | year=", $r['year_name'], " | sem=", $r['semester'], " | current=", $r['is_current'], "\n";
}
