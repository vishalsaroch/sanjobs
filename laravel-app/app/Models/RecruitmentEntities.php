<?php

namespace App\Models;

use App\Traits\BelongsToTenant;
use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\BelongsTo;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Client extends Model
{
    use BelongsToTenant;

    protected $fillable = [
        'company_id', 'client_name', 'website', 'industry', 'company_size',
        'location', 'contact_person', 'email', 'phone', 'gst_number',
        'commercial_terms', 'stage', 'estimated_annual_value_inr',
        'assigned_bdm_id', 'agreement_status', 'notes',
    ];

    public function jobs(): HasMany
    {
        return $this->hasMany(JobRequisition::class);
    }
}

class Candidate extends Model
{
    use BelongsToTenant;

    protected $fillable = [
        'company_id', 'full_name', 'email', 'phone', 'location',
        'current_role', 'current_company', 'total_experience_years',
        'current_ctc', 'expected_ctc', 'notice_period', 'skills',
        'education', 'source', 'assigned_recruiter_id', 'summary',
        'original_resume_path', 'raw_resume_text',
    ];

    protected function casts(): array
    {
        return [
            'skills' => 'array',
        ];
    }

    public function applications(): HasMany
    {
        return $this->hasMany(Application::class);
    }
}

class Application extends Model
{
    use BelongsToTenant;

    protected $fillable = [
        'company_id', 'job_requisition_id', 'candidate_id', 'vendor_id',
        'stage', 'ai_match_score', 'skills_score', 'experience_score',
        'matching_skills', 'missing_skills', 'evidence_quotes', 'submitted_by',
    ];

    protected function casts(): array
    {
        return [
            'matching_skills' => 'array',
            'missing_skills' => 'array',
            'evidence_quotes' => 'array',
        ];
    }

    public function jobRequisition(): BelongsTo
    {
        return $this->belongsTo(JobRequisition::class);
    }

    public function candidate(): BelongsTo
    {
        return $this->belongsTo(Candidate::class);
    }
}
