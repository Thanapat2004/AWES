<?php
// Unified PDF: เอกสารรับรองลายเซ็น — ผู้บริหาร (ผอ) + ครู
require __DIR__ . '/../vendor/autoload.php';

use Mpdf\Mpdf;
use PDO;

$db = new PDO('sqlite:' . __DIR__ . '/../database/database.sqlite');
$db->setAttribute(PDO::ATTR_ERRMODE, PDO::ERRMODE_EXCEPTION);

// supervisors
$sups = $db->query("
    SELECT u.id, u.name, u.email, u.signature_path, t.position, t.department
    FROM users u
    LEFT JOIN teachers t ON t.user_id = u.id
    WHERE u.role_id = 2 AND u.signature_path IS NOT NULL
    ORDER BY u.id
")->fetchAll(PDO::FETCH_ASSOC);

// teachers
$teachers = $db->query("
    SELECT u.id, u.name, u.signature_path, t.position, t.department
    FROM users u
    JOIN teachers t ON t.user_id = u.id
    WHERE u.role_id = 3 AND u.signature_path IS NOT NULL
    ORDER BY u.id
")->fetchAll(PDO::FETCH_ASSOC);

echo "supervisors=" . count($sups) . " teachers=" . count($teachers) . "\n";

$imgDir = __DIR__ . '/../storage/app/private/signatures';

$mpdf = new Mpdf([
    'mode' => 'utf-8',
    'format' => 'A4',
    'default_font' => 'garuda',
    'tempDir' => sys_get_temp_dir(),
]);
$mpdf->SetAutoPageBreak(true, 24);
$mpdf->SetMargins(18, 16, 18);
$mpdf->SetFont('garuda', '', 14);

$html = '<h1>เอกสารรับรองข้อมูลบุคลากร โรงเรียนพานพิทยาคม</h1>';
$html .= '<p><strong>ลายเซ็นจำลอง (mock)</strong></span> — ใช้สำหรับทดสอบระบบเท่านั้น  จะต้องให้บุคคลากรอัปโหลดลายเซ็นจริง (PNG พื้นใส ขนาดไม่เกิน 200 KB) ก่อนนำไปใช้ครับ</p>';

// ---- ผู้บริหาร ----
$html .= '<h2>1. ผู้บริหาร (ผู้อำนวยการ / รองผู้อำนวยการ)</h2>';
$html .= '<table width="100%" border="0" cellpadding="4" cellspacing="0">';
$html .= '<tr><th width="5%">ลำดับ</th><th width="34%">ชื่อ-นามสกุล</th><th width="25%">ตำแหน่ง</th><th width="20%">สังกัด</th><th width="16%">ลายเซ็น</th></tr>';
foreach ($sups as $i => $s) {
    $full = $s['name'];
    $pos = $s['position'] ?? '';
    $dept = $s['department'] ?? '';
    $img = $imgDir . '/' . basename($s['signature_path']);
    $html .= '<tr>'
        . '<td style="border:1px solid #999;padding:6px;text-align:center;">' . ($i+1) . '</td>'
        . '<td style="border:1px solid #999;padding:6px;font-size:13px;">' . htmlspecialchars($full, ENT_QUOTES, 'UTF-8') . '</td>'
        . '<td style="border:1px solid #999;padding:6px;font-size:13px;">' . htmlspecialchars($pos, ENT_QUOTES, 'UTF-8') . '</td>'
        . '<td style="border:1px solid #999;padding:6px;font-size:13px;">' . htmlspecialchars($dept, ENT_QUOTES, 'UTF-8') . '</td>'
        . '<td style="border:1px solid #999;padding:6px;text-align:center;vertical-align:middle;"><img src="' . $img . '" width="160" height="66" style="border:1px solid #ccc;" /></td>'
        . '</tr>';
}
$html .= '</table>';

// ---- ครู ----
$html .= '<h2>2. ครูทุกคน</h2>';
$html .= '<table width="100%" border="0" cellpadding="4" cellspacing="0">';
$html .= '<tr><th width="5%">ลำดับ</th><th width="34%">ชื่อ-นามสกุล</th><th width="25%">ตำแหน่ง</th><th width="20%">สังกัด</th><th width="16%">ลายเซ็น</th></tr>';
foreach ($teachers as $i => $t) {
    $full = $t['name'];
    $pos = $t['position'] ?? '';
    $dept = $t['department'] ?? '';
    $img = $imgDir . '/' . basename($t['signature_path']);
    $html .= '<tr>'
        . '<td style="border:1px solid #999;padding:6px;text-align:center;">' . ($i+1) . '</td>'
        . '<td style="border:1px solid #999;padding:6px;font-size:13px;">' . htmlspecialchars($full, ENT_QUOTES, 'UTF-8') . '</td>'
        . '<td style="border:1px solid #999;padding:6px;font-size:13px;">' . htmlspecialchars($pos, ENT_QUOTES, 'UTF-8') . '</td>'
        . '<td style="border:1px solid #999;padding:6px;font-size:13px;">' . htmlspecialchars($dept, ENT_QUOTES, 'UTF-8') . '</td>'
        . '<td style="border:1px solid #999;padding:6px;text-align:center;vertical-align:middle;"><img src="' . $img . '" width="160" height="66" style="border:1px solid #ccc;" /></td>'
        . '</tr>';
}
$html .= '</table>';

$html .= '<p style="font-size:9pt;color:#666;margin-top:18px;">เครื่องหมาย &#167; — <strong>ลายเซ็นจำลอง (ทดสอบระบบ)</strong> ตามข้อตกลงของทีม  หากต้องการใช้จริง ให้บุคคลากรอัปโหลดลายเซ็นจริงผ่านหน้า <strong>admin/users/{id}/signature</strong> ครับ</p>';

echo "supervisors_rows=" . count($sups) . " teachers_rows=" . count($teachers) . "\n";
$mpdf->WriteHTML($html);
$out = __DIR__ . '/../storage/app/private/signatures/teacher-supervisor-signatures.pdf';
$mpdf->Output($out, 'F');
echo "PDF saved: $out\n";
