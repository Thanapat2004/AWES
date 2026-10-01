{{--
    แบบประเมินผลการปฏิบัติงาน ครูวิทยฐานะชำนาญการพิเศษ — PDF version of resources/templates/evaluation/kso3-2568.docx,
    laid out after the official PDF (9 pages, each started with <pagebreak>). Rendered by mPDF in EvaluationExportService::toPdf().
    $v = the same values as the Word file (already Thai digits), $form = config form, $signature / $signatureAck = image paths or null.
--}}
@php
    $t = fn (string $digits) => \App\Support\ThaiDate::thaiDigits($digits);
    $sym = fn (string $key) => '<span class="sym">'.e($v[$key]).'</span>';
    $codes = \App\Services\EvaluationScoringService::indicatorCodes($form);
    $key = fn (string $code) => str_replace('.', '_', $code);
    // value with a dotted underline — or dot leaders (like the official form) when there is no value yet
    $blank = fn (?string $value, int $dots = 40, int $pad = 4) => trim((string) $value) === ''
        ? '<span class="dots">'.str_repeat('.', $dots).'</span>'
        : '<span class="fill">'.str_repeat('&nbsp;', max(1, intdiv($pad, 3))).e($value).str_repeat('&nbsp;', max(1, intdiv($pad, 3))).'</span>';
    // page ๒ must stay one page: the extra room around the signatures shrinks as the comment grows (max 8 lines)
    $commentLines = trim((string) $v['supervisor_comment']) === '' ? 3 : min(8, substr_count(trim((string) $v['supervisor_comment']), "\n") + 1 + intdiv(mb_strlen((string) $v['supervisor_comment']), 110));
    $spare = max(0, 6 - $commentLines);
    $indicators = collect($form['part1'])->flatMap(fn ($domain, $d) => collect($domain['indicators'])->map(fn ($i) => $i + ['domain' => $d]))->keyBy('code');
