<?php

namespace App\Models;

use Illuminate\Database\Eloquent\Model;
use Illuminate\Database\Eloquent\Relations\HasMany;

class Company extends Model
{
    protected $fillable = [
        'name', 'slug', 'domain', 'industry', 'location',
        'gst_number', 'plan', 'status', 'mrr_usd',
        'ai_token_limit', 'ai_tokens_used',
    ];

    public function users(): HasMany
    {
        return $this->hasMany(User::class);
    }

    public function jobRequisitions(): HasMany
    {
        return $this->hasMany(JobRequisition::class);
    }
}
