<?php

namespace Tests\Feature\Api;

use App\Models\Project;
use App\Models\Task;
use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Laravel\Sanctum\Sanctum;
use Tests\TestCase;

class TaskApiTest extends TestCase
{
    use RefreshDatabase;

    private User $alice;

    private User $bob;

    private Project $project;

    private Task $task;

    /**
     * Alice owns a project with one task. Bob is NOT a member.
     */
    protected function setUp(): void
    {
        parent::setUp();

        $this->alice = User::factory()->create();
        $this->bob = User::factory()->create();

        $this->project = Project::create([
            'title' => 'Alice Project',
            'owner_id' => $this->alice->id,
        ]);
        $this->project->members()->attach($this->alice->id);

        $this->task = $this->project->tasks()->create([
            'title' => 'First task',
            'status' => 'todo',
        ]);
    }

    public function test_member_can_create_a_task()
    {
        Sanctum::actingAs($this->alice);

        $response = $this->postJson("/api/projects/{$this->project->id}/tasks", [
            'title' => 'New task',
            'due_date' => '2026-12-31',
            'assigned_to' => $this->alice->id,
        ]);

        $response->assertCreated()
            ->assertJsonPath('title', 'New task')
            ->assertJsonPath('status', 'todo')
            ->assertJsonPath('due_date', '2026-12-31');
    }

    public function test_task_validation_errors()
    {
        Sanctum::actingAs($this->alice);

        $this->postJson("/api/projects/{$this->project->id}/tasks", [
            'status' => 'not-a-real-status',
            'due_date' => 'not-a-date',
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['title', 'status', 'due_date']);
    }

    public function test_task_cannot_be_assigned_to_a_non_member()
    {
        Sanctum::actingAs($this->alice);

        $this->postJson("/api/projects/{$this->project->id}/tasks", [
            'title' => 'New task',
            'assigned_to' => $this->bob->id,
        ])
            ->assertStatus(422)
            ->assertJsonValidationErrors(['assigned_to']);
    }

    public function test_non_member_cannot_create_a_task()
    {
        Sanctum::actingAs($this->bob);

        $this->postJson("/api/projects/{$this->project->id}/tasks", ['title' => 'Hack'])
            ->assertForbidden();
    }

    public function test_member_can_update_a_task()
    {
        Sanctum::actingAs($this->alice);

        $this->patchJson("/api/tasks/{$this->task->id}", ['status' => 'done'])
            ->assertOk()
            ->assertJsonPath('status', 'done');
    }

    public function test_non_member_cannot_update_a_task()
    {
        Sanctum::actingAs($this->bob);

        $this->patchJson("/api/tasks/{$this->task->id}", ['status' => 'done'])
            ->assertForbidden();

        $this->assertEquals('todo', $this->task->fresh()->status);
    }

    public function test_member_can_delete_a_task()
    {
        Sanctum::actingAs($this->alice);

        $this->deleteJson("/api/tasks/{$this->task->id}")->assertOk();

        $this->assertDatabaseMissing('tasks', ['id' => $this->task->id]);
    }

    public function test_non_member_cannot_delete_a_task()
    {
        Sanctum::actingAs($this->bob);

        $this->deleteJson("/api/tasks/{$this->task->id}")->assertForbidden();

        $this->assertDatabaseHas('tasks', ['id' => $this->task->id]);
    }
}
