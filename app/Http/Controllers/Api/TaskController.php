<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\StoreTaskRequest;
use App\Http\Requests\Api\UpdateTaskRequest;
use App\Models\Project;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class TaskController extends Controller
{
    /**
     * GET /api/my-tasks
     *
     * The tasks assigned to me, only from projects I'm a member of.
     */
    public function mine(Request $request): JsonResponse
    {
        $user = $request->user();

        // IDs of the projects I belong to.
        $projectIds = $user->projects()->pluck('projects.id');

        $tasks = Task::where('assigned_to', $user->id)
            ->whereIn('project_id', $projectIds)
            ->with('project:id,title')
            // Tasks with a due date first (soonest first), tasks without one last.
            ->orderByRaw('due_date IS NULL')
            ->orderBy('due_date')
            ->get();

        return response()->json($tasks);
    }

    /**
     * POST /api/projects/{project}/tasks
     */
    public function store(StoreTaskRequest $request, Project $project): JsonResponse
    {
        if (! $project->hasMember($request->user())) {
            abort(403, 'You are not a member of this project.');
        }

        $task = $project->tasks()->create([
            'title' => $request->title,
            'description' => $request->description,
            'status' => $request->status ?? 'todo',
            'due_date' => $request->due_date,
            'assigned_to' => $request->assigned_to,
        ]);

        return response()->json($task->load('assignee'), 201);
    }

    /**
     * PATCH /api/tasks/{task}
     */
    public function update(UpdateTaskRequest $request, Task $task): JsonResponse
    {
        if (! $task->project->hasMember($request->user())) {
            abort(403, 'You are not a member of this project.');
        }

        // validated() only contains the fields that passed validation. the data passed the validation of the UpdateTaskRequest rules. This allows partial updates of the task.
        $task->update($request->validated());

        return response()->json($task->load('assignee'));
    }

    /**
     * DELETE /api/tasks/{task}
     */
    public function destroy(Request $request, Task $task): JsonResponse
    {
        if (! $task->project->hasMember($request->user())) {
            abort(403, 'You are not a member of this project.');
        }

        $task->delete();

        return response()->json(['message' => 'Task deleted successfully.']);
    }
}