@endphp
<!doctype html>
<html lang="th">
<head>
<meta charset="utf-8">
<style>
    body { font-family: thsarabun; font-size: 15pt; line-height: 1.15; }
    .sym { font-family: dejavusans; font-size: 11pt; }
    .c { text-align: center; }
    .r { text-align: right; }
    .b { font-weight: bold; }
    .u { text-decoration: underline; }
    .title { text-align: center; font-weight: bold; font-size: 16pt; margin: 0; }
    .pageno { text-align: center; font-size: 15pt; margin: 0 0 10pt; }
    .fill { border-bottom: 0.6pt dotted #000; padding: 0 4pt; }
    .dots { letter-spacing: 0.5pt; }
    .line { border-bottom: 0.6pt dotted #000; }
    p { margin: 0; }
    .indent { padding-left: 36pt; }
    .indent2 { padding-left: 72pt; }
    table.grid { border-collapse: collapse; width: 100%; }
    table.grid td, table.grid th { border: 0.6pt solid #000; padding: 1pt 3pt; vertical-align: top; }
    table.grid th { font-weight: bold; text-align: center; vertical-align: middle; }
    table.dense { font-size: 13pt; line-height: 1.0; }
    table.dense td, table.dense th { padding: 0.5pt 2pt; }
    .lv { width: 11pt; text-align: center; vertical-align: middle; }
    .sc { width: 35pt; text-align: center; vertical-align: middle; white-space: nowrap; }
    .small { font-size: 13.5pt; line-height: 1.05; }
    .shade { background: #d9d9d9; }
    .box { border: 0.6pt solid #000; padding: 6pt 10pt; }
    table.sign td { padding: 1pt 0; border: none; }
    .signature { height: 26pt; }
</style>
</head>
<body>

{{-- ============================ หน้า ๑ : ส่วนที่ ๑ ============================ --}}
<p class="title">แบบประเมินผลการปฏิบัติงานของข้าราชการครูและบุคลากรทางการศึกษา</p>
<p class="title">ตำแหน่งครู วิทยฐานะ{{ $v['academic_standing'] }}</p>
<br>
<p class="b"><span class="u">ส่วนที่ ๑</span> : ข้อมูลของผู้ขอรับการประเมิน</p>
<p>รอบการประเมิน</p>
<p class="indent2">{!! $sym('cb_period1') !!} ครั้งที่ ๑ ( {{ $v['period1_range'] }} )</p>
<p class="indent2">{!! $sym('cb_period2') !!} ครั้งที่ ๒ ( {{ $v['period2_range'] }} )</p>
<p>ชื่อผู้รับการประเมิน <span class="fill">{{ $v['teacher_name'] }}</span> ตำแหน่ง <span class="fill">{{ $v['position'] }}</span>
    เงินเดือน <span class="fill">{{ $v['salary'] }}</span> บาท สถานศึกษา <span class="fill">{{ $v['school'] }}</span>
    สังกัด <span class="fill">{{ $v['affiliation'] }}</span> สอนระดับชั้น {!! $blank($v['grade_levels'], 25, 8) !!}
    วิชา <span class="fill">{{ $v['subjects'] }}</span> ชั่วโมงการสอน <span class="fill">{{ $v['teaching_hours'] }}</span> ชั่วโมง/สัปดาห์</p>
<p>จำนวนวันลาในรอบการประเมิน {!! $blank($v['leave_total_days'], 20, 18) !!} วัน ประกอบด้วย</p>
<table style="width:100%"><tr>
    <td class="indent">๑) ลาป่วย จำนวน {!! $blank($v['sick_times'], 12, 12) !!} ครั้ง {!! $blank($v['sick_days'], 12, 12) !!} วัน</td>
    <td>๒) ลากิจ จำนวน {!! $blank($v['personal_times'], 12, 12) !!} ครั้ง {!! $blank($v['personal_days'], 12, 12) !!} วัน</td>
</tr><tr>
    <td class="indent">๓) ลาอื่น ๆ (โปรดระบุ) {!! $blank($v['other_leave_type'] === '-' ? '' : $v['other_leave_type'], 30, 12) !!}</td>
    <td>จำนวน {!! $blank($v['other_times'], 12, 12) !!} ครั้ง {!! $blank($v['other_days'], 12, 12) !!} วัน</td>
</tr></table>
<br>
<p>ชื่อผู้ประเมิน {!! $blank($v['evaluator_name'], 60, 30) !!} ตำแหน่ง {!! $blank($v['evaluator_position'], 60, 30) !!}</p>
<br>
<div class="box" style="font-size:14pt">
    <p class="b">คำชี้แจง</p>
    <p>แบบสรุปการประเมินผลการปฏิบัติงานงานนี้มี ๓ หน้า ประกอบด้วย</p>
    <p style="padding-left:12pt">ส่วนที่ ๑ : <span class="u">ข้อมูลของผู้รับการประเมิน</span> เพื่อระบุรายละเอียดต่าง ๆ ที่เกี่ยวข้องกับตัวผู้รับการประเมิน</p>
    <p style="padding-left:12pt">ส่วนที่ ๒ : <span class="u">สรุปผลการประเมิน</span> ใช้เพื่อกรอกค่าคะแนนการประเมินในองค์ประกอบที่ ๑ การประเมินประสิทธิภาพและประสิทธิผลการปฏิบัติงานตามมาตรฐานตำแหน่ง องค์ประกอบที่ ๒ การประเมินการมีส่วนร่วมในการพัฒนาการศึกษา และองค์ประกอบที่ ๓ การประเมินการปฏิบัติตนในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ</p>
    <p style="padding-left:36pt">- <span class="b">สำหรับคะแนนองค์ประกอบที่ ๑</span> ให้นำมาจากแบบประเมินองค์ประกอบที่ ๑ โดยนำคะแนนจากสรุปคะแนนรวมแบบประเมินองค์ประกอบที่ ๑ การประเมินประสิทธิภาพและประสิทธิผลการปฏิบัติงานตามมาตรฐานตำแหน่ง และให้แนบท้ายแบบสรุปฉบับนี้</p>
    <p style="padding-left:36pt">- <span class="b">สำหรับคะแนนองค์ประกอบที่ ๒</span> ให้นำมาจากแบบประเมินองค์ประกอบที่ ๒ โดยนำคะแนนจากระดับความสำเร็จการมีส่วนร่วม ในการพัฒนาการศึกษา และให้แนบท้ายแบบสรุปฉบับนี้</p>
    <p style="padding-left:36pt">- <span class="b">สำหรับคะแนนองค์ประกอบที่ ๓</span> ให้นำมาจากแบบประเมินองค์ประกอบที่ ๓ โดยนำคะแนนจากการประเมินการปฏิบัติตน ในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ และให้แนบท้ายแบบสรุปฉบับนี้</p>
    <p style="padding-left:12pt">ส่วนที่ ๓ : <span class="u">ผลการประเมิน</span> ผู้รับการประเมินลงนามรับรองการประเมินตนเอง และผู้บังคับบัญชาประเมินและลงความเห็นของการประเมิน</p>
    <p style="padding-left:12pt">ส่วนที่ ๔ : <span class="u">การรับทราบผลการประเมิน</span> ผู้บังคับบัญชาแจ้งผลการประเมินและผู้รับการประเมินลงนามรับทราบผลการประเมิน</p>
    <br>
</div>

{{-- ============================ หน้า ๒ : ส่วนที่ ๒–๓ ============================ --}}
<pagebreak />
<p class="pageno">- ๒ -</p>
<p class="b"><span class="u">ส่วนที่ ๒</span> : สรุปผลการประเมิน</p>
<br>
<table class="grid small">
    <tr><th>องค์ประกอบการประเมิน</th><th style="width:42pt">คะแนน<br>เต็ม</th><th style="width:62pt">คะแนน<br>ประเมินตนเอง</th><th style="width:80pt">คะแนนประเมิน<br>ของผู้บังคับบัญชา</th></tr>
    <tr><td><span class="b">องค์ประกอบที่ ๑</span> การประเมินประสิทธิภาพและประสิทธิผล<br><span style="padding-left:50pt">การปฏิบัติงานตามมาตรฐานตำแหน่ง</span></td><td class="c">๘๐</td><td class="c">{{ $v['c1_self'] }}</td><td class="c">{{ $v['c1_sup'] }}</td></tr>
    <tr><td><span class="b">องค์ประกอบที่ ๒</span> การประเมินการมีส่วนร่วมในการพัฒนาการศึกษา</td><td class="c">๑๐</td><td class="c">{{ $v['c2_self'] }}</td><td class="c">{{ $v['c2_sup'] }}</td></tr>
    <tr><td><span class="b">องค์ประกอบที่ ๓</span> การประเมินการปฏิบัติตนในการรักษาวินัยคุณธรรม<br><span style="padding-left:50pt">จริยธรรม และจรรยาบรรณวิชาชีพ</span></td><td class="c">๑๐</td><td class="c">{{ $v['c3_self'] }}</td><td class="c">{{ $v['c3_sup'] }}</td></tr>
    <tr><td class="c b">คะแนนรวม</td><td class="c b">๑๐๐</td><td class="c b">{{ $v['total_self'] }}</td><td class="c b">{{ $v['total_sup'] }}</td></tr>
</table>
<br>
<p class="b u">ส่วนที่ ๓ : ผลการประเมิน</p>
<p class="b indent">๓.๑ ผลการประเมินตนเอง</p>
<p class="indent2">ข้าพเจ้าขอรับรองว่าได้ประเมินตนเองตรงตามความเป็นจริง</p>
<br>{!! $spare >= 3 ? '<br>' : '' !!}
<table class="sign" style="margin-left:190pt">
    <tr><td>(ลงชื่อ){!! $blank(null, 45) !!} ผู้รับการประเมิน</td></tr>
    <tr><td style="padding-left:28pt">( <span class="fill">{{ $v['teacher_name'] }}</span> )</td></tr>
    <tr><td>ตำแหน่ง {!! $blank($v['position'], 45, 40) !!}</td></tr>
    <tr><td>วันที่ {!! $blank($v['self_sign_date'], 50, 25) !!}</td></tr>
</table>
<p class="b indent">๓.๒ ผลการประเมิน และความเห็นของผู้บังคับบัญชา</p>
<p class="indent2"><span class="b">๓.๒.๑ ผลการประเมิน</span> มี ๕ ระดับ ดังนี้</p>
<table style="margin-left:72pt; border-collapse:collapse">
@foreach ([['excellent', 'ดีเด่น', '(ร้อยละ ๙๐.๐๐ ขึ้นไป)'], ['very_good', 'ดีมาก', '(ร้อยละ ๘๐.๐๐ - ๘๙.๙๙)'], ['good', 'ดี', '(ร้อยละ ๗๐.๐๐ – ๗๙.๙๙)'], ['fair', 'พอใช้', '(ร้อยละ ๕๐.๐๐ – ๖๙.๙๙)'], ['improve', 'ปรับปรุง', '(ร้อยละ ๕๙.๙๙ ลงมา)']] as [$level, $label, $range])
    <tr><td style="width:75pt; padding:0">{!! $sym("cb_level_{$level}") !!} {{ $label }}</td><td style="padding:0">{{ $range }}</td></tr>
@endforeach
</table>
<p class="b indent2" style="margin-top:4pt">๓.๒.๒ ความเห็นของผู้บังคับบัญชา</p>
@php
    $commentRows = collect(preg_split('/\R/u', trim((string) $v['supervisor_comment'])))->filter(fn ($l) => trim($l) !== '')->values();
@endphp
@foreach (range(0, max(2, $commentRows->count() - 1)) as $i)
<p class="{{ $i === 0 ? 'indent2 ' : '' }}line">{{ $commentRows[$i] ?? '' }}&nbsp;</p>
@endforeach
{!! str_repeat('<br>', min(2, $spare)) !!}
<table class="sign" style="margin-left:200pt">
    <tr><td>(ลงชื่อ)@if ($signature)<img src="{{ $signature }}" class="signature">@else{!! $blank(null, 50) !!}@endif ผู้บังคับบัญชา</td></tr>
    <tr><td style="padding-left:28pt">( <span class="fill">{{ $v['evaluator_name'] }}</span> )</td></tr>
    <tr><td>ตำแหน่ง {!! $blank($v['evaluator_position'], 45, 10) !!}</td></tr>
    <tr><td>วันที่ {!! $blank($v['supervisor_sign_date'], 50, 25) !!}</td></tr>
</table>

{{-- ============================ หน้า ๓ : ส่วนที่ ๔ ============================ --}}
<pagebreak />
<p class="pageno">- ๓ -</p>
<p class="b"><span class="u">ส่วนที่ ๔</span> : การรับทราบผลการประเมิน</p>
<br>
<table class="grid">
    <tr><td style="height:250pt; padding:8pt 10pt">
        <p class="b">ผู้รับการประเมิน</p>
        <p style="padding-left:12pt">{!! $sym('cb_ack_teacher') !!} ได้รับทราบผลการประเมินและความเห็นของผู้บังคับบัญชาแล้ว</p>
        <br><br><br><br>
        <table class="sign" style="margin-left:200pt">
            <tr><td>(ลงชื่อ) {!! $blank(null, 45) !!} ผู้รับการประเมิน</td></tr>
            <tr><td>( <span class="fill">{{ $v['teacher_name'] }}</span> )</td></tr>
            <tr><td>ตำแหน่ง {!! $blank($v['position'], 45, 40) !!}</td></tr>
            <tr><td>วันที่ {!! $blank($v['ack_date'], 45, 25) !!}</td></tr>
        </table>
    </td></tr>
    <tr><td style="height:390pt; padding:8pt 10pt">
        <p class="b">ผู้ประเมิน</p>
        <p style="padding-left:12pt">{!! $sym('cb_ack_signed') !!} ได้แจ้งผลการประเมินและผู้รับการประเมินได้ลงนามรับทราบแล้ว</p>
        <p style="padding-left:12pt">{!! $sym('cb_ack_refused') !!} ได้แจ้งผลการประเมินเมื่อวันที่ {!! $blank($v['notified_date'], 60) !!} แล้ว</p>
        <p style="padding-left:30pt">แต่ผู้รับการประเมินไม่ลงนามรับทราบ</p>
        <br><br><br>
        <table class="sign" style="margin-left:210pt">
            <tr><td>(ลงชื่อ)@if ($signatureAck)<img src="{{ $signatureAck }}" class="signature">@else{!! $blank(null, 50) !!}@endif ผู้บังคับบัญชา</td></tr>
            <tr><td style="padding-left:28pt">( <span class="fill">{{ $v['evaluator_name'] }}</span> )</td></tr>
            <tr><td>ตำแหน่ง {!! $blank($v['evaluator_position'], 45, 10) !!}</td></tr>
            <tr><td>วันที่ {!! $blank($v['ack_supervisor_date'], 50, 25) !!}</td></tr>
            <tr><td>&nbsp;</td></tr>
            <tr><td>ลงชื่อ {!! $blank(null, 55) !!} พยาน</td></tr>
            <tr><td style="padding-left:28pt">( {!! $blank($v['witness_name'], 55, 30) !!} )</td></tr>
            <tr><td>ตำแหน่ง {!! $blank($v['witness_position'] ?: 'ครู', 45, 40) !!}</td></tr>
            <tr><td>วันที่ {!! $blank($v['witness_date'], 55, 25) !!}</td></tr>
        </table>
    </td></tr>
</table>

{{-- ====================== หน้า ๔–๗ : แบบประเมินองค์ประกอบที่ ๑ ====================== --}}
@php
    $componentHeader = function (string $number, string $title) use ($v, $sym) {
        return '<p class="title">แบบประเมินองค์ประกอบที่ '.$number.'</p>'
            .'<p class="title">'.e($title).'</p>'
            .'<p class="title">ตำแหน่งครู วิทยฐานะ'.e($v['academic_standing']).'</p>'
            .'<p class="title">(ทุกสังกัด)</p>'
            .'<p>ชื่อผู้รับการประเมิน <span class="fill">'.e($v['teacher_name']).'</span> ตำแหน่ง <span class="fill">ครู</span> สังกัด <span class="fill">'.e($v['school']).'</span></p>'
            .'<p>ชื่อผู้ประเมิน <span class="fill">'.e($v['evaluator_name']).'</span> ตำแหน่ง <span class="fill">'.e($v['evaluator_position']).'</span> สังกัด <span class="fill">สพม.เชียงราย</span></p>'
            .'<table><tr><td style="vertical-align:top">รอบการประเมิน&nbsp;</td><td>'.$sym('cb_period1').' ครั้งที่ ๑ ( '.e($v['period1_range']).' )<br>'
            .$sym('cb_period2').' ครั้งที่ ๒ ( '.e($v['period2_range']).' )</td></tr></table>';
    };
    $part1Head = '<tr><th rowspan="3" style="width:78pt">การปฏิบัติงาน</th><th rowspan="3">รายละเอียด</th><th colspan="5">ผลการประเมินตนเอง</th><th colspan="5">ผลการประเมินของ<br>ผู้บังคับบัญชา</th></tr>'
        .'<tr><th colspan="4">ระดับ</th><th rowspan="2" class="sc">คะแนน</th><th colspan="4">ระดับ</th><th rowspan="2" class="sc">คะแนน</th></tr>'
        .'<tr><th class="lv">๑</th><th class="lv">๒</th><th class="lv">๓</th><th class="lv">๔</th><th class="lv">๑</th><th class="lv">๒</th><th class="lv">๓</th><th class="lv">๔</th></tr>';
    $part1Row = function (string $code) use ($indicators, $v, $key, $t) {
        $k = $key($code);
        $html = '<tr><td style="padding-left:6pt">'.$t($code).' '.e($indicators[$code]['title']).'</td><td>'.e($indicators[$code]['description']).'</td>';
        foreach (['self', 'sup'] as $side) {
            foreach (range(1, 4) as $l) {
                $html .= '<td class="lv sym">'.e($v["c1_{$k}_{$side}_l{$l}"]).'</td>';
            }
            $html .= '<td class="sc">'.e($v["c1_{$k}_{$side}"]).'</td>';
        }

        return $html.'</tr>';
    };
    // config titles read "ด้านที่ 1 ด้าน…"; the form prints "๑. ด้าน…"
    $domainTitle = fn (int $d) => $t((string) ($d + 1)).'. '.preg_replace('/^ด้านที่\s*\d+\s*/u', '', $form['part1'][$d]['title']);
    $domainRow = fn (int $d) => '<tr><td colspan="12" class="shade b">'.e($domainTitle($d)).'</td></tr>';
@endphp

<pagebreak />
{!! $componentHeader('๑', 'การประเมินประสิทธิภาพและประสิทธิผลการปฏิบัติงานตามมาตรฐานตำแหน่ง') !!}
<p class="b" style="font-size:13pt">ตอนที่ ๑ : ระดับความสำเร็จในการพัฒนางานตามมาตรฐานตำแหน่ง (๖๐ คะแนน)</p>
<div class="small">
<p class="indent"><span class="b u">คำชี้แจง</span> การประเมินองค์ประกอบที่ ๑ ตอนที่ ๑ คะแนนรวม ๖๐ คะแนน มีด้วยกัน ๓ ด้าน ๑๕ ตัวชี้วัด ได้แก่ ด้านที่ ๑ ด้านการจัดการเรียนรู้ ๘ ตัวชี้วัด ด้านที่ ๒ ด้านการส่งเสริมและสนับสนุนการจัดการเรียนรู้ ๔ ตัวชี้วัด และด้านที่ ๓ ด้านการพัฒนาตนเองและพัฒนาวิชาชีพ ๓ ตัวชี้วัด โดยมีระดับการประเมินและเกณฑ์การให้คะแนน ดังนี้</p>
<p class="indent b u">เกณฑ์การให้คะแนน</p>
<p class="indent">ให้ผู้รับการประเมิน ประเมินตนเอง และให้ผู้บังคับบัญชาประเมิน โดยใช้เครื่องหมาย <span class="sym">✓</span> ในช่องระดับ และให้ใส่คะแนนในช่องคะแนน โดยกำหนดเกณฑ์การให้คะแนน ดังนี้</p>
<p class="indent2">๑) ระดับ ๑ หมายถึง ปฏิบัติได้ต่ำกว่าระดับการปฏิบัติที่คาดหวังมาก คิดเป็น ๑ คะแนน</p>
<p class="indent2">๒) ระดับ ๒ หมายถึง ปฏิบัติได้ต่ำกว่าระดับการปฏิบัติที่คาดหวัง คิดเป็น ๒ คะแนน</p>
<p class="indent2">๓) ระดับ ๓ หมายถึง ปฏิบัติได้ตามระดับการปฏิบัติที่คาดหวัง คิดเป็น ๓ คะแนน</p>
<p class="indent2">๔) ระดับ ๔ หมายถึง ปฏิบัติได้สูงกว่าระดับการปฏิบัติที่คาดหวัง คิดเป็น ๔ คะแนน</p>
<p class="indent">โดยให้นำคะแนนรวมมาเป็นคะแนนระดับความสำเร็จในการพัฒนางานตามมาตรฐานตำแหน่งที่มีฐานเป็นคะแนนเต็ม ๖๐ คะแนน</p>
</div>
<table class="grid dense">
    {!! $part1Head !!}
    {!! $domainRow(0) !!}
    @foreach (['1.1', '1.2', '1.3'] as $code) {!! $part1Row($code) !!} @endforeach
