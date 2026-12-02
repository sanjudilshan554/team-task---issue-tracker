<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\StoreProjectRequest;
use App\Models\Project;
use Illuminate\Http\JsonResponse;
use Illuminate\Http\Request;

class ProjectController extends Controller
{
    /**
     * GET /api/projects
     * List only the projects the logged-in user belongs to.
     */
    public function index(Request $request): JsonResponse
    {
        $projects = $request->user()
            ->projects()
            // Member names for the avatar stack on the dashboard cards.
            ->with('members:id,name')
            // tasks_count, done_tasks_count (progress bar) and members_count.
            ->withCount([
                'tasks',
                'tasks as done_tasks_count' => fn ($query) => $query->where('status', 'done'),
                'members',
            ])
            ->latest()
            ->get();

        return response()->json($projects);
    }

    /**
     * POST /api/projects
     */
    public function store(StoreProjectRequest $request): JsonResponse
    {
        $project = Project::create([
            'title' => $request->title,
            'description' => $request->description,
            'owner_id' => $request->user()->id,
        ]);

        // The creator automatically becomes a member of the project. create recode in the project_members table
        $project->members()->attach($request->user()->id);

        return response()->json($project, 201);
    }

    /**
     * GET /api/projects/{project}
     * Show one project with its members and tasks.
     */
    public function show(Request $request, Project $project): JsonResponse
    {
        if (! $project->hasMember($request->user())) {
            abort(403, 'You are not a member of this project.');
        }

        $project->load(['owner', 'members', 'tasks.assignee']);

        return response()->json($project);
    }
}
