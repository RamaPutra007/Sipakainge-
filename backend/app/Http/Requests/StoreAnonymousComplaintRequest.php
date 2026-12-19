<?php

declare(strict_types=1);

namespace App\Http\Requests;

use App\Enums\ComplaintChannel;
use App\Enums\ComplaintUrgency;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreAnonymousComplaintRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    /**
     * @return array<string, array<int, mixed>>
     */
    public function rules(): array
    {
        return [
            'category_id' => ['required', 'integer', 'exists:complaint_categories,id'],
            'title' => ['required', 'string', 'min:5', 'max:200'],
            'description' => ['required', 'string', 'min:20', 'max:5000'],
            'urgency' => ['nullable', 'string', Rule::enum(ComplaintUrgency::class)],
            'channel' => ['nullable', 'string', Rule::enum(ComplaintChannel::class)],
            'latitude' => ['required', 'numeric', 'between:-90,90'],
            'longitude' => ['required', 'numeric', 'between:-180,180'],
            'address_text' => ['required', 'string', 'min:5', 'max:255'],
            'region_id' => ['nullable', 'integer', 'exists:regions,id'],
        ];
    }
}
