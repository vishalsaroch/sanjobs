<!DOCTYPE html>
<html lang="en">
<head>
    <meta charset="UTF-8">
    <meta name="viewport" content="width=device-width, initial-scale=1.0">
    <title>Recruitment OS — Enterprise Staffing SaaS</title>
    @vite(['resources/css/app.css', 'resources/js/app.js'])
    @livewireStyles
</head>
<body class="bg-slate-50 text-slate-900 antialiased">
    <div class="flex min-h-screen">
        <aside class="w-64 border-r border-slate-200 bg-white p-5">
            <div class="text-lg font-bold tracking-tight text-slate-900">Recruitment OS</div>
            <p class="mt-1 text-xs text-slate-500">{{ auth()->user()?->company?->name }}</p>
            <nav class="mt-6 space-y-1 text-sm">
                @can('dashboard.view')
                    <a href="{{ route('dashboard') }}" class="block rounded-md px-3 py-2 font-medium text-slate-700 hover:bg-slate-100">Overview</a>
                @endcan
                @can('ats.view')
                    <a href="{{ route('ats.pipeline') }}" class="block rounded-md px-3 py-2 font-medium text-slate-700 hover:bg-slate-100">ATS Pipeline</a>
                @endcan
            </nav>
        </aside>
        <main class="flex-1 p-6">
            {{ $slot ?? '' }}
            @yield('content')
        </main>
    </div>
    @livewireScripts
</body>
</html>
