<?php
$db = new PDO("sqlite:/Users/tanapatboonphad/Projects/awes/database/database.sqlite");
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
echo "=== teacher_evaluations count ===\n";
foreach ($db->query("SELECT COUNT(*) c FROM teacher_evaluations")->fetch() as $k=>$v) echo "teacher_evaluations=$v\n";
echo "\n=== evaluation_results ===\n";
foreach ($db->query("SELECT COUNT(*) c FROM evaluation_results")->fetch() as $k=>$v) echo "evaluation_results=$v\n";
echo "\n=== sar_forms ===\n";
foreach ($db->query("SELECT COUNT(*) c FROM sar_forms")->fetch() as $k=>$v) echo "sar_forms=$v\n";
echo "\n=== sar_submissions ===\n";
foreach ($db->query("SELECT COUNT(*) c FROM sar_submissions")->fetch() as $k=>$v) echo "sar_submissions=$v\n";
echo "\n=== evaluations table schema ===\n";
foreach ($db->query("SELECT sql FROM sqlite_master WHERE name='teacher_evaluations'")->fetchAll() as $r) echo $r['sql'], "\n";
