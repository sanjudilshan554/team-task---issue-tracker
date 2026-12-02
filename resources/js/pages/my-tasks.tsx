import { Head, Link } from '@inertiajs/react';
import { CalendarDays, ListChecks } from 'lucide-react';
import { useEffect, useState } from 'react';
import PageLoader from '@/components/page-loader';
import StatusBadge from '@/components/status-badge';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { api, errorMessage } from '@/lib/api';
import {
    formatDate,
    isTaskOverdue,
    STATUS_COLORS,
    tasksWithStatus,
    todayString,
} from '@/lib/tasks';
import { cn } from '@/lib/utils';
import { myTasks } from '@/routes';
import { STATUS_LABELS } from '@/types/project';
import type { Task, TaskStatus } from '@/types/project';

// The filter buttons: "all" or one of the task statuses.
type Filter = 'all' | TaskStatus;

const FILTERS: Filter[] = ['all', 'todo', 'in_progress', 'done'];

export default function MyTasks() {
    const [tasks, setTasks] = useState<Task[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [filter, setFilter] = useState<Filter>('all');

    // Load my tasks once when the page opens.
    useEffect(() => {
        async function loadTasks() {
            try {
                const data = await api<Task[]>('GET', '/my-tasks');
                setTasks(data);
            } catch (error) {
                setLoadError(errorMessage(error));
            } finally {
                setLoading(false);
            }
        }

        // "void" means: start it, but we don't need to wait for it here.
        void loadTasks();
    }, []);

    // The tasks for the selected filter button.
    let visibleTasks = tasks;

    if (filter !== 'all') {
        visibleTasks = tasksWithStatus(tasks, filter);
    }

    // How many tasks each filter button would show.
    function countFor(option: Filter): number {
        if (option === 'all') {
            return tasks.length;
        }

        return tasksWithStatus(tasks, option).length;
    }

    const today = todayString();

    return (
        <>
            <Head title="My Tasks" />
            <PageLoader show={loading} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Page header */}
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        My Tasks
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Tasks assigned to you, across all your projects.
                    </p>
                </div>

                {/* Filter buttons */}
                <div className="flex flex-wrap gap-2">
                    {FILTERS.map((option) => {
                        let label = 'All';

                        if (option !== 'all') {
                            label = STATUS_LABELS[option];
                        }

                        return (
                            <button
                                key={option}
                                type="button"
                                onClick={() => setFilter(option)}
                                className={cn(
                                    'flex items-center gap-2 rounded-full border px-3.5 py-1.5 text-sm transition-colors',
                                    filter === option
                                        ? 'border-primary bg-primary text-primary-foreground'
                                        : 'bg-card hover:bg-muted',
                                )}
                            >
                                {option !== 'all' && (
                                    <span
                                        className="size-2 rounded-full"
                                        style={{
                                            backgroundColor:
                                                STATUS_COLORS[option],
                                        }}
                                    />
                                )}
                                {label}
                                <span className="text-xs tabular-nums opacity-70">
                                    {countFor(option)}
                                </span>
                            </button>
                        );
                    })}
                </div>

                {loadError && (
                    <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
                        {loadError}
                    </p>
                )}

                {/* Three grey placeholder rows while loading */}
                {loading && (
                    <Card className="gap-3 p-4">
                        {[1, 2, 3].map((n) => (
                            <Skeleton key={n} className="h-12 rounded-lg" />
                        ))}
                    </Card>
                )}

                {!loading && !loadError && visibleTasks.length === 0 && (
                    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-card px-6 py-16 text-center">
                        <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
                            <ListChecks className="size-6 text-muted-foreground" />
                        </div>
                        <div className="space-y-1">
                            <p className="font-medium">No tasks here</p>
                            <p className="text-sm text-muted-foreground">
                                Tasks assigned to you will show up on this page.
                            </p>
                        </div>
                    </div>
                )}

                {!loading && visibleTasks.length > 0 && (
                    <Card className="gap-0 overflow-hidden py-0">
                        <div className="overflow-x-auto">
                            <table className="w-full text-sm">
                                <thead className="border-b bg-muted/50 text-left text-xs text-muted-foreground">
                                    <tr>
                                        <th className="px-4 py-3 font-medium">
                                            Task
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Project
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Status
                                        </th>
                                        <th className="px-4 py-3 font-medium">
                                            Due date
                                        </th>
                                    </tr>
                                </thead>
                                <tbody className="divide-y">
                                    {visibleTasks.map((task) => (
                                        <TaskRow
                                            key={task.id}
                                            task={task}
                                            isOverdue={isTaskOverdue(
                                                task,
                                                today,
                                            )}
                                        />
                                    ))}
                                </tbody>
                            </table>
                        </div>
                    </Card>
                )}
            </div>
        </>
    );
}

type TaskRowProps = {
    task: Task;
    isOverdue: boolean;
};

// One row of the table.
function TaskRow({ task, isOverdue }: TaskRowProps) {
    return (
        <tr className="align-top transition-colors hover:bg-muted/40">
            <td className="max-w-md px-4 py-3">
                <p className="font-medium">{task.title}</p>
                {task.description && (
                    <p className="line-clamp-1 text-xs text-muted-foreground">
                        {task.description}
                    </p>
                )}
            </td>

            <td className="px-4 py-3 whitespace-nowrap">
                {task.project && (
                    <Link
                        href={`/projects/${task.project.id}`}
                        className="underline-offset-4 hover:underline"
                    >
                        {task.project.title}
                    </Link>
                )}
            </td>

            <td className="px-4 py-3">
                <StatusBadge status={task.status} />
            </td>

            <td className="px-4 py-3 whitespace-nowrap">
                {task.due_date ? (
                    <span
                        className={
                            isOverdue
                                ? 'flex items-center gap-1.5 font-medium text-red-600'
                                : 'flex items-center gap-1.5 text-muted-foreground'
                        }
                    >
                        <CalendarDays className="size-3.5" />
                        {formatDate(task.due_date)}
                        {isOverdue && ' (overdue)'}
                    </span>
                ) : (
                    <span className="text-muted-foreground">No due date</span>
                )}
            </td>
        </tr>
    );
}

MyTasks.layout = {
    breadcrumbs: [
        {
            title: 'My Tasks',
            href: myTasks(),
        },
    ],
};
