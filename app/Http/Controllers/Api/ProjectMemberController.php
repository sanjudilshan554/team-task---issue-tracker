<?php

namespace App\Http\Controllers\Api;

use App\Http\Controllers\Controller;
use App\Http\Requests\Api\AddProjectMemberRequest;
use App\Models\Project;
use App\Models\User;
use Illuminate\Http\JsonResponse;

class ProjectMemberController extends Controller
{
    /**
     * POST /api/projects/{project}/members
     * Add an existing user to the project by email.
     */
    public function store(AddProjectMemberRequest $request, Project $project): JsonResponse
    {
        // Only the project owner can add new members.
        if ($project->owner_id !== $request->user()->id) {
            abort(403, 'Only the project owner can add members.');
        }

        $user = User::where('email', $request->email)->first();

        if ($project->hasMember($user)) {
            return response()->json([
                'message' => 'This user is already a member of the project.',
            ], 422);
        }

        $project->members()->attach($user->id);

        return response()->json($project->members()->get(), 201);
    }
}
