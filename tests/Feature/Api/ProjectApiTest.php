<?php

namespace Tests\Feature\Api;

use App\Models\Project;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class ProjectApiTest extends TestCase
{
    use RefreshDatabase;

    /**
     * Helper: create a project owned by $owner, with $owner as a member.
     */
    private function createProject(User $owner): Project
    {
        $project = Project::create([
            'title' => 'Test Project',
            'description' => 'Test description',
            'owner_id' => $owner->id,
        ]);
        $project->members()->attach($owner->id);

        return $project;
    }

    public function test_user_can_create_a_project()
    {
        $user = User::factory()->create();
        Sanctum::actingAs($user);

        $response = $this->postJson('/api/projects', [
            'title' => 'My Project',
            'description' => 'Something',
        ]);

        $response->assertCreated()->assertJsonPath('title', 'My Project');

        // The creator should be added as a member.
        $project = Project::first();
        $this->assertTrue($project->hasMember($user));
    }

    public function test_project_title_is_required()
    {
        Sanctum::actingAs(User::factory()->create());

        $this->postJson('/api/projects', [])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['title']);
    }

    public function test_user_only_sees_their_own_projects()
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $this->createProject($alice);
        $this->createProject($bob);

        Sanctum::actingAs($alice);

        $this->getJson('/api/projects')->assertOk()->assertJsonCount(1);
    }

    public function test_project_list_includes_task_and_member_counts()
    {
        $alice = User::factory()->create(['name' => 'Alice']);
        $bob = User::factory()->create(['name' => 'Bob']);
        $project = $this->createProject($alice);
        $project->members()->attach($bob->id);

        $project->tasks()->create(['title' => 'One', 'status' => 'done']);
        $project->tasks()->create(['title' => 'Two', 'status' => 'todo']);
        $project->tasks()->create(['title' => 'Three', 'status' => 'done']);

        Sanctum::actingAs($alice);

        $this->getJson('/api/projects')
            ->assertOk()
            ->assertJsonPath('0.tasks_count', 3)
            ->assertJsonPath('0.done_tasks_count', 2)
            ->assertJsonPath('0.members_count', 2)
            ->assertJsonCount(2, '0.members');
    }

    public function test_member_can_view_a_project()
    {
        $alice = User::factory()->create();
        $project = $this->createProject($alice);

        Sanctum::actingAs($alice);

        $this->getJson("/api/projects/{$project->id}")
            ->assertOk()
            ->assertJsonStructure(['id', 'title', 'owner', 'members', 'tasks']);
    }

    public function test_non_member_cannot_view_a_project()
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $project = $this->createProject($alice);

        Sanctum::actingAs($bob);

        $this->getJson("/api/projects/{$project->id}")->assertForbidden();
    }

    public function test_owner_can_add_a_member()
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $project = $this->createProject($alice);

        Sanctum::actingAs($alice);

        $this->postJson("/api/projects/{$project->id}/members", ['email' => $bob->email])
            ->assertCreated();

        $this->assertTrue($project->hasMember($bob));
    }

    public function test_non_owner_cannot_add_a_member()
    {
        $alice = User::factory()->create();
        $bob = User::factory()->create();
        $charlie = User::factory()->create();
        $project = $this->createProject($alice);
        $project->members()->attach($bob->id);

        Sanctum::actingAs($bob);

        $this->postJson("/api/projects/{$project->id}/members", ['email' => $charlie->email])
            ->assertForbidden();
    }
}