</table>

<pagebreak />
<p class="pageno">- ๒ -</p>
<table class="grid dense">
    {!! $part1Head !!}
    @foreach (['1.4', '1.5', '1.6', '1.7', '1.8'] as $code) {!! $part1Row($code) !!} @endforeach
    {!! $domainRow(1) !!}
    {!! $part1Row('2.1') !!}
</table>

<pagebreak />
<p class="pageno">- ๓ -</p>
<table class="grid dense">
    {!! $part1Head !!}
    @foreach (['2.2', '2.3', '2.4'] as $code) {!! $part1Row($code) !!} @endforeach
    <tr><td colspan="12" class="shade b c">{{ $domainTitle(2) }}</td></tr>
    @foreach (['3.1', '3.2', '3.3'] as $code) {!! $part1Row($code) !!} @endforeach
    <tr><td colspan="2" class="c b">คะแนนรวม</td><td colspan="4" class="shade"></td><td class="sc">{{ $v['c1p1_self_total'] }}</td><td colspan="4" class="shade"></td><td class="sc">{{ $v['c1p1_sup_total'] }}</td></tr>
</table>
<br>
<div style="font-size:14pt">
<p class="b">ตอนที่ ๒ : ระดับความสำเร็จในการพัฒนางานที่เสนอเป็นประเด็นท้าทายในการพัฒนาผลลัพธ์การเรียนรู้ของผู้เรียน (๒๐ คะแนน)</p>
<p class="indent"><span class="b u">คำชี้แจง</span> การประเมินองค์ประกอบที่ ๑ ตอนที่ ๒ คะแนนรวม ๒๐ คะแนน ซึ่งมีรายการประเมิน ๒ รายการ รายการละ ๑๐ คะแนน โดยมีระดับการประเมินและเกณฑ์การให้คะแนน ดังนี้</p>
<p class="indent b u">ระดับการประเมิน</p>
<p class="indent">ให้ผู้รับการประเมิน ประเมินตนเอง และให้ผู้บังคับบัญชาประเมิน โดยใช้เครื่องหมาย <span class="sym">✓</span> ในช่องคะแนน</p>
<p class="indent">๑) ระดับ ๑ หมายถึง ปฏิบัติได้ต่ำกว่าระดับการปฏิบัติที่คาดหวังมาก</p>
<p class="indent">๒) ระดับ ๒ หมายถึง ปฏิบัติได้ต่ำกว่าระดับการปฏิบัติที่คาดหวัง</p>
<p class="indent">๓) ระดับ ๓ หมายถึง ปฏิบัติได้ตามระดับการปฏิบัติที่คาดหวัง</p>
<p class="indent">๔) ระดับ ๔ หมายถึง ปฏิบัติได้สูงกว่าระดับการปฏิบัติที่คาดหวัง</p>
</div>

