<?php

namespace App\Services\Admin;

use App\Models\Announcement;
use App\Models\AnnouncementAttachment;
use App\Support\ImageProcessor;
use Illuminate\Http\UploadedFile;
use Illuminate\Support\Facades\Storage;
use Illuminate\Support\Str;
use Illuminate\Validation\ValidationException;

/**
 * Files of announcements on the private `local` disk (docs/admin.md §6.2). The type is decided by the
 * extension *and* the real mime type of the content; images are re-encoded to WebP (drops EXIF) with a thumb.
 */
class AnnouncementFiles
{
    public function store(Announcement $announcement, UploadedFile $file): AnnouncementAttachment
    {
        $config = config('admin.announcements');
        $extension = Str::lower($file->getClientOriginalExtension());
        // sniffed from the bytes — never the client's Content-Type or the extension
        $mime = (string) (new \finfo(FILEINFO_MIME_TYPE))->file($file->getRealPath());
        $kind = $this->kindOf($extension, $mime);

        if ($kind === null) {
            throw ValidationException::withMessages(['file' => __('ไม่รองรับไฟล์ชนิดนี้ (หรือเนื้อหาไฟล์ไม่ตรงกับนามสกุลไฟล์)')]);
        }

        if ($file->getSize() > $config['types'][$kind]['max_kb'] * 1024) {
            throw ValidationException::withMessages(['file' => __('ไฟล์มีขนาดเกิน :size MB', ['size' => $config['types'][$kind]['max_kb'] / 1024])]);
        }

        $existing = $announcement->attachments()->get(['id', 'size']);

        if ($existing->count() >= $config['max_files']) {
            throw ValidationException::withMessages(['file' => __('แนบได้ไม่เกิน :max ไฟล์ต่อประกาศ', ['max' => $config['max_files']])]);
        }

        if ($existing->sum('size') + $file->getSize() > $config['max_total_kb'] * 1024) {
            throw ValidationException::withMessages(['file' => __('ขนาดไฟล์แนบรวมเกิน :size MB ต่อประกาศ', ['size' => $config['max_total_kb'] / 1024])]);
        }

        $dir = "announcements/{$announcement->id}";
        $uuid = (string) Str::uuid();
        $disk = Storage::disk('local');
        $attributes = [
            'disk' => 'local',
            'original_name' => Str::limit($file->getClientOriginalName(), 250, ''),
            'kind' => $kind,
            'sort_order' => min(255, (int) $announcement->attachments()->max('sort_order') + 1),
            'is_cover' => $kind === 'image' && ! $announcement->attachments()->where('is_cover', true)->exists(),
        ];

        if ($kind === 'image') {
            try {
                $image = ImageProcessor::fitWebp($file, $config['image_max_side'], $config['webp_quality']);
                $thumb = ImageProcessor::fitWebp($file, $config['thumb_side'], 70);
            } catch (\RuntimeException $e) {
                throw ValidationException::withMessages(['file' => $e->getMessage()]);
            }

            $disk->put($path = "{$dir}/{$uuid}.webp", $image['data']);
            $disk->put($thumbPath = "{$dir}/{$uuid}_thumb.webp", $thumb['data']);
            $attributes += [
                'path' => $path, 'thumb_path' => $thumbPath, 'mime' => 'image/webp', 'size' => strlen($image['data']),
                'width' => $image['width'], 'height' => $image['height'],
            ];
            $attributes['original_name'] = Str::beforeLast($attributes['original_name'], '.').'.webp';
        } else {
            $path = $disk->putFileAs($dir, $file, "{$uuid}.{$extension}");
            $attributes += ['path' => $path, 'mime' => $mime, 'size' => $file->getSize()];
        }

        return $announcement->attachments()->create($attributes);
    }

    public function delete(AnnouncementAttachment $attachment): void
    {
        Storage::disk($attachment->disk)->delete(array_filter([$attachment->path, $attachment->thumb_path]));
        $wasCover = $attachment->is_cover;
        $announcement = $attachment->announcement;
        $attachment->delete();

        if ($wasCover && $announcement) {
            $announcement->attachments()->where('kind', 'image')->orderBy('sort_order')->first()?->update(['is_cover' => true]);
        }
    }

    /**
     * @param  list<int>  $ids  new order
     */
    public function reorder(Announcement $announcement, array $ids, ?int $coverId): void
    {
        foreach (array_values($ids) as $i => $id) {
            $announcement->attachments()->whereKey($id)->update(['sort_order' => min(255, $i)]);
        }

        if ($coverId !== null) {
            $announcement->attachments()->update(['is_cover' => false]);
            $announcement->attachments()->whereKey($coverId)->where('kind', 'image')->update(['is_cover' => true]);
        }
    }

    /** Remove the files of an announcement that is deleted for good. */
    public function purge(Announcement $announcement): void
    {
        Storage::disk('local')->deleteDirectory("announcements/{$announcement->id}");
        $announcement->attachments()->delete();
    }

    private function kindOf(string $extension, string $mime): ?string
    {
        foreach (config('admin.announcements.types') as $kind => $type) {
            if (in_array($extension, $type['extensions'], true) && in_array($mime, $type['mimes'], true)) {
                return $kind;
            }
        }

        return null;
    }
}
