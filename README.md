# Team Task & Issue Tracker

This is a small task tracker for teams. You log in, see the projects you're part of, and move tasks along a simple board: **To do → In progress → Done**.

I built it with **Laravel 13** for the REST API (with Sanctum for auth), **React 19 + TypeScript** for the frontend (rendered through Inertia), **Tailwind CSS** for styling and **MySQL** for the database.

## What you can do

- **Log in** with one of the seeded accounts. Wrong credentials show a clear error, and you can switch between light, dark and system theme right on the login screen.
- **Get an overview on the dashboard:** how many projects and open tasks you have, how much is done, what's overdue, a chart of tasks by status, the next deadlines and the progress of each project. Everything links through to the page with the details.
- **Browse your projects** on the _Projects_ page. Each card shows your role (owner or member), a progress bar, the team's avatars and how many tasks are done. You can search by name.
- **Create a project** with the _New project_ button. You become its owner and first member automatically.
- **Work with tasks** on the project page:
    - add a task with a description, due date and assignee
    - move it between _To do_, _In progress_ and _Done_
    - delete it
    - overdue tasks are highlighted so they're hard to miss
- **Add teammates** to a project by email (only the owner can do this).
- **See all your tasks in one place** on the _My Tasks_ page: every task assigned to you across your projects, with its project, status and due date, and a filter by status.

The dashboard overview and the _My Tasks_ page are small extras I added on top of the brief.

Access is checked on every request. If you're not a member of a project, you can't see it or touch its tasks, and the API answers with `403`. All input is validated with Laravel Form Requests, and errors show up right under the field they belong to.

---

## Getting it running

### You'll need

- PHP 8.3 or newer
- Composer
- Node.js 20+ and npm
- MySQL 8 (MariaDB 10.4+ works too)

### Setup

1. **Install the PHP packages**

    ```bash
    composer install
    ```

2. **Create your `.env` file and an app key**

    ```bash
    cp .env.example .env
    php artisan key:generate
    ```

3. **Create an empty database.** If your MySQL username or password is different, update the `DB_` values in `.env` to match.

    ```sql
    CREATE DATABASE team_task_tracker CHARACTER SET utf8mb4 COLLATE utf8mb4_unicode_ci;
    ```

    ```env
    DB_CONNECTION=mysql
    DB_HOST=127.0.0.1
    DB_PORT=3306
    DB_DATABASE=team_task_tracker
    DB_USERNAME=root
    DB_PASSWORD=
    ```

4. **Fill the database.** Pick one of these, you don't need both:

    ```bash
    # Option A: run the migrations and seeders
    php artisan migrate --seed

    # Option B: import the database dump I included
    mysql -u root team_task_tracker < database/team_task_tracker.sql
    ```

5. **Install and build the frontend**

    ```bash
    npm install
    npm run build
    ```

6. **Start the server**

    ```bash
    php artisan serve
    ```

    Then open **http://127.0.0.1:8000** and log in with one of the [seeded test users](#login-credentials-seeded-test-users) below.

> If you want hot reload while working on the frontend, run `npm run dev` in a second terminal, or `composer dev` to start everything with one command.

---

## Login credentials (seeded test users)

The seeder creates these three users. Every account uses the password **`password`**.

| Name            | Email                | Projects                                               |
| --------------- | -------------------- | ------------------------------------------------------ |
| Kamal Perera    | `kamal@example.com`  | Ceylon Tours Website (owner), Galle Fort Café Ordering |
| Amal Silva      | `amal@example.com`   | Ceylon Tours Website, Tea Estate Stock System (owner)  |
| Nimali Fernando | `nimali@example.com` | Ceylon Tours Website, Galle Fort Café Ordering (owner) |

The seeded tasks have due dates relative to the day you run the seeder, so there are always some upcoming and some overdue tasks to see.

A quick way to check the access rules: log in as **Kamal** or **Nimali** and try to open Amal's _Tea Estate Stock System_. You won't get in.

---

## The API

Every endpoint returns JSON. The protected ones accept either a **Sanctum Bearer token** (you get one from `/api/login`) or the normal **browser login session**. The React pages use the session, so they never handle tokens.

| Method   | Endpoint                     | What it does                                           |
| -------- | ---------------------------- | ------------------------------------------------------ |
| `POST`   | `/api/register`              | Create an account and get a token                      |
| `POST`   | `/api/login`                 | Log in and get a token                                 |
| `POST`   | `/api/logout`                | Delete the token you're using                          |
| `GET`    | `/api/user`                  | Who you're logged in as                                |
| `GET`    | `/api/dashboard`             | Numbers for the dashboard and the next deadlines       |
| `GET`    | `/api/projects`              | Your projects, with task, done-task and member counts  |
| `POST`   | `/api/projects`              | Create a project (you become the owner and a member)   |
| `GET`    | `/api/projects/{id}`         | One project with its owner, members and tasks          |
| `POST`   | `/api/projects/{id}/members` | Add a member by email (owner only)                     |
| `POST`   | `/api/projects/{id}/tasks`   | Add a task to the project                              |
| `GET`    | `/api/my-tasks`              | Tasks assigned to you, from your own projects only     |
| `PATCH`  | `/api/tasks/{id}`            | Update a task. Send only the fields you want to change |
| `DELETE` | `/api/tasks/{id}`            | Delete a task                                          |

