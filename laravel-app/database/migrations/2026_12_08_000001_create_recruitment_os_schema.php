<?php

use Illuminate\Database\Migrations\Migration;
use Illuminate\Database\Schema\Blueprint;
use Illuminate\Support\Facades\Schema;

return new class extends Migration {
    public function up(): void
    {
        Schema::create('companies', function (Blueprint $table) {
            $table->id();
            $table->string('name');
            $table->string('slug')->unique();
            $table->string('domain')->nullable();
            $table->string('industry')->nullable();
            $table->string('location')->nullable();
            $table->string('gst_number', 32)->nullable();
            $table->enum('plan', ['Starter', 'Growth', 'Enterprise'])->default('Growth');
            $table->enum('status', ['Active', 'Trial', 'Suspended'])->default('Active');
            $table->unsignedInteger('mrr_usd')->default(0);
            $table->unsignedBigInteger('ai_token_limit')->default(600000);
            $table->unsignedBigInteger('ai_tokens_used')->default(0);
            $table->timestamps();
        });

        Schema::create('users', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->string('name');
            $table->string('email')->unique();
            $table->timestamp('email_verified_at')->nullable();
            $table->string('password');
            $table->string('department')->nullable();
            $table->string('branch')->nullable();
            $table->unsignedInteger('monthly_target_placements')->default(0);
            $table->enum('status', ['Active', 'Invited', 'Suspended'])->default('Active');
            $table->rememberToken();
            $table->timestamps();
            $table->index(['company_id', 'status']);
        });

        Schema::create('clients', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->string('client_name');
            $table->string('website')->nullable();
            $table->string('industry')->nullable();
            $table->string('company_size')->nullable();
            $table->string('location')->nullable();
            $table->string('contact_person');
            $table->string('email')->nullable();
            $table->string('phone')->nullable();
            $table->string('gst_number', 32)->nullable();
            $table->string('commercial_terms')->nullable();
            $table->string('stage')->default('New Lead');
            $table->unsignedBigInteger('estimated_annual_value_inr')->default(0);
            $table->foreignId('assigned_bdm_id')->nullable()->constrained('users')->nullOnDelete();
            $table->enum('agreement_status', ['Not Shared', 'Pending Review', 'Signed'])->default('Not Shared');
            $table->text('notes')->nullable();
            $table->timestamps();
            $table->index(['company_id', 'stage']);
        });

        Schema::create('job_requisitions', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->foreignId('client_id')->nullable()->constrained('clients')->nullOnDelete();
            $table->string('code')->index();
            $table->string('title');
            $table->string('department')->nullable();
            $table->enum('category', ['IT', 'Non-IT', 'BPO', 'Healthcare'])->default('IT');
            $table->enum('employment_type', ['FTE', 'Contract', 'C2C', 'C2H', 'Permanent', 'Temporary', 'Freelance'])->default('FTE');
            $table->enum('status', ['Draft', 'Pending Approval', 'Active', 'On Hold', 'Closed', 'Cancelled'])->default('Active');
            $table->string('experience_range')->nullable();
            $table->string('ctc_range')->nullable();
            $table->string('location')->nullable();
            $table->unsignedSmallInteger('positions')->default(1);
            $table->string('notice_period')->nullable();
            $table->json('mandatory_skills')->nullable();
            $table->json('optional_skills')->nullable();
            $table->longText('description')->nullable();
            $table->foreignId('assigned_recruiter_id')->nullable()->constrained('users')->nullOnDelete();
            $table->boolean('shared_with_vendors')->default(false);
            $table->enum('visibility', ['Internal', 'Vendors', 'Public'])->default('Public');
            $table->date('deadline')->nullable();
            $table->timestamps();
            $table->index(['company_id', 'status', 'visibility']);
        });

        Schema::create('candidates', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->string('full_name');
            $table->string('email')->index();
            $table->string('phone')->nullable();
            $table->string('location')->nullable();
            $table->string('current_role')->nullable();
            $table->string('current_company')->nullable();
            $table->decimal('total_experience_years', 4, 1)->default(0);
            $table->string('current_ctc')->nullable();
            $table->string('expected_ctc')->nullable();
            $table->string('notice_period')->nullable();
            $table->json('skills')->nullable();
            $table->string('education')->nullable();
            $table->string('source')->default('Recruiter');
            $table->foreignId('assigned_recruiter_id')->nullable()->constrained('users')->nullOnDelete();
            $table->text('summary')->nullable();
            $table->string('original_resume_path')->nullable();
            $table->longText('raw_resume_text')->nullable();
            $table->timestamps();
            $table->unique(['company_id', 'email']);
        });

        Schema::create('vendors', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('name');
            $table->enum('tier', ['Primary Vendor', 'Sub-vendor', 'Freelance Recruiter'])->default('Primary Vendor');
            $table->string('contact_name');
            $table->string('email');
            $table->decimal('commission_percent', 5, 2)->default(50.00);
            $table->boolean('gst_verified')->default(false);
            $table->boolean('agreement_signed')->default(false);
            $table->enum('status', ['Active', 'Onboarding', 'Suspended'])->default('Active');
            $table->timestamps();
            $table->index(['company_id', 'tier']);
        });

        Schema::create('applications', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->foreignId('job_requisition_id')->constrained('job_requisitions')->cascadeOnDelete();
            $table->foreignId('candidate_id')->constrained('candidates')->cascadeOnDelete();
            $table->foreignId('vendor_id')->nullable()->constrained('vendors')->nullOnDelete();
            $table->string('stage')->default('Application Received');
            $table->unsignedTinyInteger('ai_match_score')->default(0);
            $table->unsignedTinyInteger('skills_score')->default(0);
            $table->unsignedTinyInteger('experience_score')->default(0);
            $table->json('matching_skills')->nullable();
            $table->json('missing_skills')->nullable();
            $table->json('evidence_quotes')->nullable();
            $table->string('submitted_by')->nullable();
            $table->timestamps();
            $table->index(['company_id', 'stage']);
        });

        Schema::create('application_status_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->foreignId('application_id')->constrained('applications')->cascadeOnDelete();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('stage');
            $table->text('note')->nullable();
            $table->timestamps();
        });

        Schema::create('invoices', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->string('invoice_number')->unique();
            $table->enum('type', ['Client Invoice', 'Vendor Payout', 'Recruiter Commission']);
            $table->string('party_name');
            $table->string('job_title')->nullable();
            $table->string('candidate_name')->nullable();
            $table->unsignedBigInteger('base_amount_inr');
            $table->unsignedBigInteger('gst_amount_inr')->default(0);
            $table->unsignedBigInteger('total_amount_inr');
            $table->string('commission_rule_snapshot');
            $table->enum('status', ['Draft', 'Issued', 'Paid', 'Overdue', 'Pending'])->default('Issued');
            $table->date('due_date')->nullable();
            $table->timestamps();
            $table->index(['company_id', 'type', 'status']);
        });

        Schema::create('ai_usage_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->foreignId('user_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('operation');
            $table->string('model');
            $table->unsignedInteger('prompt_tokens')->default(0);
            $table->unsignedInteger('completion_tokens')->default(0);
            $table->decimal('estimated_cost_usd', 10, 6)->default(0);
            $table->timestamps();
        });

        Schema::create('audit_logs', function (Blueprint $table) {
            $table->id();
            $table->foreignId('company_id')->constrained('companies')->cascadeOnDelete();
            $table->foreignId('actor_id')->nullable()->constrained('users')->nullOnDelete();
            $table->string('actor_role');
            $table->string('action');
            $table->string('entity');
            $table->timestamps();
            $table->index(['company_id', 'created_at']);
        });
    }

    public function down(): void
    {
        Schema::dropIfExists('audit_logs');
        Schema::dropIfExists('ai_usage_logs');
        Schema::dropIfExists('invoices');
        Schema::dropIfExists('application_status_logs');
        Schema::dropIfExists('applications');
        Schema::dropIfExists('vendors');
        Schema::dropIfExists('candidates');
        Schema::dropIfExists('job_requisitions');
        Schema::dropIfExists('clients');
        Schema::dropIfExists('users');
        Schema::dropIfExists('companies');
    }
};
