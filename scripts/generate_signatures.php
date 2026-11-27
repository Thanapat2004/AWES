<?php
// Generate per-teacher signature images (mock style: hand-drawn navy wavy line + red Thai name)
// and store their paths in users.signature_path.

$dbPath = '/Users/tanapatboonphad/Projects/awes/database/database.sqlite';
$db = new PDO('sqlite:' . $dbPath);
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$teachers = $db->query("SELECT u.id, u.name FROM users u JOIN roles r ON r.id=u.role_id WHERE r.role_name='teacher' ORDER BY u.id")->fetchAll(PDO::FETCH_ASSOC);

$signatureDir = '/Users/tanapatboonphad/Projects/awes/storage/app/private/signatures';
if (!is_dir($signatureDir)) { mkdir($signatureDir, 0777, true); }

$fontThai = '/Users/tanapatboonphad/Projects/awes/vendor/mpdf/mpdf/ttfonts/Garuda.ttf';
$fontFallback = __DIR__ . '/vendor/mpdf/mpdf/ttfonts/DejaVuSans.ttf';

$navy = array(31, 56, 100);
$red  = array(192, 0, 0);

$count = 0;
$fontUsed = $fontThai;

foreach ($teachers as $t) {
    $id = (int) $t['id'];
    $name = $t['name'];

    $img = imagecreatetruecolor(560, 200);
    $transparent = imagecolorallocatealpha($img, 255, 255, 255, 127);
    imagefill($img, 0, 0, $transparent);

    // hand-drawn navy wavy signature line
    $baselineY = 118;
    $steps = 90;
    $rng1 = mt_rand(1000, 1999);
    $w0 = []; $w1 = [];
    for ($i = 0; $i <= $steps; $i++) {
        $x = $i * 560 / $steps;
        $y = $baselineY + sin($i / 18) * 16 + ((mt_rand($rng1, $rng1 + 1000) % 44) - 22);
        $w0[] = (int) $x; $w1[] = (int) $y;
    }
    imagesetthickness($img, 14);
    $faint = imagecolorallocate($img, $navy[0]+45, $navy[1]+45, $navy[2]+45);
    imageline($img, $w0[0], $w1[0], $w0[$steps], $w1[$steps], $faint);
    imagesetthickness($img, 9);
    $navy1 = imagecolorallocate($img, $navy[0], $navy[1], $navy[2]);
    imageline($img, $w0[0], $w1[0], $w0[$steps], $w1[$steps], $navy1);

    $rng2 = mt_rand(2000, 2999);
    $w2 = [];
    for ($i = 0; $i <= $steps; $i++) {
        $x = $i * 560 / $steps;
        $y = $baselineY + sin($i / 24 + 1.6) * 24 + ((mt_rand($rng2, $rng2 + 1000) % 44) - 22);
        $w2[] = (int) $x; $w2[] = (int) $y;
    }
    imagesetthickness($img, 6);
    $navy2 = imagecolorallocate($img, $navy[0]-10, $navy[1]-10, $navy[2]-10);
    imageline($img, $w2[0], $w2[1], $w2[$steps], $w2[$steps], $navy2);

    // red Thai name (and small mock label)
    $font = file_exists($fontThai) ? $fontThai : $fontFallback;
    $fontUsed = $font;
    $box = imagettfbbox(24, 0, $font, $name);
    $tw = $box[2] - $box[0];
    $tx = (560 - $tw) / 2;
    $redColor = imagecolorallocate($img, $red[0], $red[1], $red[2]);
    imagettftext($img, 24, 0, $tx - $box[0], 162, $redColor, $font, $name);

    $mock = 'ลายเซ็นจำลอง';
    $mbox = imagettfbbox(14, 0, $font, $mock);
    $mw = $mbox[2] - $mbox[0];
    $mx = 560 - $mw - 16;
    $mc = imagecolorallocate($img, max(0,$red[0]-20), max(0,$red[1]-20), max(0,$red[2]-20));
    imagettftext($img, 15, 0, $mx - $mbox[0], 188, $mc, $font, $mock);

    $path = $signatureDir . '/teacher_' . $id . '.png';
    imagepng($img, $path);
    imagedestroy($img);
    $count++;
    echo "teacher_{$id}.png  " . filesize($path) . " bytes\r";
}
echo "\nDONE: {$count} signature images generated. font=" . basename($fontUsed) . "\n";
