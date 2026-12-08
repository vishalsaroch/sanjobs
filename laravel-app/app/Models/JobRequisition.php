<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class JobRequisition extends Model
{
    use BelongsToTenant;

    protected $fillable = [
        'company_id', 'client_id', 'code', 'title', 'department',
        'category', 'employment_type', 'status', 'experience_range',
        'ctc_range', 'location', 'positions', 'notice_period',
        'mandatory_skills', 'optional_skills', 'description',
        'assigned_recruiter_id', 'shared_with_vendors', 'visibility', 'deadline',
    ];

    protected function casts(): array
    {
        return [
            'mandatory_skills' => 'array',
            'optional_skills' => 'array',
            'shared_with_vendors' => 'boolean',
            'deadline' => 'date',
        ];
    }

    public function client(): BelongsTo
    {
        return $this->belongsTo(Client::class);
    }

    public function applications(): HasMany
    {
        return $this->hasMany(Application::class);
    }
}
