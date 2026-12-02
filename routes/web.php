<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// The home page goes straight to the app.
// Logged-in users see the dashboard; guests are sent to the login page.
Route::redirect('/', '/dashboard')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    // Overview. The React page loads its data from GET /api/dashboard and GET /api/projects.
    Route::inertia('dashboard', 'dashboard')->name('dashboard');

    // Project list + "New project". The React page loads its data from GET /api/projects.
    Route::inertia('projects', 'projects/index')->name('projects.index');

    // The React page loads its data itself from GET /api/my-tasks.
    Route::inertia('my-tasks', 'my-tasks')->name('my-tasks');

    // The React page loads the project data itself from GET /api/projects/{id}.
    Route::get('projects/{id}', function (int $id) {
        return Inertia::render('projects/show', ['projectId' => $id]);
    })->whereNumber('id')->name('projects.show');
});

require __DIR__.'/settings.php';
