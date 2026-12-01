# Team Task & Issue Tracker

A simple web app where team members log in, see the projects they belong to, and manage the tasks inside those projects.

**Tech stack:** Laravel 13 (REST API + Sanctum) · React 19 + TypeScript (via Inertia) · Tailwind CSS · MySQL

## Features

- Login with error handling, using seeded test users
- **My Projects** dashboard: see your projects and create new ones
- **Project page:** task board with _To do / In progress / Done_ columns
    - add tasks with a description, due date and assignee
    - change a task's status, delete tasks
    - overdue tasks are highlighted
    - the project owner can add members by email
- Users can only see and change projects they are a member of (other users get `403`)
- Validation with Laravel Form Requests; errors are shown under each form field

---

## Local setup

### Requirements

- PHP 8.3+
- Composer
- Node.js 20+ and npm
- MySQL 8 (or MariaDB 10.4+)

### Steps

1. **Install PHP dependencies**

    ```bash
    composer install
    ```

2. **Create the `.env` file and app key**

    ```bash
    cp .env.example .env
    php artisan key:generate
    ```

3. **Create the database** and update the `DB_` values in `.env` if your MySQL username or password are different:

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

4. **Create the tables and test data.** Use **either** option:

    ```bash
    # Option A: run migrations and seeders
    php artisan migrate --seed

    # Option B: import the included database dump
    mysql -u root team_task_tracker < database/team_task_tracker.sql
    ```

5. **Install and build the frontend**

    ```bash
    npm install
    npm run build
    ```

6. **Start the app**

    ```bash
    php artisan serve
    ```

    Open **http://127.0.0.1:8000** and log in with one of the accounts below.

> For development with hot reload, run `npm run dev` in a second terminal (or `composer dev` to start everything at once).

---

## Test accounts

All accounts use the password **`password`**.

| Name            | Email                | Projects                                              |
| --------------- | -------------------- | ----------------------------------------------------- |
| Kamal Perera    | `kamal@example.com`  | Ceylon Tours Website (owner)                          |
| Amal Silva      | `amal@example.com`   | Ceylon Tours Website, Tea Estate Stock System (owner) |
| Nimali Fernando | `nimali@example.com` | Ceylon Tours Website                                  |

Log in as **Kamal** or **Nimali** to check access control: they cannot open Amal's _Tea Estate Stock System_ project.

---

## API

All endpoints return JSON. Protected endpoints accept either a **Sanctum Bearer token** (from `/api/login`) or the **browser login session** (this is how the React pages call the API).

| Method   | Endpoint                     | Description                                       |
| -------- | ---------------------------- | ------------------------------------------------- |
| `POST`   | `/api/register`              | Create an account, returns a token                |
| `POST`   | `/api/login`                 | Log in, returns a token                           |
| `POST`   | `/api/logout`                | Delete the current token                          |
| `GET`    | `/api/user`                  | The logged-in user                                |
| `GET`    | `/api/projects`              | Projects the user belongs to (with task count)    |
| `POST`   | `/api/projects`              | Create a project (creator becomes owner + member) |
| `GET`    | `/api/projects/{id}`         | One project with owner, members and tasks         |
| `POST`   | `/api/projects/{id}/members` | Add a member by email (owner only)                |
| `POST`   | `/api/projects/{id}/tasks`   | Create a task in the project                      |
| `PATCH`  | `/api/tasks/{id}`            | Update a task (send only the fields to change)    |
| `DELETE` | `/api/tasks/{id}`            | Delete a task                                     |

**Task fields:** `title` (required), `description`, `status` (`todo` / `in_progress` / `done`), `due_date` (`YYYY-MM-DD`), `assigned_to` (user ID, must be a project member).

**Example with curl:**

```bash
# 1. Log in and copy the "token" from the response
curl -X POST http://127.0.0.1:8000/api/login \
     -H "Accept: application/json" \
     -d "email=kamal@example.com&password=password"

# 2. Use the token
curl http://127.0.0.1:8000/api/projects \
     -H "Accept: application/json" \
     -H "Authorization: Bearer YOUR_TOKEN"
```

### Database structure

```
users ──< project_user >── projects ──< tasks >── users (assigned_to)
                              │
                              └── owner_id → users
```

- `projects`: `title`, `description`, `owner_id`
- `project_user`: pivot table for project membership (a user can belong to many projects)
- `tasks`: `project_id`, `assigned_to`, `title`, `description`, `status`, `due_date`

---

## Running the tests

```bash
php artisan test
```

The API tests are in `tests/Feature/Api/`. They cover login and registration, project access, task create/update/delete, validation errors, and blocking users who are not project members.

## Where to find the code

| What               | Where                                                                      |
| ------------------ | -------------------------------------------------------------------------- |
| API routes         | `routes/api.php`                                                           |
| Controllers        | `app/Http/Controllers/Api/`                                                |
| Form Requests      | `app/Http/Requests/Api/`                                                   |
| Models             | `app/Models/` (`Project`, `Task`, `User`)                                  |
| Migrations, seeder | `database/migrations/`, `database/seeders/`                                |
| React pages        | `resources/js/pages/dashboard.tsx`, `resources/js/pages/projects/show.tsx` |
| API helper (fetch) | `resources/js/lib/api.ts`                                                  |

---

## Trade-offs and what I would improve next

**Trade-offs made because of the time limit:**

- **Started from the Laravel React starter kit.** It gave me the login page, layout and UI components, so I could spend the time on the API and the task features. The React pages are rendered through Inertia, but all project and task data is loaded from the REST API.
- **Registration is only available through the API** (`POST /api/register`). The starter kit's web registration page is turned off; reviewers can use the seeded accounts.
- **Membership checks are written directly in the controllers** (`$project->hasMember($user)`). This is simple to read, but with more rules I would move them into Laravel Policies.
- **The project page reloads the whole project after every change.** This keeps the code simple and always correct, but it sends more requests than needed.

**What I would add next:**

- Edit task title, description, due date and assignee from the UI (the `PATCH` API already supports it)
- Edit/delete projects and remove members
- Filters (by assignee, status, overdue) and pagination for large projects
- Drag-and-drop between the board columns
- Policies for authorization and API Resources to control the JSON output
- A web registration page

---

## AI tools used

- Claude code used to fix a Vite build error caused by the `&` in the project folder name on Windows, and to help to fix some bugs,some files and UI issues.

---

## Note for Windows users

If the project folder name contains `&` (for example `team-task-&-issue-tracker`), npm's command shims break on Windows. The scripts in `package.json` call the tools through `node` directly, so `npm run build` and `npm run dev` still work.