<pagebreak />
<p class="pageno">- ๔ -</p>
<div class="small">
<p class="indent b u">เกณฑ์การให้คะแนน</p>
<p class="indent">๑) การประเมินตอนที่ ๒ กำหนดให้มีเกณฑ์การให้คะแนนระดับคุณภาพ ๔ ระดับ คือ ระดับ ๔ ระดับ ๓ ระดับ ๒ และระดับ ๑ ในแต่ละระดับคุณภาพกำหนดค่าคะแนน ดังนี้</p>
</div>
<table class="grid small" style="width:230pt; margin-left:150pt">
    <tr><th>ระดับ</th><th>คะแนนเต็ม ๑๐</th><th>คะแนนเต็ม ๒๐</th></tr>
    @foreach ([['๔', '๑๐.๐๐', '๒๐.๐๐'], ['๓', '๗.๕๐', '๑๕.๐๐'], ['๒', '๕.๐๐', '๑๐.๐๐'], ['๑', '๒.๕๐', '๕.๐๐']] as [$l, $ten, $twenty])
        <tr><td class="c">{{ $l }}</td><td class="c">{{ $ten }}</td><td class="c">{{ $twenty }}</td></tr>
    @endforeach
</table>
<p class="indent small" style="margin-top:6pt">๒) ให้นำคะแนนรวมแปลงเป็นคะแนนระดับความสำเร็จในการพัฒนางานที่เสนอเป็นประเด็นท้าทายในการพัฒนาผลลัพธ์การเรียนรู้ของผู้เรียนที่มีฐานเป็นคะแนนเต็ม ๒๐ คะแนน ดังนี้</p>
<table class="grid small" style="width:220pt; margin-left:165pt"><tr><td class="c">คะแนนประเมิน = <span class="u">คะแนนรวม x ๒๐</span><br><span style="padding-left:60pt">๔๐</span></td></tr></table>
<br>
<table class="grid dense">
    <tr><th rowspan="3">รายการประเมิน</th><th colspan="5">ผลการประเมินตนเอง</th><th colspan="5">ผลการประเมินของ<br>ผู้บังคับบัญชา</th></tr>
    <tr><th colspan="4">ระดับ</th><th rowspan="2" class="sc">คะแนน</th><th colspan="4">ระดับ</th><th rowspan="2" class="sc">คะแนน</th></tr>
    <tr><th class="lv">๑</th><th class="lv">๒</th><th class="lv">๓</th><th class="lv">๔</th><th class="lv">๑</th><th class="lv">๒</th><th class="lv">๓</th><th class="lv">๔</th></tr>
    @php
        $part2Row = function (string $item, string $label) use ($v, $form) {
            $html = '<tr><td>'.$label.'<br><span style="padding-left:14pt">'.e($form['part2'][$item]['description']).'</span></td>';
            foreach (['self', 'sup'] as $side) {
                foreach (range(1, 4) as $l) {
                    $html .= '<td class="lv sym">'.e($v["c1p2_{$item}_{$side}_l{$l}"]).'</td>';
                }
                $html .= '<td class="sc">'.e($v["c1p2_{$item}_{$side}"]).'</td>';
            }

            return $html.'</tr>';
        };
    @endphp
    <tr><td colspan="11" class="shade b">๑. วิธีดำเนินการ (๒๐ คะแนน)</td></tr>
    {!! $part2Row('method', '') !!}
    <tr><td colspan="11" class="shade b">๒. ผลลัพธ์การเรียนรู้ของผู้เรียนที่คาดหวัง (๒๐ คะแนน)</td></tr>
    {!! $part2Row('quantitative', '๒.๑ เชิงปริมาณ (๑๐ คะแนน)') !!}
    {!! $part2Row('qualitative', '๒.๒ เชิงคุณภาพ (๑๐ คะแนน)') !!}
    <tr><td class="c b">คะแนนรวม</td><td colspan="4" class="shade"></td><td class="sc">{{ $v['c1p2_self_raw'] }}</td><td colspan="4" class="shade"></td><td class="sc">{{ $v['c1p2_sup_raw'] }}</td></tr>
    <tr><td class="b">แปลงคะแนนรวมเป็นคะแนนระดับความสำเร็จในการพัฒนางานที่เสนอเป็นประเด็นท้าทายในการพัฒนาผลลัพธ์การเรียนรู้ของผู้เรียนที่มีฐานเป็นคะแนนเต็ม ๒๐ คะแนน (โดยนำคะแนนรวมที่ได้มาคูณกับ ๒๐ แล้วหารด้วย ๔๐)</td><td colspan="4" class="shade"></td><td class="sc">{{ $v['c1p2_self_total'] }}</td><td colspan="4" class="shade"></td><td class="sc">{{ $v['c1p2_sup_total'] }}</td></tr>
