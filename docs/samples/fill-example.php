<?php
require 'vendor/autoload.php';
use PhpOffice\PhpWord\TemplateProcessor;
$t = new TemplateProcessor('template.docx');
$CHK='☑'; $BOX='☐';
$fmt = fn($n) => number_format($n, 2);
$v = [
 'academic_standing'=>'ครูชำนาญการพิเศษ','period1_range'=>'๑ ตุลาคม ๒๕๖๘ - ๓๑ มีนาคม ๒๕๖๙','period2_range'=>'๑ เมษายน ๒๕๖๙ - ๓๐ กันยายน ๒๕๖๙',
 'cb_period1'=>$BOX,'cb_period2'=>$CHK,'teacher_name'=>'นายจิรภัทร  ตาบัง','position'=>'ครู','salary'=>'39,020','school'=>'โรงเรียนพานพิทยาคม',
 'affiliation'=>'สำนักงานเขตพื้นที่การศึกษามัธยมศึกษาเชียงราย','grade_levels'=>'ม.4, ม.5, ม.6',
 'subjects'=>'ไมโครคอนโทรลเลอร์ รหัส ว32287, กระบวนการเทคโนโลยี 1 ว31291, เสริมทักษะปฏิบัติการวิทย์ คณิต เทคโนโลยี ว31289','teaching_hours'=>'19',
 'leave_total_days'=>'0','sick_times'=>'0','sick_days'=>'0','personal_times'=>'0','personal_days'=>'0','other_leave_type'=>'-','other_times'=>'0','other_days'=>'0',
 'self_sign_date'=>'15 กันยายน 2569','evaluator_name'=>'นายไกร   ธรรมากาศ','evaluator_position'=>'ผู้อำนวยการโรงเรียนพานพิทยาคม',
 'supervisor_comment'=>'ปฏิบัติงานได้ดีเยี่ยม มีความรับผิดชอบสูง เป็นแบบอย่างที่ดีในการใช้เทคโนโลยีพัฒนาผู้เรียน','supervisor_sign_date'=>'25 กันยายน 2569',
 'ack_date'=>'26 กันยายน 2569','notified_date'=>'','ack_supervisor_date'=>'26 กันยายน 2569','witness_name'=>'','witness_position'=>'','witness_date'=>'',
 'cb_ack_teacher'=>$CHK,'cb_ack_signed'=>$CHK,'cb_ack_refused'=>$BOX,
];
// levels (self, sup) for 15 indicators
$codes=['1_1','1_2','1_3','1_4','1_5','1_6','1_7','1_8','2_1','2_2','2_3','2_4','3_1','3_2','3_3'];
$self=[4,4,3,4,4,3,4,3,4,3,4,4,4,4,4]; $sup=[4,4,4,4,3,3,4,4,4,3,4,4,4,4,4];
foreach($codes as $i=>$c){ foreach([1,2,3,4] as $l){ $v["c1_{$c}_self_l$l"]=$self[$i]==$l?'✓':''; $v["c1_{$c}_sup_l$l"]=$sup[$i]==$l?'✓':''; }
  $v["c1_{$c}_self"]=$self[$i]; $v["c1_{$c}_sup"]=$sup[$i]; }
$p1s=array_sum($self); $p1p=array_sum($sup); $v['c1p1_self_total']=$p1s; $v['c1p1_sup_total']=$p1p;
$full=['method'=>20,'quantitative'=>10,'qualitative'=>10]; $s2=['method'=>4,'quantitative'=>3,'qualitative'=>4]; $p2=['method'=>4,'quantitative'=>4,'qualitative'=>4];
$rs=0;$rp=0; foreach($full as $k=>$f){ foreach([1,2,3,4] as $l){ $v["c1p2_{$k}_self_l$l"]=$s2[$k]==$l?'✓':''; $v["c1p2_{$k}_sup_l$l"]=$p2[$k]==$l?'✓':''; }
  $a=$f*$s2[$k]/4; $b=$f*$p2[$k]/4; $rs+=$a; $rp+=$b; $v["c1p2_{$k}_self"]=$fmt($a); $v["c1p2_{$k}_sup"]=$fmt($b); }
$c1p2s=$rs*20/40; $c1p2p=$rp*20/40;
$v+=['c1p2_self_raw'=>$fmt($rs),'c1p2_sup_raw'=>$fmt($rp),'c1p2_self_total'=>$fmt($c1p2s),'c1p2_sup_total'=>$fmt($c1p2p),
 'c1p1_self_sum'=>$fmt($p1s),'c1p1_sup_sum'=>$fmt($p1p),'c1p2_self_sum'=>$fmt($c1p2s),'c1p2_sup_sum'=>$fmt($c1p2p),'c1_self_sum'=>$fmt($p1s+$c1p2s),'c1_sup_sum'=>$fmt($p1p+$c1p2p)];
$c2s=5;$c2p=5; foreach([1,2,3,4,5] as $l){ $v["c2_self_l$l"]=$c2s==$l?'✓':''; $v["c2_sup_l$l"]=$c2p==$l?'✓':''; }
$v+=['c2_self'=>$fmt($c2s*2),'c2_sup'=>$fmt($c2p*2),'c2_self_total'=>$fmt($c2s*2),'c2_sup_total'=>$fmt($c2p*2)];
$c3s=[4,4,4,4,4,4,4,4,4,4];$c3p=[4,4,4,4,4,4,4,4,4,4];
foreach(range(1,10) as $n){ foreach([1,2,3,4] as $l){ $v["c3_{$n}_self_l$l"]=$c3s[$n-1]==$l?'✓':''; $v["c3_{$n}_sup_l$l"]=$c3p[$n-1]==$l?'✓':''; } }
$v+=['c3_self_raw'=>array_sum($c3s),'c3_sup_raw'=>array_sum($c3p),'c3_self_total'=>$fmt(array_sum($c3s)/4),'c3_sup_total'=>$fmt(array_sum($c3p)/4)];
$tot_s=$p1s+$c1p2s+$c2s*2+array_sum($c3s)/4; $tot_p=$p1p+$c1p2p+$c2p*2+array_sum($c3p)/4;
$v+=['c1_self'=>$fmt($p1s+$c1p2s),'c1_sup'=>$fmt($p1p+$c1p2p),'c2_self'=>$v['c2_self'],'c2_sup'=>$v['c2_sup'],'c3_self'=>$v['c3_self_total'],'c3_sup'=>$v['c3_sup_total'],'total_self'=>$fmt($tot_s),'total_sup'=>$fmt($tot_p)];
$lv = $tot_p>=90?'excellent':($tot_p>=80?'very_good':($tot_p>=70?'good':($tot_p>=60?'fair':'improve')));
foreach(['excellent','very_good','good','fair','improve'] as $k) $v["cb_level_$k"]=$k===$lv?$CHK:$BOX;
foreach($v as $k=>$x) $t->setValue($k,(string)$x);
foreach(['evaluator_signature','evaluator_signature_ack'] as $k) $t->setImageValue($k,['path'=>'signature_mock.png','width'=>110,'height'=>37,'ratio'=>true]);
$left=$t->getVariables(); echo "unfilled: ".json_encode(array_values(array_unique($left)),JSON_UNESCAPED_UNICODE)."\n";
echo "total self $tot_s sup $tot_p level $lv\n";
$t->saveAs('sample_filled.docx');
