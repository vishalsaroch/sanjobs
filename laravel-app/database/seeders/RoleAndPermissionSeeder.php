<?php

namespace Database\Seeders;

use Illuminate\Database\Seeder;
use Spatie\Permission\Models\Permission;
use Spatie\Permission\Models\Role;

class RoleAndPermissionSeeder extends Seeder
{
    public function run(): void
    {
        $permissions = [
            'dashboard.view',
            'crm.view',
            'crm.manage',
            'jobs.view',
            'jobs.manage',
            'ai.use',
            'ats.view',
            'ats.manage',
            'vendors.view',
            'vendors.manage',
            'finance.view',
            'finance.manage',
            'comms.view',
            'comms.manage',
            'client_portal.view',
            'client_portal.act',
            'vendor_portal.view',
            'vendor_portal.submit',
            'candidate_portal.view',
            'admin.tenants',
            'users.manage',
        ];

        foreach ($permissions as $permission) {
            Permission::firstOrCreate(['name' => $permission]);
        }

        $matrix = [
            'Super Admin' => $permissions,
            'Company Owner' => array_diff($permissions, ['admin.tenants', 'candidate_portal.view']),
            'Company Admin' => array_diff($permissions, ['admin.tenants', 'candidate_portal.view']),
            'HR Manager' => ['dashboard.view', 'jobs.view', 'jobs.manage', 'ai.use', 'ats.view', 'ats.manage', 'comms.view', 'comms.manage', 'users.manage'],
            'BDM' => ['dashboard.view', 'crm.view', 'crm.manage', 'jobs.view', 'comms.view', 'comms.manage'],
            'Account Manager' => ['dashboard.view', 'crm.view', 'crm.manage', 'jobs.view', 'jobs.manage', 'ats.view', 'comms.view'],
            'Recruitment Manager' => ['dashboard.view', 'jobs.view', 'jobs.manage', 'ai.use', 'ats.view', 'ats.manage', 'vendors.view', 'vendors.manage', 'comms.view', 'comms.manage'],
            'Recruiter' => ['dashboard.view', 'jobs.view', 'ai.use', 'ats.view', 'ats.manage', 'comms.view', 'comms.manage'],
            'Finance Manager' => ['dashboard.view', 'vendors.view', 'finance.view', 'finance.manage'],
            'Client' => ['client_portal.view', 'client_portal.act', 'jobs.view', 'jobs.manage'],
            'Primary Vendor' => ['vendor_portal.view', 'vendor_portal.submit', 'jobs.view'],
            'Sub-vendor' => ['vendor_portal.view', 'vendor_portal.submit', 'jobs.view'],
            'Freelance Recruiter' => ['vendor_portal.view', 'vendor_portal.submit', 'jobs.view'],
            'Candidate' => ['candidate_portal.view'],
        ];

        foreach ($matrix as $roleName => $rolePermissions) {
            $role = Role::firstOrCreate(['name' => $roleName]);
            $role->syncPermissions($rolePermissions);
        }
    }
}
