<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Models\Task;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class DashboardController extends Controller
{
    /**
     * GET /api/dashboard
     *
     * Numbers for the dashboard overview. Everything is counted
     * only from the projects I'm a member of.
     */
    public function index(Request $request): JsonResponse
    {
        $user = $request->user();
        $today = now()->toDateString();

        // IDs of the projects I belong to.
        $projectIds = $user->projects()->pluck('projects.id');

        // How many tasks have each status, e.g. ['todo' => 5, 'done' => 3].
        $statusCounts = Task::whereIn('project_id', $projectIds)
            ->selectRaw('status, count(*) as total')
            ->groupBy('status')
            ->pluck('total', 'status');

        // Tasks that are not done and whose due date has passed.
        $overdueCount = Task::whereIn('project_id', $projectIds)
            ->where('status', '!=', 'done')
            ->where('due_date', '<', $today)
            ->count();

        // My own tasks that still need work.
        $myOpenCount = Task::whereIn('project_id', $projectIds)
            ->where('assigned_to', $user->id)
            ->where('status', '!=', 'done')
            ->count();

        // The next deadlines: open tasks with a due date, soonest first.
        // Overdue tasks have the earliest dates, so they come first.
        $deadlines = Task::whereIn('project_id', $projectIds)
            ->where('status', '!=', 'done')
            ->whereNotNull('due_date')
            ->with(['project:id,title', 'assignee:id,name'])
            ->orderBy('due_date')
            ->limit(6)
            ->get();

        return response()->json([
            'projects_count' => $projectIds->count(),
            'tasks' => [
                'todo' => $statusCounts['todo'] ?? 0,
                'in_progress' => $statusCounts['in_progress'] ?? 0,
                'done' => $statusCounts['done'] ?? 0,
                'overdue' => $overdueCount,
            ],
            'my_open_tasks' => $myOpenCount,
            'deadlines' => $deadlines,
        ]);
    }
}
