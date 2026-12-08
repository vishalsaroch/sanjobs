<?php

use App\Http\Controllers\WorkspaceController;
use App\Http\Middleware\EnsureTenantAccess;
use App\Livewire\AtsPipelineBoard;
use App\Models\Company;
use App\Models\JobRequisition;
use Illuminate\Support\Facades\Route;

// Public Company Career Website
Route::get('/careers/{company:slug}', function (Company $company) {
    $jobs = JobRequisition::withoutGlobalScopes()
        ->where('company_id', $company->id)
        ->where('status', 'Active')
        ->where('visibility', 'Public')
        ->latest()
        ->get();

    return view('public.careers', compact('company', 'jobs'));
})->name('careers.public');

// Authenticated Multi-Tenant SaaS Workspace Routes
Route::middleware(['auth', 'verified', EnsureTenantAccess::class])->group(function () {
    Route::get('/dashboard', [WorkspaceController::class, 'index'])->name('dashboard');
    Route::post('/jobs', [WorkspaceController::class, 'storeJob'])
        ->middleware('permission:jobs.manage')
        ->name('jobs.store');
    Route::get('/ats/pipeline', AtsPipelineBoard::class)
        ->middleware('permission:ats.view')
        ->name('ats.pipeline');
});
