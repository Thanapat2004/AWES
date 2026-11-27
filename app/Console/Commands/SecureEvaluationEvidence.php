<?php

namespace App\Console\Commands;

use Illuminate\Console\Command;
use Illuminate\Support\Facades\Storage;
use Throwable;

class SecureEvaluationEvidence extends Command
{
    protected $signature = 'evidence:secure {--apply : Copy legacy public evidence to private storage and delete the public copies after verification}';

    protected $description = 'Move legacy evaluation evidence from the public disk to private storage';

    public function handle(): int
    {
        $targetDisk = (string) config('evaluation_forms.evidence.disk', 'local');

        if ($targetDisk === 'public') {
            $this->error('The evaluation evidence disk must be private before migration.');

            return self::FAILURE;
        }

        $public = Storage::disk('public');
        $private = Storage::disk($targetDisk);
        $files = array_values(array_filter(
            $public->allFiles('evidence'),
            fn (string $path) => str_starts_with($path, 'evidence/')
                && ! str_contains($path, '..')
                && ! str_contains($path, '\\')
                && ! str_starts_with($path, '/'),
        ));

        if (! $this->option('apply')) {
            $this->warn("Dry run: found ".count($files).' legacy public evidence file(s). No files were changed.');
            $this->line('Review the count, then run `php artisan evidence:secure --apply` to migrate them.');

            return self::SUCCESS;
        }

        $moved = 0;
        $failed = 0;

        foreach ($files as $path) {
            $source = null;
            $target = null;
            $createdTarget = false;

            try {
                $source = $public->readStream($path);

                if (! is_resource($source)) {
                    throw new \RuntimeException('Could not read source file.');
                }

                $sourceHash = $this->checksum($source);

                if ($private->exists($path)) {
                    $target = $private->readStream($path);

                    if (! is_resource($target) || ! hash_equals($sourceHash, $this->checksum($target))) {
                        throw new \RuntimeException('A different private file already exists at the destination.');
                    }
                } else {
                    rewind($source);

                    if (! $private->put($path, $source)) {
                        throw new \RuntimeException('Could not copy the file to private storage.');
                    }

                    $createdTarget = true;
                    $target = $private->readStream($path);

                    if (! is_resource($target) || ! hash_equals($sourceHash, $this->checksum($target))) {
                        throw new \RuntimeException('The private copy did not pass checksum verification.');
                    }
                }

                if (! $public->delete($path) || $public->exists($path)) {
                    throw new \RuntimeException('The verified private copy was made, but the public source could not be removed.');
                }

                $moved++;
            } catch (Throwable $exception) {
                if ($createdTarget) {
                    $private->delete($path);
                }

                $failed++;
                $this->error("Could not migrate {$path}: {$exception->getMessage()}");
            } finally {
                if (is_resource($source)) {
                    fclose($source);
                }

                if (is_resource($target)) {
                    fclose($target);
                }
            }
        }

        $this->info("Migrated {$moved} file(s); {$failed} failed.");

        return $failed === 0 ? self::SUCCESS : self::FAILURE;
    }

    /** @param resource $stream */
    private function checksum($stream): string
    {
        $context = hash_init('sha256');
        hash_update_stream($context, $stream);

        return hash_final($context);
    }
}
