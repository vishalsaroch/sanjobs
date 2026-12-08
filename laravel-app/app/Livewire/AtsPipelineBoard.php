<?php

namespace App\Livewire;

use App\Models\Application;
use Illuminate\Support\Facades\DB;
use Livewire\Component;

class AtsPipelineBoard extends Component
{
    public array $stages = [
        'Application Received',
        'Screening',
        'Shortlisted',
        'Submitted to Client',
        'Interview',
        'Offer Released',
        'Joined',
    ];

    public function updateStage(int $applicationId, string $newStage): void
    {
        abort_unless(auth()->user()->can('ats.manage'), 403);

        DB::transaction(function () use ($applicationId, $newStage) {
            $application = Application::findOrFail($applicationId);
            $application->update(['stage' => $newStage]);

            DB::table('application_status_logs')->insert([
                'company_id' => auth()->user()->company_id,
                'application_id' => $application->id,
                'actor_id' => auth()->id(),
                'stage' => $newStage,
                'note' => "Moved to {$newStage}",
                'created_at' => now(),
                'updated_at' => now(),
            ]);
        });
    }

    public function render()
    {
        return view('livewire.ats-pipeline-board', [
            'applications' => Application::with(['candidate', 'jobRequisition'])->get(),
        ]);
    }
}
