<?php

namespace Database\Seeders;

use App\Models\Role;
use App\Models\Teacher;
use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\DB;
use Illuminate\Support\Facades\Hash;
use Illuminate\Support\Str;

/**
 * ข้าราชการครู / ครูผู้ช่วย โรงเรียนพานพิทยาคม — source: docs/seed-teachers.md section 4.
 */
class TeacherSeeder extends Seeder
{
    /**
     * [prefix, first_name, last_name, position, academic_rank, academic_standing, department, email]
     *
     * @var list<array{string, string, string, string, ?string, ?string, ?string, string}>
     */
    private const TEACHERS = [
        ['น.ส.', 'มนฤทัย', 'สุจริต', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'คณิตศาสตร์', 'monruethai@phanphit.ac.th'],
        ['น.ส.', 'ฝนนภา', 'มหาแก้ว', 'ครู', 'คศ.1', null, 'คณิตศาสตร์', 'phonnapa@phanphit.ac.th'],
        ['นาย', 'สมพล', 'อัตถะเรือง', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'คณิตศาสตร์', 'sompon@phanphit.ac.th'],
        ['นาง', 'กัญญารัตน์', 'รักแม่', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'คณิตศาสตร์', 'kanyarat@phanphit.ac.th'],
        ['นาง', 'กานต์รวี', 'อัตถะเรือง', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'คณิตศาสตร์', 'sonthaya@phanphit.ac.th'],
        ['นาง', 'สุกัลยา', 'ปั้นแจ่ม', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'คณิตศาสตร์', 'sukanlaya@phanphit.ac.th'],
        ['นาง', 'จารวี', 'เธียรคุณนิธี', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'คณิตศาสตร์', 'jarawee@phanphit.ac.th'],
        ['นาง', 'นิสิตา', 'มาทา', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'คณิตศาสตร์', 'nisita@phanphit.ac.th'],
        ['นาย', 'สิทธิพงษ์', 'เกตุเสนา', 'ครู', 'คศ.2', 'ชำนาญการ', 'คณิตศาสตร์', 'sitthipong.k@phanphit.ac.th'],
        ['นาย', 'ปฐมพงษ์', 'กันทะยศ', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'คณิตศาสตร์', 'pathompong@phanphit.ac.th'],
        ['นาง', 'ประภัสสร', 'เมืองมูล', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'คณิตศาสตร์', 'prapatsorn@phanphit.ac.th'],
        ['นาง', 'ปรัชณา', 'ยาวิชัย', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'คณิตศาสตร์', 'prachana@phanphit.ac.th'],
        ['นางสาว', 'นิชาภา', 'จันทร์คำอ้าย', 'ครู', 'คศ.2', 'ชำนาญการ', 'คณิตศาสตร์', 'nichapa@phanphit.ac.th'],
        ['นาย', 'วสันต์', 'ขันทบัว', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'วิทยาศาสตร์', 'wasan@phanphit.ac.th'],
        ['น.ส.', 'อรอนงค์', 'สุริภา', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'วิทยาศาสตร์', 'onanong@phanphit.ac.th'],
        ['นาง', 'สินิทธ์', 'วงศ์ธิดาธร', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'วิทยาศาสตร์', 'sinit@phanphit.ac.th'],
        ['นาง', 'อรัญญา', 'มงคลสิน', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'วิทยาศาสตร์', 'arunya@phanphit.ac.th'],
        ['นางสาว', 'กรทิตา', 'สุขมามอญ', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'วิทยาศาสตร์', 'kornthita@phanphit.ac.th'],
        ['นาง', 'ธนัชชา', 'ขันทบัว', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'วิทยาศาสตร์', 'thanadcha@phanphit.ac.th'],
        ['นางสาว', 'วิไลลักษณ์', 'ใจวงค์', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'วิทยาศาสตร์', 'wilailak@phanphit.ac.th'],
        ['นาง', 'อัญคณาพร', 'สัญญา', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'วิทยาศาสตร์', 'angkanaporn@phanphit.ac.th'],
        ['นาย', 'วิทยา', 'มาทา', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'วิทยาศาสตร์', 'wittaya@phanphit.ac.th'],
        ['นางสาว', 'ตรีชฎา', 'ประวัง', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'วิทยาศาสตร์', 'treechada@phanphit.ac.th'],
        ['นาย', 'กฤษดา', 'คำมาบุตร', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'วิทยาศาสตร์', 'krisda@phanphit.ac.th'],
        ['นาง', 'สุมาลี', 'นันตา', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'วิทยาศาสตร์', 'sumalee@phanphit.ac.th'],
        ['นางสาว', 'วราพร', 'เขื่อนแก้ว', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'วิทยาศาสตร์', 'waraporn@phanphit.ac.th'],
        ['นาง', 'เปรมกมล', 'ใจตรง', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'วิทยาศาสตร์', 'pramkamon@phanphit.ac.th'],
        ['นาย', 'ศุภโชค', 'แสงทอง', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'เทคโนโลยี', 'suppachok@phanphit.ac.th'],
        ['นาง', 'พัชรกันย์', 'กุลประภัสสร์', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'เทคโนโลยี', 'patcharakan@phanphit.ac.th'],
        ['นาย', 'ปกรณ์กฤช', 'กันทะเลิศ', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'เทคโนโลยี', 'pakornkrit@phanphit.ac.th'],
        ['นางสาว', 'วราภรณ์', 'แผงผล', 'ครูผู้ช่วย', null, null, 'เทคโนโลยี', 'waraporn.pa@phanphit.ac.th'],
        ['นาย', 'ศิวกร', 'กานันตา', 'ครู', 'คศ.2', 'ชำนาญการ', 'เทคโนโลยี', 'sivakorn@phanphit.ac.th'],
        ['นาย', 'สัจจา', 'ทะนันใจ', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'เทคโนโลยี', 'sajja@phanphit.ac.th'],
        ['นาย', 'จิรภัทร', 'ตาบัง', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'เทคโนโลยี', 'jiraphat@phanphit.ac.th'],
        ['นาง', 'ชลทิชา', 'ชัยชนะ', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'ภาษาต่างประเทศ', 'chonthichar@phanphit.ac.th'],
        ['นางสาว', 'อภิญญา', 'กันจินะ', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'ภาษาต่างประเทศ', 'aphinya@phanphit.ac.th'],
        ['นาง', 'กิ่งกมล', 'ดอกเกี๋ยง', 'ครู', 'คศ.2', 'ชำนาญการ', 'ภาษาต่างประเทศ', 'kingkamol@phanphit.ac.th'],
        ['นางสาว', 'ภัททกา', 'ท้าวคำหล่อ', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'ภาษาต่างประเทศ', 'phatthaka@phanphit.ac.th'],
        ['นางสาว', 'สิริยากร', 'พุทธโสโภคิน', 'ครู', 'คศ.2', 'ชำนาญการ', 'ภาษาต่างประเทศ', 'siriyakorn@phanphit.ac.th'],
        ['นางสาว', 'ดารุณี', 'อินชุม', 'ครู', 'คศ.2', 'ชำนาญการ', 'ภาษาต่างประเทศ', 'darunee.in@phanphit.ac.th'],
        ['นางสาว', 'จิตติยา', 'ศรีประเสริฐ', 'ครู', 'คศ.2', 'ชำนาญการ', 'ภาษาต่างประเทศ', 'jittiya@phanphit.ac.th'],
        ['นาง', 'จิราภัค', 'แก้วร่วมวงศ์', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'ภาษาต่างประเทศ', 'jirapak@phanphit.ac.th'],
        ['นาย', 'ศราวุธ', 'น้ำสา', 'ครู', 'คศ.2', 'ชำนาญการ', 'ภาษาต่างประเทศ', 'sarawut@phanphit.ac.th'],
        ['นาง', 'จิรานุช', 'บุญคง', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'ภาษาต่างประเทศ', 'jiranut@phanphit.ac.th'],
        ['นางสาว', 'พัชชาภรณ์', 'สุวรรณอาสน์', 'ครู', 'คศ.2', 'ชำนาญการ', 'ภาษาต่างประเทศ', 'phatchaporn@phanphit.ac.th'],
        ['น.ส.', 'ปิติมา', 'บูรณ์เจริญ', 'ครู', 'คศ.1', null, 'ภาษาต่างประเทศ', 'pitima@phanphit.ac.th'],
        ['นางสาว', 'ชนากานต์', 'ทาก๋อง', 'ครู', 'คศ.1', null, 'ภาษาต่างประเทศ', 'chanakarn@phanphit.ac.th'],
        ['นาง', 'บุศรินทร์', 'ธรรมากาศ', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'ภาษาไทย', 'busarin@phanphit.ac.th'],
        ['นาง', 'มาลี', 'เจริญสุข', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'ภาษาไทย', 'malee@phanphit.ac.th'],
        ['นาง', 'โชติกา', 'มาลัย', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'ภาษาไทย', 'chotika@phanphit.ac.th'],
        ['นาง', 'พิสมัย', 'พัฒนากุล', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'ภาษาไทย', 'pissamai@phanphit.ac.th'],
        ['นาง', 'นิภาพร', 'ธรรมธิ', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'ภาษาไทย', 'nipaporn@phanphit.ac.th'],
        ['นาง', 'สุวรรณี', 'ใจซื่อ', 'ครู', 'คศ.2', 'ชำนาญการ', 'ภาษาไทย', 'suwannee@phanphit.ac.th'],
        ['นาง', 'พัชรพร', 'เตชะคณากรณ์', 'ครู', 'คศ.2', 'ชำนาญการ', 'ภาษาไทย', 'patcharapohn@phanphit.ac.th'],
        ['นาง', 'สิรัญกรณ์', 'บ่อเงิน', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'ภาษาไทย', 'sirunyakorn@phanphit.ac.th'],
        ['นาง', 'กัลยา', 'เตชะ', 'ครู', 'คศ.1', null, 'ภาษาไทย', 'kanlaya@phanphit.ac.th'],
        ['นาย', 'เมธัส', 'หน่อใหม่', 'ครูผู้ช่วย', null, null, 'ภาษาไทย', 'methus@phanphit.ac.th'],
        ['นาง', 'กนกพร', 'คณะโจทก์', 'ครู', 'คศ.2', 'ชำนาญการ', 'ภาษาไทย', 'kanokporn@phanphit.ac.th'],
        ['นาย', 'ศักดาวุฒิ', 'ดอกกลาง', 'ครู', 'คศ.2', 'ชำนาญการ', 'สังคมศึกษา ศาสนาและวัฒนธรรม', 'sakdawut@phanphit.ac.th'],
        ['นางสาว', 'เสาวภา', 'มณีมูล', 'ครู', 'คศ.2', 'ชำนาญการ', 'สังคมศึกษา ศาสนาและวัฒนธรรม', 'saowapa@phanphit.ac.th'],
        ['นางสาว', 'อุบลรัตน์', 'เมืองมูล', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'สังคมศึกษา ศาสนาและวัฒนธรรม', 'ubonrat@phanphit.ac.th'],
        ['นางสาว', 'เมวิกา', 'พุทธิมา', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'สังคมศึกษา ศาสนาและวัฒนธรรม', 'maveka@phanphit.ac.th'],
        ['นาง', 'วรรณนภัส', 'หาญชัยนิตยพันธ์', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'สังคมศึกษา ศาสนาและวัฒนธรรม', 'wannapat@phanphit.ac.th'],
        ['ว่าที่ ร.ต.', 'กฤตยชญ์', 'ต่อมใจ', 'ครู', 'คศ.2', 'ชำนาญการ', 'สังคมศึกษา ศาสนาและวัฒนธรรม', 'krittayod@phanphit.ac.th'],
        ['นาง', 'วิมล', 'สุวรรณา', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'สังคมศึกษา ศาสนาและวัฒนธรรม', 'wimol@phanphit.ac.th'],
        ['นางสาว', 'ณัชธดาภรณ์', 'ตื้อแก้ว', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'สังคมศึกษา ศาสนาและวัฒนธรรม', 'nuttadaporn@phanphit.ac.th'],
        ['นางสาว', 'จิราพร', 'วงศ์ชัย', 'ครู', 'คศ.2', 'ชำนาญการ', 'สังคมศึกษา ศาสนาและวัฒนธรรม', 'jiraporn@phanphit.ac.th'],
        ['นาย', 'พิษณุ', 'ปิงสมปาน', 'ครู', 'คศ.2', 'ชำนาญการ', 'สังคมศึกษา ศาสนาและวัฒนธรรม', 'phitsanu@phanphit.ac.th'],
        ['นางสาว', 'จุฑาทิพย์', 'ยะวัง', 'ครู', 'คศ.2', 'ชำนาญการ', 'สังคมศึกษา ศาสนาและวัฒนธรรม', 'jutathip@phanphit.ac.th'],
        ['นาง', 'ดรุณี', 'เตชะตา', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'การงานอาชีพ', 'darunee.te@phanphit.ac.th'],
        ['น.ส.', 'สุธิตา', 'หมดทุกข์', 'ครู', 'คศ.1', null, 'การงานอาชีพ', 'sutita@phanphit.ac.th'],
        ['นาย', 'กฤชตัชญ์', 'สุริยนต์', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'การงานอาชีพ', 'kittach@phanphit.ac.th'],
        ['นาย', 'กฤษฎางค์', 'สุขเกษม', 'ครู', 'คศ.1', null, 'การงานอาชีพ', 'kritsadang@phanphit.ac.th'],
        ['นาย', 'สายันต์', 'กันทะเดช', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'ศิลปศึกษาและดนตรี', 'sayun@phanphit.ac.th'],
        ['นาย', 'นิชวัฒน์', 'ยถาธนานุกุล', 'ครู', 'คศ.2', 'ชำนาญการ', 'ศิลปศึกษาและดนตรี', 'nichawat@phanphit.ac.th'],
        ['ว่าที่ ร.ต.หญิง', 'รัตติกา', 'อริยะมั่ง', 'ครู', 'คศ.1', null, 'กิจกรรมพัฒนาผู้เรียน', 'rattika@phanphit.ac.th'],
        ['นางสาว', 'จุฑาเกศ', 'เรืองอาจ', 'ครู', 'คศ.1', null, 'กิจกรรมพัฒนาผู้เรียน', 'jutakate@phanphit.ac.th'],
        ['นางสาว', 'พิสมัย', 'วังหมื่น', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'สุขศึกษาและพลศึกษา', 'pitsamai@phanphit.ac.th'],
        ['นาย', 'นนทพันธ์', 'ณ ลำปาง', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'สุขศึกษาและพลศึกษา', 'nontaphan@phanphit.ac.th'],
        ['นางสาว', 'ชมพูนุช', 'ทองน่วม', 'ครูผู้ช่วย', null, null, 'ศิลปศึกษาและดนตรี', 'chompunuch@phanphit.ac.th'],
        ['นาย', 'จิรายุ', 'ธรรมปัญโญ', 'ครูผู้ช่วย', null, null, 'ศิลปศึกษาและดนตรี', 'jirayu@phanphit.ac.th'],
        ['นาย', 'วัชรพงษ์', 'สมศักดิ์', 'ครู', 'คศ.3', 'ชำนาญการพิเศษ', 'ศิลปศึกษาและดนตรี', 'watcharapong@phanphit.ac.th'],
        ['นาง', 'ดวงเดือน', 'สมศักดิ์', 'ครู', 'คศ.2', 'ชำนาญการ', 'วิทยาศาสตร์', 'doungduean@phanphit.ac.th'],
        ['นาย', 'บดินทร์', 'กองเมือง', 'ครู', 'คศ.2', 'ชำนาญการ', 'สุขศึกษาและพลศึกษา', 'bodin@phanphit.ac.th'],
        ['นางสาว', 'ปาณิสรา', 'แสงจันทร์', 'ครู', 'คศ.2', 'ชำนาญการ', 'สังคมศึกษา ศาสนาและวัฒนธรรม', 'panisara@phanphit.ac.th'],
        ['นาย', 'กันต์พล', 'เชื้อเมืองพาน', 'ครู', 'คศ.1', null, 'การงานอาชีพ', 'kanpon@phanphit.ac.th'],
        ['นางสาว', 'จารุณี', 'ทายะ', 'ครู', 'คศ.1', null, 'กิจกรรมพัฒนาผู้เรียน', 'jarunee@phanphit.ac.th'],
    ];

