<?php
$env = file_get_contents("/Users/tanapatboonphad/Projects/awes/.env");
foreach (explode("\n", $env) as $line) {
    if (strpos($line, "SEED_ADMIN") !== false || strpos($line, "SEED_DEFAULT_PASSWORD") !== false) {
        echo $line, "\n";
    }
}
echo "--- Fortify config ---\n";
$config = __DIR__ . '/config/fortify.php';
if (file_exists($config)) { echo file_get_contents($config); }
