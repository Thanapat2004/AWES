<?php

namespace App\Support;

use GdImage;
use Illuminate\Http\UploadedFile;
use RuntimeException;

/**
 * Re-encodes uploaded images to WebP with GD (no extra package). Re-encoding also drops EXIF / metadata
 * and anything hidden after the image data.
 */
class ImageProcessor
{
    /**
     * Centre-crop to a square and scale to $size × $size (avatars — docs/avatars.md: 160×160 WebP q55).
     */
    public static function squareWebp(UploadedFile|string $file, int $size = 160, int $quality = 55): string
    {
        $source = self::open($file);
        $side = min(imagesx($source), imagesy($source));
        $x = intdiv(imagesx($source) - $side, 2);
        $y = intdiv(imagesy($source) - $side, 2);

        $target = self::canvas($size, $size);
        imagecopyresampled($target, $source, 0, 0, $x, $y, $size, $size, $side, $side);

        return self::encode($target, $quality);
    }

    /**
     * Scale down so the longest side is at most $maxSide (never up).
     *
     * @return array{data: string, width: int, height: int}
     */
    public static function fitWebp(UploadedFile|string $file, int $maxSide, int $quality = 80): array
    {
        $source = self::open($file);
        [$width, $height] = [imagesx($source), imagesy($source)];
        $scale = min(1, $maxSide / max($width, $height));
        [$newWidth, $newHeight] = [max(1, (int) round($width * $scale)), max(1, (int) round($height * $scale))];

        $target = self::canvas($newWidth, $newHeight);
        imagecopyresampled($target, $source, 0, 0, 0, 0, $newWidth, $newHeight, $width, $height);

        return ['data' => self::encode($target, $quality), 'width' => $newWidth, 'height' => $newHeight];
    }

    private static function open(UploadedFile|string $file): GdImage
    {
        $bytes = (string) file_get_contents($file instanceof UploadedFile ? $file->getRealPath() : $file);
        $image = @imagecreatefromstring($bytes);

        if (! $image instanceof GdImage) {
            throw new RuntimeException(__('ไฟล์รูปภาพเสียหายหรือเป็นชนิดที่ไม่รองรับ'));
        }

        // phone photos are often stored sideways with an EXIF orientation flag
        if (function_exists('exif_read_data') && str_starts_with($bytes, "\xFF\xD8")) {
            $orientation = @exif_read_data('data://image/jpeg;base64,'.base64_encode($bytes))['Orientation'] ?? 1;
            $image = match ($orientation) {
                3 => imagerotate($image, 180, 0),
                6 => imagerotate($image, -90, 0),
                8 => imagerotate($image, 90, 0),
                default => $image,
            } ?: $image;
        }

        return $image;
    }

    private static function canvas(int $width, int $height): GdImage
    {
        $canvas = imagecreatetruecolor($width, $height);
        imagealphablending($canvas, false);
        imagesavealpha($canvas, true);
        imagefill($canvas, 0, 0, imagecolorallocatealpha($canvas, 0, 0, 0, 127));

        return $canvas;
    }

    private static function encode(GdImage $image, int $quality): string
    {
        ob_start();
        imagewebp($image, null, $quality);

        return (string) ob_get_clean();
    }
}