    /**
     * หัวหน้ากลุ่มสาระ (docs/seed-teachers.md §5.1), by email.
     *
     * @var list<string>
     */
    private const DEPARTMENT_HEADS = [
        'busarin@phanphit.ac.th',
        'monruethai@phanphit.ac.th',
        'wasan@phanphit.ac.th',
        'suppachok@phanphit.ac.th',
        'sakdawut@phanphit.ac.th',
        'pitsamai@phanphit.ac.th',
        'sayun@phanphit.ac.th',
        'kittach@phanphit.ac.th',
        'chonthichar@phanphit.ac.th',
        'jutakate@phanphit.ac.th',
    ];

    /**
     * Teachers not seeded yet because they have no email (docs section 5).
     *
     * @var list<string>
     */
    private const MISSING_EMAIL = [
        'นางสาวนรีกานต์ ธนะสอน',
        'นางสาวสุพัตรา งามสะอาด',
        'นางจันจิรา วงค์จุมปู',
        'นายอุเทน บุญตัน',
        'นางสาวสุรัสวดี แก้วเมืองมา',
        'นายภานุเบศ ดอนชัย',
        'นางสาวปภาวี พิมพ์อุบล',
        'นางพิชญาภา วงศ์ไชย',
    ];

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $roleId = Role::where('role_name', 'teacher')->valueOrFail('id');
        $password = Hash::make(config('seeding.default_password'));
        $created = 0;

