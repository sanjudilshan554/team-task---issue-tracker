<?php

namespace App\Http\Requests\Api;

use App\Models\Task;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class StoreTaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        // The project comes from the URL: /api/projects/{project}/tasks
        $project = $this->route('project');

        return [
            'title' => ['required', 'string', 'max:255'],
            'description' => ['nullable', 'string'],
            'status' => ['nullable', Rule::in(Task::STATUSES)],
            'due_date' => ['nullable', 'date'],
            // A task can only be assigned to a member of the same project.
            'assigned_to' => [
                'nullable',
                Rule::exists('project_user', 'user_id')->where('project_id', $project->id),
            ],
        ];
    }

    public function messages(): array
    {
        return [
            'assigned_to.exists' => 'The selected user is not a member of this project.',
        ];
    }
}
