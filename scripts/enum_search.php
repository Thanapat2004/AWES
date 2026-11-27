<?php
foreach (glob("app/Enums/*.php") as $f) {
    $t = file_get_contents($f);
    if (strpos($t, "enum EvaluationStatus") !== false || strpos($t, "EvaluationStatus") !== false) {
        echo "=== $f ===\n";
        echo $t;
    }
}
