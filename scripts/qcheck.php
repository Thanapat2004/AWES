<?php
$db = new PDO("sqlite:/Users/tanapatboonphad/Projects/awes/database/database.sqlite");
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);
$stmt = $db->query("SELECT id, name, email, password, must_change_password FROM users WHERE email='admin@phanphit.ac.th'");
foreach ($stmt->fetchAll(PDO::FETCH_ASSOC) as $r) {
    echo "id={$r['id']} name={$r['name']} passhash_len=".strlen($r['password'])." must_change={$r['must_change_password']}\n";
    echo "passhash=" . substr($r['password'], 0, 30) . "...\n";
}
echo "\n--- config dir files ---\n";
foreach (glob("/Users/tanapatboonphad/Projects/awes/config/*.php") as $f) {
    echo basename($f), "\n";
}
echo "\n--- fake-data files ---\n";
foreach (['database/seeders/FakeEvaluationSeeder.php','database/seeders/EvaluationPeriodSeeder.php','resources/templates/evaluation/kso3-2568.docx'] as $f) {
    echo $f, " -> ", file_exists($f) ? "EXISTS" : "MISSING", "\n";
}
