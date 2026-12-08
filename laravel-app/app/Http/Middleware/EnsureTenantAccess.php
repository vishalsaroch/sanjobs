<?php

namespace App\Http\Middleware;

use Closure;
use Illuminate\Http\Request;
use Symfony\Component\HttpFoundation\Response;

class EnsureTenantAccess
{
    public function handle(Request $request, Closure $next): Response
    {
        $user = $request->user();
        if (! $user || ! $user->company_id) {
            abort(403, 'Tenant workspace assignment required.');
        }

        if ($user->company && $user->company->status === 'Suspended') {
            abort(403, 'Workspace subscription is currently suspended.');
        }

        return $next($request);
    }
}
