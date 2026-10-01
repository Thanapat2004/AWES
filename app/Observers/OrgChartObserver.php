<?php

namespace App\Observers;

use App\Services\OrgChartService;

/**
 * Clears the cached org chart when a duty or a person changes (docs/org-chart.md §3).
 */
class OrgChartObserver
{
    public function saved(): void
    {
        OrgChartService::flush();
    }

    public function deleted(): void
    {
        OrgChartService::flush();
    }
}
