<?php

namespace Database\Seeders;

use App\Models\Project;
use App\Models\User;
use Illuminate\Database\Seeder;

class DatabaseSeeder extends Seeder
{
    /**
     * Seed the application's database.
     *
     * Test users (password for all: "password"):
     *  - kamal@example.com
     *  - amal@example.com
     *  - nimali@example.com
     */
    public function run(): void
    {
        $kamal = User::factory()->create([
            'name' => 'Kamal Perera',
            'email' => 'kamal@example.com',
            'password' => 'password',
        ]);

        $amal = User::factory()->create([
            'name' => 'Amal Silva',
            'email' => 'amal@example.com',
            'password' => 'password',
        ]);

        $nimali = User::factory()->create([
            'name' => 'Nimali Fernando',
            'email' => 'nimali@example.com',
            'password' => 'password',
        ]);

        // Project 1: owned by Kamal, Amal and Nimali are also members.
        $tourism = Project::create([
            'title' => 'Ceylon Tours Website',
            'description' => 'Booking website for a tour company in Kandy.',
            'owner_id' => $kamal->id,
        ]);
        $tourism->members()->attach([$kamal->id, $amal->id, $nimali->id]);

        // Add some tasks to the tourism project.
        $tourism->tasks()->create([
            'title' => 'Design the home page',
            'description' => 'Add photos of Sigiriya, Ella and the Temple of the Tooth.',
            'status' => 'done',
            'due_date' => now()->subDays(2),
            'assigned_to' => $nimali->id,
        ]);

        $tourism->tasks()->create([
            'title' => 'Build the tour booking form',
            'description' => 'Form with date, number of people and pickup location.',
            'status' => 'in_progress',
            'due_date' => now()->addDays(3),
            'assigned_to' => $amal->id,
        ]);

        $tourism->tasks()->create([
            'title' => 'Add Sinhala and Tamil language support',
            'description' => 'Translate the main pages into Sinhala and Tamil.',
            'status' => 'todo',
            'due_date' => now()->addWeek(),
            'assigned_to' => null,
        ]);

        // Project 2: owned by Amal, only Amal is a member.
        $tea = Project::create([
            'title' => 'Tea Estate Stock System',
            'description' => 'Track daily tea leaf collection for an estate in Nuwara Eliya.',
            'owner_id' => $amal->id,
        ]);
        $tea->members()->attach($amal->id);

        $tea->tasks()->create([
            'title' => 'Create daily collection report',
            'description' => 'Show kilograms collected per worker each day.',
            'status' => 'todo',
            'due_date' => now()->addDays(5),
            'assigned_to' => $amal->id,
        ]);

        $tea->tasks()->create([
            'title' => 'Fix login issue on estate office PC',
            'description' => 'Users get logged out after a few minutes.',
            'status' => 'in_progress',
            'due_date' => now()->addDays(1),
            'assigned_to' => $amal->id,
        ]);
    }
}
