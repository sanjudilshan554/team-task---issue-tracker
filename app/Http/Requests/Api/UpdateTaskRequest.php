<?php

namespace App\Http\Requests\Api;

use App\Models\Task;
use Illuminate\Foundation\Http\FormRequest;
use Illuminate\Validation\Rule;

class UpdateTaskRequest extends FormRequest
{
    public function authorize(): bool
    {
        return true;
    }

    public function rules(): array
    {
        // The task comes from the URL: /api/tasks/{task}
        $task = $this->route('task');

        // "sometimes" means: only validate the field if it was sent.
        // This lets the client update just one field (e.g. only the status).
        return [
            'title' => ['sometimes', 'required', 'string', 'max:255'],
            'description' => ['sometimes', 'nullable', 'string'],
            'status' => ['sometimes', 'required', Rule::in(Task::STATUSES)],
            'due_date' => ['sometimes', 'nullable', 'date'],
            'assigned_to' => [
                'sometimes',
                'nullable',
                Rule::exists('project_user', 'user_id')->where('project_id', $task->project_id),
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
