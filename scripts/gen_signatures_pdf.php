<?php
// Build a PDF listing every teacher with their mock signature image (embedded).
require __DIR__ . '/../vendor/autoload.php';

use Mpdf\Mpdf;
use PDO;

$db = new PDO('sqlite:' . __DIR__ . '/../database/database.sqlite');
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

$teachers = $db->query("
    SELECT u.id, u.name, t.prefix, t.first_name, t.last_name, t.position, t.department, t.email, u.signature_path
    FROM users u
    JOIN teachers t ON t.user_id = u.id
    WHERE u.role_id = 3 AND u.signature_path IS NOT NULL
    ORDER BY u.id
")->fetchAll(PDO::FETCH_ASSOC);

echo "teachers to place in PDF: " . count($teachers) . "\n";

$imgDir = __DIR__ . '/../storage/app/private/signatures';
if (!is_dir($imgDir)) { die("missing $imgDir\n"); }

// sanity: every signature image must exist
$missing = [];
foreach ($teachers as $t) {
    $p = $imgDir . '/' . basename($t['signature_path']);
    if (!file_exists($p)) $missing[] = $t['id'];
}
echo "missing images: " . count($missing) . "\n";

$mpdf = new Mpdf([
    'mode' => 'utf-8',
    'format' => 'A4',
    'default_font' => 'garuda',
    'tempDir' => sys_get_temp_dir(),
]);
$mpdf->SetAutoPageBreak(true, 30);
$mpdf->SetMargins(20, 20, 20);
$mpdf->SetFont('garuda', '', 14);

$html = '<h1>เอกสารยืนยันข้อมูลครู สถานศึกษา</h1>';
$html .= '<p>โรงเรียนพานพิทยาคม &#160;&#160;</strong> รายชื่อครู พร้อมลายเซ็นจำลอง (ระบบทดสอบ / ทดแทนเซ็นมือ)</p>';
$html .= '<p><em>หมายเหตุ: สำเนาลายเซ็นนี้เป็นลายเซ็นจำลอง (mock) สำหรับทดสอบระบบ เท่านั้น ให้เปลี่ยนเป็นลายเซ็นจริงที่บุคคลากรยืนยันแล้วก่อนนำไปใช้</em></p>';
$html .= '<table width="100%" border="0" cellpadding="0" cellspacing="0">';
$html .= '<tr><td width="40%"><strong>ชื่อ-นามสกุล</strong></td><td width="25%"><strong>ตำแหน่ง</strong></td><td width="20%"><strong>สังกัด</strong></td><td width="15%"><strong>ลายเซ็น</strong></td></tr>';

foreach ($teachers as $t) {
    $full = ($t['prefix'] ?? '') . ' ' . trim($t['first_name'] . ' ' . $t['last_name']);
    $dept = $t['department'] ?? '';
    $pos = $t['position'] ?? '';
    $img = $imgDir . '/' . basename($t['signature_path']);
    $html .= '<tr>'
        . '<td style="border:1px solid #999;padding:8px;font-size:13px;">' . htmlspecialchars($full, ENT_QUOTES, 'UTF-8') . '</td>'
        . '<td style="border:1px solid #999;padding:8px;font-size:13px;">' . htmlspecialchars($pos, ENT_QUOTES, 'UTF-8') . '</td>'
        . '<td style="border:1px solid #999;padding:8px;font-size:13px;">' . htmlspecialchars($dept, ENT_QUOTES, 'UTF-8') . '</td>'
        . '<td style="border:1px solid #999;padding:8px;text-align:center;vertical-align:middle;">'
        . '<img src="' . $img . '" width="180" height="72" style="border:1px solid #ccc;" /></td>'
        . '</tr>';
}
$html .= '</table>';
$html .= '<p style="font-size:9pt;color:#666;">หน้า ' . '{nbpg} &#160;&#160; ลายเซ็นจำลอง (ทดสอบระบบ) — ปรับให้เซ็นจริงก่อนนำไปใช้งานจริง</p>';

$mpdf->WriteHTML($html);
$out = __DIR__ . '/../storage/app/private/signatures/teacher-signatures.pdf';
$mpdf->Output($out, 'F');
echo "PDF saved: $out\n";
