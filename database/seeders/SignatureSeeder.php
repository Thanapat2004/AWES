<?php

namespace Database\Seeders;

use App\Models\User;
use Illuminate\Database\Seeder;
use Illuminate\Support\Facades\Storage;

/**
 * ลายเซ็นจำลอง (ทดสอบระบบ) for the 5 executives — docs/evaluation-export.md §3.
 * The file goes to the private `local` disk; only users without a signature get it, so a real
 * signature uploaded later is never replaced. Must run after SupervisorSeeder.
 * Replace with signatures the executives upload and consent to before real use.
 */
class SignatureSeeder extends Seeder
{
    private const FILE = 'mock-director.png';

    /**
     * Run the database seeds.
     */
    public function run(): void
    {
        $path = 'signatures/'.self::FILE;
        Storage::disk('local')->put($path, (string) file_get_contents(database_path('seeders/data/signatures/'.self::FILE)));

        $set = User::whereHas('role', fn ($query) => $query->where('role_name', 'supervisor'))
            ->whereNull('signature_path')
            ->update(['signature_path' => $path]);

        $this->command?->info("ลายเซ็นจำลอง: ตั้งให้ผู้บริหาร {$set} คน");
    }
}
