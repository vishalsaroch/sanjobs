<?php

namespace App\Services;

use Illuminate\Support\Facades\Http;

class AiRecruitmentService
{
    public function parseJobDescription(string $rawText): array
    {
        return $this->callStructuredAi(
            'Extract structured job title, department, experienceRange, mandatorySkills, optionalSkills, location, ctcRange, employmentType, noticePeriod, and summary from the JD.',
            $rawText
        );
    }

    public function parseResume(string $rawText): array
    {
        return $this->callStructuredAi(
            'Extract candidate fullName, email, phone, location, currentRole, currentCompany, totalExperienceYears, technicalSkills, education, currentCtc, expectedCtc, noticePeriod, and summary without inventing data.',
            $rawText
        );
    }

    protected function callStructuredAi(string $systemPrompt, string $userContent): array
    {
        $apiKey = config('services.ai.key');
        $endpoint = config('services.ai.endpoint', 'https://api.openai.com/v1/chat/completions');
        $model = config('services.ai.model', 'gpt-4o-mini');

        $response = Http::withToken($apiKey)
            ->timeout(45)
            ->post($endpoint, [
                'model' => $model,
                'response_format' => ['type' => 'json_object'],
                'messages' => [
                    ['role' => 'system', 'content' => $systemPrompt],
                    ['role' => 'user', 'content' => $userContent],
                ],
            ]);

        $response->throw();
        $content = $response->json('choices.0.message.content', '{}');
        return json_decode($content, true) ?: [];
    }
}