</table>
<br>
<p class="b">สรุปคะแนนรวมแบบประเมินองค์ประกอบที่ ๑</p>
<p class="b">การประเมินประสิทธิภาพและประสิทธิผลการปฏิบัติงานตามมาตรฐานตำแหน่ง</p>
<table class="grid small">
    <tr><th>รายการประเมิน</th><th style="width:50pt">คะแนน<br>เต็ม</th><th style="width:80pt">คะแนนประเมิน<br>ตนเอง</th><th style="width:95pt">คะแนนประเมิน<br>ของผู้บังคับบัญชา</th></tr>
    <tr><td><span class="b">ตอนที่ ๑</span> ระดับความสำเร็จในการพัฒนางานตามมาตรฐานตำแหน่ง</td><td class="c">๖๐</td><td class="c">{{ $v['c1p1_self_sum'] }}</td><td class="c">{{ $v['c1p1_sup_sum'] }}</td></tr>
    <tr><td><span class="b">ตอนที่ ๒</span> ระดับความสำเร็จในการพัฒนางานที่เสนอเป็นประเด็นท้าทาย<br><span style="padding-left:40pt">ในการพัฒนาผลลัพธ์การเรียนรู้ของผู้เรียน</span></td><td class="c">๒๐</td><td class="c">{{ $v['c1p2_self_sum'] }}</td><td class="c">{{ $v['c1p2_sup_sum'] }}</td></tr>
    <tr><td class="c b">คะแนนรวม</td><td class="c b">๘๐</td><td class="c b">{{ $v['c1_self_sum'] }}</td><td class="c b">{{ $v['c1_sup_sum'] }}</td></tr>
