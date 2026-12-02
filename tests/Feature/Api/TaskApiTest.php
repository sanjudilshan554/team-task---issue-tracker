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

    private User $kamal;

    private User $amal;

    private Project $project;

    private Task $task;

    /**
     * Kamal owns a project with one task (assigned to Kamal). Amal is NOT a member.
     */
    protected function setUp(): void
    {
        parent::setUp();

        $this->kamal = User::factory()->create();
        $this->amal = User::factory()->create();

        $this->project = Project::create([
            'title' => 'Kamal Project',
            'owner_id' => $this->kamal->id,
        ]);
        $this->project->members()->attach($this->kamal->id);

        $this->task = $this->project->tasks()->create([
            'title' => 'First task',
            'status' => 'todo',
            'assigned_to' => $this->kamal->id,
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

    public function test_my_tasks_never_shows_other_peoples_tasks()
    {
        // Amal is not in Kamal's project, so she sees nothing.
        Sanctum::actingAs($this->amal);

        $this->getJson('/api/my-tasks')
            ->assertOk()
            ->assertJsonCount(0);

        // Kamal sees his own task, with the project name.
        Sanctum::actingAs($this->kamal);

        $this->getJson('/api/my-tasks')
            ->assertOk()
            ->assertJsonCount(1)
            ->assertJsonPath('0.title', 'First task')
            ->assertJsonPath('0.project.title', 'Kamal Project');
    }

    public function test_dashboard_only_counts_my_own_projects()
    {
        // Give the task a past due date, so it is overdue and in the deadlines list.
        $this->task->update(['due_date' => now()->subDay()]);

        // Amal is not in Kamal's project, so all her numbers are zero.
        Sanctum::actingAs($this->amal);

        $this->getJson('/api/dashboard')
            ->assertOk()
            ->assertJsonPath('projects_count', 0)
            ->assertJsonPath('tasks.todo', 0)
            ->assertJsonPath('tasks.overdue', 0)
            ->assertJsonCount(0, 'deadlines');

        // Kamal sees his project's task.
        Sanctum::actingAs($this->kamal);

        $this->getJson('/api/dashboard')
            ->assertOk()
            ->assertJsonPath('projects_count', 1)
            ->assertJsonPath('tasks.todo', 1)
            ->assertJsonPath('tasks.overdue', 1)
            ->assertJsonPath('my_open_tasks', 1)
            ->assertJsonPath('deadlines.0.title', 'First task');
    }
}
