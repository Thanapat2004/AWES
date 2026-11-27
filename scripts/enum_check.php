<?php
$files = glob("app/Enums/*.php");
foreach ($files as $f) {
    echo "=== $f ===\n";
    echo file_get_contents($f);
}