</table>
<p class="c" style="margin-top:14pt">*****************************************</p>

{{-- ====================== หน้า ๘ : แบบประเมินองค์ประกอบที่ ๒ ====================== --}}
<pagebreak />
{!! $componentHeader('๒', 'การประเมินการมีส่วนร่วมในการพัฒนาการศึกษา') !!}
<div style="font-size:14pt">
<p class="b">ระดับความสำเร็จการมีส่วนร่วมในการพัฒนาการศึกษา (๑๐ คะแนน)</p>
<p class="indent"><span class="b u">คำชี้แจง</span> การประเมินระดับความสำเร็จการมีส่วนร่วมในการพัฒนาการศึกษา คะแนนรวม ๑๐ คะแนน โดยพิจารณาจากปริมาณงานที่ได้รับมอบหมายจากผู้บังคับบัญชาแล้วเสร็จ โดยมีระดับการประเมินและเกณฑ์การให้คะแนน ดังนี้</p>
<p class="indent b u">ระดับการประเมิน</p>
<p class="indent">ให้ผู้รับการประเมินและผู้บังคับบัญชาประเมินตามรายการประเมินตามสภาพการปฏิบัติงานจริงของผู้รับการประเมิน โดยใช้เครื่องหมาย <span class="sym">✓</span> ในช่องระดับการประเมิน และคำนวณตามเกณฑ์การประเมิน ดังนี้</p>
<p class="indent2">๑) ระดับ ๑ หมายถึง ปฏิบัติงานที่ผู้บังคับบัญชามอบหมายแล้วเสร็จ ร้อยละ ๑๙.๙๙ ลงมา</p>
<p class="indent2">๒) ระดับ ๒ หมายถึง ปฏิบัติงานที่ผู้บังคับบัญชามอบหมายแล้วเสร็จ ร้อยละ ๒๐.๐๐ - ๓๙.๙๙</p>
<p class="indent2">๓) ระดับ ๓ หมายถึง ปฏิบัติงานที่ผู้บังคับบัญชามอบหมายแล้วเสร็จ ร้อยละ ๔๐.๐๐ – ๕๙.๙๙</p>
<p class="indent2">๔) ระดับ ๔ หมายถึง ปฏิบัติงานที่ผู้บังคับบัญชามอบหมายแล้วเสร็จ ร้อยละ ๖๐.๐๐ – ๗๙.๙๙</p>
<p class="indent2">๕) ระดับ ๕ หมายถึง ปฏิบัติงานที่ผู้บังคับบัญชามอบหมายแล้วเสร็จ ร้อยละ ๘๐.๐๐ ขึ้นไป</p>
<p class="indent b u">เกณฑ์การให้คะแนน</p>
<p class="indent">ให้นำคะแนนรวมแปลงเป็นคะแนนประเมินการมีส่วนร่วมในการพัฒนาการศึกษาที่มีฐานเป็นคะแนนเต็ม ๑๐ คะแนน โดยกำหนดเกณฑ์การให้คะแนน ดังนี้</p>
</div>
<br>
<table class="grid" style="width:220pt; margin-left:165pt; font-size:14pt"><tr><td class="c">คะแนนที่ได้ = ระดับการประเมิน x ค่าน้ำหนัก</td></tr></table>
<br>
<table class="grid dense">
    <tr><th rowspan="2">รายการประเมิน</th><th colspan="5">ระดับการประเมิน (ก)</th><th rowspan="2" style="width:40pt">ค่า<br>น้ำหนัก<br>(ข)</th><th rowspan="2" style="width:40pt">คะแนน<br>ที่ได้<br>(ก X ข)</th><th colspan="5">ระดับการประเมิน (ก)</th><th rowspan="2" style="width:40pt">ค่า<br>น้ำหนัก<br>(ข)</th><th rowspan="2" style="width:40pt">คะแนน<br>ที่ได้<br>(ก X ข)</th></tr>
    <tr>@foreach (['self', 'sup'] as $side) @foreach (range(1, 5) as $l)<th>{{ $t((string) $l) }}</th>@endforeach @endforeach</tr>
    <tr><td class="b" style="height:40pt">ความสำเร็จของงานที่ได้รับมอบหมายจากผู้บังคับบัญชา</td>
        @foreach (['self', 'sup'] as $side)
            @foreach (range(1, 5) as $l)<td class="lv sym">{{ $v["c2_{$side}_l{$l}"] }}</td>@endforeach
            <td class="sc">๒</td><td class="sc">{{ $v["c2_{$side}"] }}</td>
        @endforeach
    </tr>
    <tr><td class="c b">คะแนนรวม</td><td colspan="6" class="shade"></td><td class="sc">{{ $v['c2_self_total'] }}</td><td colspan="6" class="shade"></td><td class="sc">{{ $v['c2_sup_total'] }}</td></tr>
