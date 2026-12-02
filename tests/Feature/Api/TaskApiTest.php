<?php

namespace Tests\Feature\Api;

use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

/**
 * Security requirement from the brief:
 * "ensure users cannot modify/delete tasks in projects they don't belong to."
 */
class TaskApiTest extends TestCase
{
    use RefreshDatabase;

    private User $amal;

    private Project $project;

    private Task $task;

    /**
     * Kamal owns a project with one task. Amal is NOT a member.
     */
    protected function setUp(): void
    {
        parent::setUp();

        $kamal = User::factory()->create();
        $this->amal = User::factory()->create();

        $this->project = Project::create([
            'title' => 'Kamal Project',
            'owner_id' => $kamal->id,
        ]);
        $this->project->members()->attach($kamal->id);

        $this->task = $this->project->tasks()->create([
            'title' => 'First task',
            'status' => 'todo',
        ]);
    }

    public function test_non_member_cannot_create_a_task()
    {
        Sanctum::actingAs($this->amal);

        $this->postJson("/api/projects/{$this->project->id}/tasks", ['title' => 'Hack'])
            ->assertForbidden();

        // Still only the one task from setUp().
        $this->assertDatabaseCount('tasks', 1);
    }

    public function test_non_member_cannot_update_a_task()
    {
        Sanctum::actingAs($this->amal);

        $this->patchJson("/api/tasks/{$this->task->id}", ['status' => 'done'])
            ->assertForbidden();

        $this->assertEquals('todo', $this->task->fresh()->status);
    }

    public function test_non_member_cannot_delete_a_task()
    {
        Sanctum::actingAs($this->amal);

        $this->deleteJson("/api/tasks/{$this->task->id}")->assertForbidden();

        $this->assertDatabaseHas('tasks', ['id' => $this->task->id]);
    }
}
