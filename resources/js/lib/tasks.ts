// Small helpers for tasks and dates, used by the project page and My Tasks.

import type { Task, TaskStatus } from '@/types/project';

// The three statuses, in board order.
export const STATUSES: TaskStatus[] = ['todo', 'in_progress', 'done'];

// The color for each status (CSS variables in app.css, with dark-mode values).
// Used for dots, column accents and the dashboard chart, never for text.
export const STATUS_COLORS: Record<TaskStatus, string> = {
    todo: 'var(--chart-todo)',
    in_progress: 'var(--chart-in-progress)',
    done: 'var(--chart-done)',
};

// A very light version of a status color, for backgrounds.
// "percent" is how strong it is, e.g. 8 = 8% color, 92% transparent.
export function statusTint(status: TaskStatus, percent: number): string {
    return (
        'color-mix(in oklab, ' +
        STATUS_COLORS[status] +
        ' ' +
        percent +
        '%, transparent)'
    );
}

// Today's date as "YYYY-MM-DD" in the user's local time zone.
export function todayString(): string {
    const now = new Date();

    // getMonth() counts from 0 (January = 0), so add 1.
    // padStart(2, '0') turns "5" into "05".
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return now.getFullYear() + '-' + month + '-' + day;
}

// "2026-12-15" -> "Dec 15, 2026" (in the user's own date format).
export function formatDate(date: string): string {
    // Adding the time makes the browser read it as local time, not UTC,
    // so the date can't move to the previous day.
    const localDate = new Date(date + 'T00:00:00');

    return localDate.toLocaleDateString(undefined, {
        day: 'numeric',
        month: 'short',
        year: 'numeric',
    });
}

// A task is overdue when it isn't done and its due date is before today.
// Dates in "YYYY-MM-DD" format can be compared as plain text.
export function isTaskOverdue(task: Task, today: string): boolean {
    if (task.status === 'done') {
        return false;
    }

    if (task.due_date === null) {
        return false;
    }

    return task.due_date < today;
}

// All tasks with one status (one board column, or one filter on My Tasks).
export function tasksWithStatus(tasks: Task[], status: TaskStatus): Task[] {
    const result: Task[] = [];

    for (const task of tasks) {
        if (task.status === status) {
            result.push(task);
        }
    }

    return result;
}
