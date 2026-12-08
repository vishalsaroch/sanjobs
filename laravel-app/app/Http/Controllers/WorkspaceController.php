<?php

namespace App\Http\Controllers;

use App\Models\Application;
use App\Models\Client;
use App\Models\JobRequisition;
use Illuminate\Http\Request;
use Illuminate\Support\Facades\DB;

class WorkspaceController extends Controller
{
    public function index(Request $request)
    {
        $user = $request->user();

        if ($user->hasRole('Client')) {
            return view('portals.client', [
                'jobs' => JobRequisition::latest()->get(),
                'applications' => Application::with(['candidate', 'jobRequisition'])
                    ->whereIn('stage', ['Submitted to Client', 'Client Review', 'Interview', 'Selected', 'Offer Released', 'Joined'])
                    ->get(),
            ]);
        }

        if ($user->hasAnyRole(['Primary Vendor', 'Sub-vendor', 'Freelance Recruiter'])) {
            return view('portals.vendor', [
                'sharedJobs' => JobRequisition::where('shared_with_vendors', true)
                    ->where('status', 'Active')
                    ->get(),
            ]);
        }

        return view('dashboard.overview', [
            'activeJobsCount' => JobRequisition::where('status', 'Active')->count(),
            'clientsCount' => Client::count(),
            'applicationsCount' => Application::count(),
        ]);
    }

    public function storeJob(Request $request)
    {
        $this->authorize('jobs.manage');

        $validated = $request->validate([
            'title' => 'required|string|max:255',
            'client_id' => 'nullable|exists:clients,id',
            'category' => 'required|in:IT,Non-IT,BPO,Healthcare',
            'employment_type' => 'required|in:FTE,Contract,C2C,C2H,Permanent,Temporary,Freelance',
            'location' => 'required|string|max:120',
            'positions' => 'required|integer|min:1',
        ]);

        DB::transaction(function () use ($validated, $request) {
            JobRequisition::create([
                ...$validated,
                'code' => 'REQ-' . now()->format('Y') . '-' . random_int(100, 999),
                'assigned_recruiter_id' => $request->user()->id,
                'status' => 'Active',
                'visibility' => 'Public',
            ]);
        });

        return back()->with('status', 'Job requisition published.');
    }
}
