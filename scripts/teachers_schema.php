<?php
$db = new PDO("sqlite:database/database.sqlite");
foreach ($db->query("SELECT sql FROM sqlite_master WHERE name='teachers'")->fetchAll() as $r) echo $r["sql"], "\n";