**Task fields:** `title` (required), `description`, `status` (`todo`, `in_progress` or `done`), `due_date` (`YYYY-MM-DD`) and `assigned_to` (a user ID, and that user has to be a member of the project).

**Trying it with curl:**

```bash
# 1. Log in and copy the "token" from the response
curl -X POST http://127.0.0.1:8000/api/login \
     -H "Accept: application/json" \
     -d "email=kamal@example.com&password=password"

# 2. Send the token with your next requests
curl http://127.0.0.1:8000/api/projects \
     -H "Accept: application/json" \
     -H "Authorization: Bearer YOUR_TOKEN"
```

### How the data fits together

```
users ──< project_user >── projects ──< tasks >── users (assigned_to)
                              │
                              └── owner_id → users
```

- `projects` has a `title`, a `description` and an `owner_id`.
- `project_user` links users and projects, since one user can be in many projects and one project has many users.
- `tasks` belong to a project (`project_id`) and can be assigned to a user (`assigned_to`). They also have a `title`, `description`, `status` and `due_date`.

---

## Running the tests

```bash
php artisan test
```

The security tests are in `tests/Feature/Api/TaskApiTest.php`. They check the rule from the brief: someone who isn't a member of a project can't add, change or delete its tasks. Each attempt is answered with `403`, and the database stays unchanged. Two more tests make sure the _My Tasks_ list and the dashboard numbers never include tasks from other people's projects.

## Finding your way around the code

| What you're looking for | Where it is                                                                                                                                            |
| ----------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------ |
| API routes              | `routes/api.php`                                                                                                                                       |
| Controllers             | `app/Http/Controllers/Api/`                                                                                                                            |
| Form Requests           | `app/Http/Requests/Api/`                                                                                                                               |
| Models                  | `app/Models/` (`Project`, `Task`, `User`)                                                                                                              |
| Migrations and seeder   | `database/migrations/`, `database/seeders/`                                                                                                            |
| React pages             | `resources/js/pages/dashboard.tsx`, `resources/js/pages/projects/index.tsx`, `resources/js/pages/projects/show.tsx`, `resources/js/pages/my-tasks.tsx` |
| API helper (`fetch`)    | `resources/js/lib/api.ts`                                                                                                                              |

---

## Trade-offs, and what I'd do next

With 48 hours, I had to choose where to spend the time. Here's what I decided and why.

- **I started from the Laravel React starter kit.** It came with the login page, the app layout and a set of UI components, which let me focus on the API and the task features. The pages are rendered through Inertia, but all the project and task data comes from the REST API, the same one an outside client would use.
- **Registration only exists in the API** (`POST /api/register`). I left the web sign-up page switched off, since reviewers can use the seeded accounts listed above.
- **The membership checks sit directly in the controllers** (`$project->hasMember($user)`). It's easy to read for a project this size. If the rules grew, I'd move them into Laravel Policies.
- **The project page reloads the whole project after every change.** That keeps the code simple and the screen always in sync with the database, at the cost of a few extra requests.

If I had more time, I'd add:

- editing a task's title, description, due date and assignee from the UI (the `PATCH` endpoint already supports all of it)
- editing and deleting projects, and removing members
- filters on the project board (by assignee or overdue) and pagination for bigger projects
- drag and drop between the board columns
- Policies for authorization and API Resources to shape the JSON responses
- a sign-up page in the web app

---

## AI tools I used

**Claude Code** (AI coding assistant in VS Code):

- Fixed a Vite build error on Windows caused by the `&` in the project folder name.
- Helped me track down and fix bugs in a few files.
- Redesigned the login screen (split layout with the illustration, light/dark theme switcher, new logo and favicon).
- Improved the dashboard: summary tiles and project cards with a progress bar and member avatars, including the extra counts in `GET /api/projects`.
- Added the background pattern to the app pages.
- Built the _My Tasks_ page and its `GET /api/my-tasks` endpoint, with a security test.
- Redesigned the project board (status colors, popups for adding tasks and members, a progress strip) and added a Lottie loading animation shown while pages load.
- Turned the dashboard into an overview (key numbers, a tasks-by-status chart, upcoming deadlines, project progress) with its `GET /api/dashboard` endpoint and a security test, moved the project list to its own _Projects_ page, and added more seed data.
- Helped me rewrite this README in a clearer, more natural way.

**ChatGPT**: generated the illustration used on the login screen.

I reviewed and tested every change myself before keeping it.
