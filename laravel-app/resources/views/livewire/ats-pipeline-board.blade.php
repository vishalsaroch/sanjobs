<div class="space-y-6">
    <div class="border-b border-slate-200 pb-4">
        <h1 class="text-2xl font-semibold text-slate-900">ATS Application Pipeline</h1>
        <p class="text-sm text-slate-500">Livewire 3 Kanban board isolated by tenant company_id.</p>
    </div>

    <div class="grid grid-cols-1 gap-4 md:grid-cols-4">
        @foreach($stages as $stage)
            <div class="rounded-lg border border-slate-200 bg-white p-3">
                <div class="border-b border-slate-100 pb-2 text-xs font-semibold text-slate-700">{{ $stage }}</div>
                <div class="mt-3 space-y-2">
                    @foreach($applications->where('stage', $stage) as $app)
                        <div class="rounded border border-slate-200 bg-slate-50 p-3 text-xs">
                            <div class="font-semibold text-slate-900">{{ $app->candidate->full_name }}</div>
                            <div class="text-slate-500">{{ $app->jobRequisition->title }}</div>
                            <select wire:change="updateStage({{ $app->id }}, $event.target.value)" class="mt-2 w-full rounded border border-slate-200 bg-white px-2 py-1">
                                @foreach($stages as $opt)
                                    <option value="{{ $opt }}" @selected($app->stage === $opt)>{{ $opt }}</option>
                                @endforeach
                            </select>
                        </div>
                    @endforeach
                </div>
            </div>
        @endforeach
    </div>
</div>
