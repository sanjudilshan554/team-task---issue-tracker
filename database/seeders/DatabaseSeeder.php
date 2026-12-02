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
     *
     * Due dates are relative to today, so there are always some upcoming
     * and some overdue tasks to see on the dashboard and My Tasks.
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

        $tourism->tasks()->create([
            'title' => 'Set up the domain and hosting',
            'description' => 'Buy the .lk domain and set up SSL.',
            'status' => 'done',
            'due_date' => now()->subDays(5),
            'assigned_to' => $kamal->id,
        ]);

        $tourism->tasks()->create([
            'title' => 'Write the tour package descriptions',
            'description' => 'Short text for the Kandy, Ella and Yala packages.',
            'status' => 'in_progress',
            'due_date' => now()->subDay(),
            'assigned_to' => $kamal->id,
        ]);

        $tourism->tasks()->create([
            'title' => 'Set up online payments',
            'description' => 'Let customers pay a deposit when they book.',
            'status' => 'todo',
            'due_date' => now()->addDays(10),
            'assigned_to' => $kamal->id,
        ]);

        $tourism->tasks()->create([
            'title' => 'Fix slow image loading on mobile',
            'description' => 'Resize the gallery photos for phones.',
            'status' => 'todo',
            'due_date' => now()->subDays(3),
            'assigned_to' => $nimali->id,
        ]);

        $tourism->tasks()->create([
            'title' => 'Add a customer reviews section',
            'description' => 'Show reviews from past tourists on each package.',
            'status' => 'todo',
            'due_date' => now()->addDays(14),
            'assigned_to' => $amal->id,
        ]);

        // Project 2: owned by Amal, only Amal is a member.
        // (Kamal and Nimali can't open it: good for checking the access rules.)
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

        $tea->tasks()->create([
            'title' => 'Export the monthly report to Excel',
            'description' => 'The estate manager needs it for the head office.',
            'status' => 'done',
            'due_date' => now()->subDays(4),
            'assigned_to' => $amal->id,
        ]);

        $tea->tasks()->create([
            'title' => 'Add a worker attendance page',
            'description' => 'Mark which tea pluckers came to work each day.',
            'status' => 'todo',
            'due_date' => now()->addDays(12),
            'assigned_to' => $amal->id,
        ]);

        // Project 3: owned by Nimali, Kamal is also a member.
        $cafe = Project::create([
            'title' => 'Galle Fort Cafe Ordering',
            'description' => 'Online menu and table ordering for a cafe in Galle Fort.',
            'owner_id' => $nimali->id,
        ]);
        $cafe->members()->attach([$nimali->id, $kamal->id]);

        $cafe->tasks()->create([
            'title' => 'Design the menu page',
            'description' => 'Photos and prices for drinks, short eats and rice and curry.',
            'status' => 'done',
            'due_date' => now()->subDays(6),
            'assigned_to' => $nimali->id,
        ]);

        $cafe->tasks()->create([
            'title' => 'Build the order cart',
            'description' => 'Customers add items and send the order to the counter.',
            'status' => 'in_progress',
            'due_date' => now()->addDays(2),
            'assigned_to' => $kamal->id,
        ]);

        $cafe->tasks()->create([
            'title' => 'Connect the kitchen printer',
            'description' => 'Print each new order in the kitchen.',
            'status' => 'todo',
            'due_date' => now()->subDay(),
            'assigned_to' => $kamal->id,
        ]);

        $cafe->tasks()->create([
            'title' => 'Add a daily sales summary',
            'description' => 'Total orders and income for the owner each evening.',
            'status' => 'todo',
            'due_date' => now()->addDays(9),
            'assigned_to' => $nimali->id,
        ]);
    }
}