</table>
<p class="c">****************************</p>

{{-- ====================== หน้า ๙ : แบบประเมินองค์ประกอบที่ ๓ ====================== --}}
<pagebreak />
{!! $componentHeader('๓', 'การประเมินการปฏิบัติตนในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ') !!}
<div style="font-size:14pt">
<p class="b">การประเมินการปฏิบัติตนในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ (๑๐ คะแนน)</p>
<p class="indent"><span class="b u">คำชี้แจง</span> การประเมินการปฏิบัติตนในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ มีรายการประเมิน ๑๐ รายการ โดยพิจารณาจากพฤติกรรมในการปฏิบัติตนในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพ โดยมีเกณฑ์การให้คะแนน ดังนี้</p>
<p class="indent2">๑) คะแนน ๑ หมายถึง ปฏิบัติได้ต่ำกว่าระดับที่คาดหวังมาก</p>
<p class="indent2">๒) คะแนน ๒ หมายถึง ปฏิบัติได้ต่ำกว่าระดับที่คาดหวัง</p>
<p class="indent2">๓) คะแนน ๓ หมายถึง ปฏิบัติได้ตามระดับที่คาดหวัง</p>
<p class="indent2">๔) คะแนน ๔ หมายถึง ปฏิบัติได้สูงกว่าระดับที่คาดหวัง</p>
<p class="indent">โดยให้นำคะแนนรวมแปลงเป็นคะแนนประเมินการปฏิบัติตนในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพที่มีฐานเป็นคะแนนเต็ม ๑๐ คะแนน โดยกำหนดเกณฑ์การให้คะแนน ดังนี้</p>
</div>
<br>
<table class="grid" style="width:180pt; margin-left:185pt; font-size:14pt"><tr><td class="c">คะแนนประเมิน = <span class="u">คะแนนรวม</span><br><span style="padding-left:70pt">๔</span></td></tr></table>
<br>
<table class="grid dense">
    <tr><th rowspan="3" style="width:18pt">ที่</th><th rowspan="3">รายการประเมิน</th><th colspan="4">ผลการประเมิน<br>ตนเอง</th><th colspan="4">ผลการประเมิน<br>ของผู้บังคับบัญชา</th></tr>
    <tr><th colspan="4">คะแนน</th><th colspan="4">คะแนน</th></tr>
    <tr>@foreach (['self', 'sup'] as $side) @foreach (range(1, 4) as $l)<th>{{ $t((string) $l) }}</th>@endforeach @endforeach</tr>
    @foreach ($form['c3'] as $no => $item)
        <tr><td class="c">{{ $t((string) $no) }}</td><td>{{ $item }}</td>
            @foreach (['self', 'sup'] as $side) @foreach (range(1, 4) as $l)<td class="lv sym">{{ $v["c3_{$no}_{$side}_l{$l}"] }}</td>@endforeach @endforeach
        </tr>
    @endforeach
    <tr><td colspan="2" class="c b">คะแนนรวม</td><td colspan="4" class="c">{{ $v['c3_self_raw'] }}</td><td colspan="4" class="c">{{ $v['c3_sup_raw'] }}</td></tr>
    <tr><td colspan="2" class="b">แปลงคะแนนรวมเป็นคะแนนการประเมินการปฏิบัติตนในการรักษาวินัย คุณธรรม จริยธรรม และจรรยาบรรณวิชาชีพที่มีฐานคะแนนเต็มเป็น ๑๐ คะแนน (โดยนำคะแนนรวมหารด้วย ๔)</td><td colspan="4" class="c">{{ $v['c3_self_total'] }}</td><td colspan="4" class="c">{{ $v['c3_sup_total'] }}</td></tr>
</table>
<p class="c" style="margin-top:14pt">**************************</p>

</body>
</html>
