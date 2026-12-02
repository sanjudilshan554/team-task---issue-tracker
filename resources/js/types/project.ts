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

// Labels shown in the UI for each status.
export const STATUS_LABELS: Record<TaskStatus, string> = {
    todo: 'To do',
    in_progress: 'In progress',
    done: 'Done',
};
