<?php

use Illuminate\Support\Facades\Route;
use Inertia\Inertia;

// The home page goes straight to the app.
// Logged-in users see their projects; guests are sent to the login page.
Route::redirect('/', '/dashboard')->name('home');

Route::middleware(['auth', 'verified'])->group(function () {
    Route::inertia('dashboard', 'dashboard')->name('dashboard');

    // The React page loads the project data itself from GET /api/projects/{id}.
    Route::get('projects/{id}', function (int $id) {
        return Inertia::render('projects/show', ['projectId' => $id]);
    })->whereNumber('id')->name('projects.show');
});

require __DIR__.'/settings.php';
