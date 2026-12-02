// Types for the data returned by our API.

export type Member = {
    id: number;
    name: string;
    email: string;
};

export type TaskStatus = 'todo' | 'in_progress' | 'done';

export type Task = {
    id: number;
    project_id: number;
    assigned_to: number | null;
    title: string;
    description: string | null;
    status: TaskStatus;
    due_date: string | null; // "YYYY-MM-DD"
    assignee: Member | null;
    project?: { id: number; title: string }; // only in GET /api/my-tasks
};

export type Project = {
    id: number;
    title: string;
    description: string | null;
    owner_id: number;
    created_at: string;
    tasks_count?: number; // only in GET /api/projects
    done_tasks_count?: number; // only in GET /api/projects
    members_count?: number; // only in GET /api/projects
    owner?: Member; // only in GET /api/projects/{id}
    members?: Member[]; // in both endpoints (only id + name in GET /api/projects)
    tasks?: Task[]; // only in GET /api/projects/{id}
};

// What GET /api/dashboard returns.
export type DashboardData = {
    projects_count: number;
    tasks: {
        todo: number;
        in_progress: number;
        done: number;
        overdue: number;
    };
    my_open_tasks: number;
    deadlines: Task[]; // open tasks with a due date, soonest first (max 6)
};

// Labels shown in the UI for each status.
export const STATUS_LABELS: Record<TaskStatus, string> = {
    todo: 'To do',
    in_progress: 'In progress',
    done: 'Done',
};