        DB::transaction(function () use ($roleId, $password, &$created) {
            foreach (self::TEACHERS as [$prefix, $firstName, $lastName, $position, $rank, $standing, $department, $email]) {
                $user = User::firstOrNew(['email' => $email]);
                $user->fill([
                    'name' => "{$prefix}{$firstName} {$lastName}",
                    'username' => Str::before($email, '@'),
                    'role_id' => $roleId,
                ]);

                // Never reset the password of an existing account.
                if (! $user->exists) {
                    $user->forceFill([
                        'password' => $password,
                        'must_change_password' => true,
                        'is_active' => true,
                        'email_verified_at' => now(),
                    ]);
                    $created++;
                }

                $user->save();

                $teacher = Teacher::firstOrNew(['user_id' => $user->id]);
                $teacher->fill([
                    'prefix' => $prefix,
                    'first_name' => $firstName,
                    'last_name' => $lastName,
                    'position' => $position,
                    'academic_rank' => $rank,
                    'academic_standing' => $standing,
                    'email' => $email,
                    'is_department_head' => in_array($email, self::DEPARTMENT_HEADS, true),
                ]);

                // Department is filled in later by admin — don't overwrite it with blanks.
                if ($department !== null) {
                    $teacher->department = $department;
                }

                $teacher->save();
            }
        });

        $this->command?->info(sprintf('Teachers: %d total, %d new accounts.', count(self::TEACHERS), $created));
        $this->command?->warn('ยังไม่มี email — ไม่ได้ seed ('.count(self::MISSING_EMAIL).' คน): '.implode(', ', self::MISSING_EMAIL));
    }
}
