<?php

namespace Tests\Feature;

use App\Models\User;
use Illuminate\Foundation\Testing\RefreshDatabase;
use Tests\TestCase;

class ProjectPageTest extends TestCase
{
    use RefreshDatabase;

    public function test_guests_are_redirected_to_the_login_page()
    {
        $this->get('/projects/1')->assertRedirect(route('login'));
    }

    public function test_logged_in_users_can_open_the_project_page()
    {
        $this->actingAs(User::factory()->create());

        $this->get('/projects/1')->assertOk();
    }
}
