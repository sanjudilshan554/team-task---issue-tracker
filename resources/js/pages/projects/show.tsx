import { Head, Link, usePage } from '@inertiajs/react';
import { ArrowLeft, CalendarDays, Trash2, User } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import {
    Card,
    CardContent,
    CardDescription,
    CardHeader,
    CardTitle,
} from '@/components/ui/card';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { confirmDelete } from '@/lib/alerts';
import { api, ApiError, errorMessage, firstError } from '@/lib/api';
import type { ValidationErrors } from '@/lib/api';
import { dashboard } from '@/routes';
import { STATUS_LABELS } from '@/types/project';
import type { Project, Task, TaskStatus } from '@/types/project';

type Props = {
    projectId: number;
};

const fieldClass =
    'w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

const STATUSES: TaskStatus[] = ['todo', 'in_progress', 'done'];

// Today's date as "YYYY-MM-DD" in the user's local time zone.
function todayString(): string {
    const now = new Date();

    // getMonth() counts from 0 (January = 0), so add 1.
    // padStart(2, '0') turns "5" into "05".
    const month = String(now.getMonth() + 1).padStart(2, '0');
    const day = String(now.getDate()).padStart(2, '0');

    return now.getFullYear() + '-' + month + '-' + day;
}

// "2026-12-15" -> "Dec 15, 2026" (in the user's own date format).
function formatDate(date: string): string {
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
function isTaskOverdue(task: Task, today: string): boolean {
    if (task.status === 'done') {
        return false;
    }

    if (task.due_date === null) {
        return false;
    }

    return task.due_date < today;
}

// All tasks that are in one board column (status).
function tasksWithStatus(tasks: Task[], status: TaskStatus): Task[] {
    const result: Task[] = [];

    for (const task of tasks) {
        if (task.status === status) {
            result.push(task);
        }
    }

    return result;
}

export default function ShowProject({ projectId }: Props) {
    const { auth } = usePage().props;

    const [project, setProject] = useState<Project | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');

    // "Add task" form
    const [taskTitle, setTaskTitle] = useState('');
    const [taskDescription, setTaskDescription] = useState('');
    const [taskDueDate, setTaskDueDate] = useState('');
    const [taskAssignee, setTaskAssignee] = useState('');
    const [taskErrors, setTaskErrors] = useState<ValidationErrors>({});
    const [savingTask, setSavingTask] = useState(false);

    // "Add member" form
    const [memberEmail, setMemberEmail] = useState('');
    const [memberErrors, setMemberErrors] = useState<ValidationErrors>({});
    const [savingMember, setSavingMember] = useState(false);

    async function loadProject() {
        try {
            const data = await api<Project>('GET', `/projects/${projectId}`);
            setProject(data);
        } catch (error) {
            setLoadError(errorMessage(error));
        } finally {
            setLoading(false);
        }
    }

    // Load the project when the page opens.
    useEffect(() => {
        // "void" means: start it, but we don't need to wait for it here.
        void loadProject();
        // loadProject is a normal function in this component, so we tell the
        // linter not to ask for it in the list below.
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, [projectId]);

    async function handleAddTask(event: FormEvent) {
        event.preventDefault();
        setSavingTask(true);
        setTaskErrors({});

        // Empty fields are sent as null, so Laravel stores "no value".
        let dueDate: string | null = null;

        if (taskDueDate !== '') {
            dueDate = taskDueDate;
        }

        // The <select> gives us the user ID as text, so turn it into a number.
        let assignedTo: number | null = null;

        if (taskAssignee !== '') {
            assignedTo = Number(taskAssignee);
        }

        try {
            await api('POST', `/projects/${projectId}/tasks`, {
                title: taskTitle,
                description: taskDescription,
                due_date: dueDate,
                assigned_to: assignedTo,
            });

            setTaskTitle('');
            setTaskDescription('');
            setTaskDueDate('');
            setTaskAssignee('');
            toast.success('Task added.');
            await loadProject();
        } catch (error) {
            if (error instanceof ApiError && error.status === 422) {
                setTaskErrors(error.errors);
            } else {
                toast.error(errorMessage(error));
            }
        } finally {
            setSavingTask(false);
        }
    }

    async function handleStatusChange(task: Task, status: TaskStatus) {
        try {
            await api('PATCH', `/tasks/${task.id}`, { status: status });
            toast.success(`Moved to "${STATUS_LABELS[status]}".`);
            await loadProject();
        } catch (error) {
            toast.error(errorMessage(error));
        }
    }

    async function handleDeleteTask(task: Task) {
        const confirmed = await confirmDelete(
            'Delete this task?',
            `"${task.title}" will be deleted. This cannot be undone.`,
        );

        if (!confirmed) {
            return;
        }

        try {
            await api('DELETE', `/tasks/${task.id}`);
            toast.success('Task deleted.');
            await loadProject();
        } catch (error) {
            toast.error(errorMessage(error));
        }
    }

    async function handleAddMember(event: FormEvent) {
        event.preventDefault();
        setSavingMember(true);
        setMemberErrors({});

        try {
            await api('POST', `/projects/${projectId}/members`, {
                email: memberEmail,
            });

            setMemberEmail('');
            toast.success('Member added.');
            await loadProject();
        } catch (error) {
            if (error instanceof ApiError && error.errors.email) {
                setMemberErrors(error.errors);
            } else {
                toast.error(errorMessage(error));
            }
        } finally {
            setSavingMember(false);
        }
    }

    // --- Loading and error states ---

    if (loading) {
        return (
            <div className="flex items-center gap-2 p-4 text-sm text-muted-foreground">
                <Spinner /> Loading project...
            </div>
        );
    }

    if (loadError || !project) {
        return (
            <div className="p-4">
                <Head title="Project" />
                <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-red-700 dark:border-red-900 dark:bg-red-950 dark:text-red-300">
                    <p className="font-medium">Could not open this project.</p>
                    <p className="text-sm">{loadError}</p>
                </div>
                <Link
                    href={dashboard()}
                    className="mt-4 inline-flex items-center gap-1 text-sm underline"
                >
                    <ArrowLeft className="size-4" /> Back to my projects
                </Link>
            </div>
        );
    }

    const isOwner = project.owner_id === auth.user.id;
    const tasks = project.tasks ?? [];
    const members = project.members ?? [];
    const today = todayString();

    return (
        <>
            <Head title={project.title} />

            <div className="flex flex-1 flex-col gap-6 p-4">
                {/* Project header */}
                <div>
                    <Link
                        href={dashboard()}
                        className="mb-2 inline-flex items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                    >
                        <ArrowLeft className="size-4" /> My projects
                    </Link>
                    <h1 className="text-2xl font-semibold">{project.title}</h1>
                    {project.description && (
                        <p className="text-muted-foreground">
                            {project.description}
                        </p>
                    )}
                    <p className="mt-1 text-sm text-muted-foreground">
                        Owner: {project.owner?.name}
                    </p>
                </div>

                <div className="grid gap-6 xl:grid-cols-4">
                    {/* Left side: forms and members */}
                    <div className="flex flex-col gap-6">
                        <Card>
                            <CardHeader>
                                <CardTitle>Add task</CardTitle>
                            </CardHeader>
                            <CardContent>
                                <form
                                    onSubmit={handleAddTask}
                                    className="grid gap-4"
                                >
                                    <div className="grid gap-2">
                                        <Label htmlFor="task-title">
                                            Title
                                        </Label>
                                        <Input
                                            id="task-title"
                                            value={taskTitle}
                                            onChange={(e) =>
                                                setTaskTitle(e.target.value)
                                            }
                                        />
                                        <InputError
                                            message={firstError(
                                                taskErrors,
                                                'title',
                                            )}
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="task-description">
                                            Description
                                        </Label>
                                        <textarea
                                            id="task-description"
                                            rows={2}
                                            className={fieldClass}
                                            value={taskDescription}
                                            onChange={(e) =>
                                                setTaskDescription(
                                                    e.target.value,
                                                )
                                            }
                                        />
                                        <InputError
                                            message={firstError(
                                                taskErrors,
                                                'description',
                                            )}
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="task-due-date">
                                            Due date
                                        </Label>
                                        <Input
                                            id="task-due-date"
                                            type="date"
                                            value={taskDueDate}
                                            onChange={(e) =>
                                                setTaskDueDate(e.target.value)
                                            }
                                        />
                                        <InputError
                                            message={firstError(
                                                taskErrors,
                                                'due_date',
                                            )}
                                        />
                                    </div>

                                    <div className="grid gap-2">
                                        <Label htmlFor="task-assignee">
                                            Assign to
                                        </Label>
                                        <select
                                            id="task-assignee"
                                            className={fieldClass}
                                            value={taskAssignee}
                                            onChange={(e) =>
                                                setTaskAssignee(e.target.value)
                                            }
                                        >
                                            <option value="">Nobody</option>
                                            {members.map((member) => (
                                                <option
                                                    key={member.id}
                                                    value={member.id}
                                                >
                                                    {member.name}
                                                </option>
                                            ))}
                                        </select>
                                        <InputError
                                            message={firstError(
                                                taskErrors,
                                                'assigned_to',
                                            )}
                                        />
                                    </div>

                                    <Button type="submit" disabled={savingTask}>
                                        {savingTask && <Spinner />}
                                        Add task
                                    </Button>
                                </form>
                            </CardContent>
                        </Card>

                        <Card>
                            <CardHeader>
                                <CardTitle>Members</CardTitle>
                                <CardDescription>
                                    {members.length}{' '}
                                    {members.length === 1
                                        ? 'member'
                                        : 'members'}
                                </CardDescription>
                            </CardHeader>
                            <CardContent className="grid gap-4">
                                <ul className="grid gap-2">
                                    {members.map((member) => (
                                        <li
                                            key={member.id}
                                            className="flex items-center justify-between gap-2 text-sm"
                                        >
                                            <span>
                                                {member.name}
                                                <span className="block text-xs text-muted-foreground">
                                                    {member.email}
                                                </span>
                                            </span>
                                            {member.id === project.owner_id && (
                                                <Badge variant="secondary">
                                                    Owner
                                                </Badge>
                                            )}
                                        </li>
                                    ))}
                                </ul>

                                {/* Only the owner can add members */}
                                {isOwner && (
                                    <form
                                        onSubmit={handleAddMember}
                                        className="grid gap-2"
                                    >
                                        <Label htmlFor="member-email">
                                            Add member by email
                                        </Label>
                                        <Input
                                            id="member-email"
                                            type="email"
                                            value={memberEmail}
                                            onChange={(e) =>
                                                setMemberEmail(e.target.value)
                                            }
                                            placeholder="amal@example.com"
                                        />
                                        <InputError
                                            message={firstError(
                                                memberErrors,
                                                'email',
                                            )}
                                        />
                                        <Button
                                            type="submit"
                                            variant="outline"
                                            disabled={savingMember}
                                        >
                                            {savingMember && <Spinner />}
                                            Add member
                                        </Button>
                                    </form>
                                )}
                            </CardContent>
                        </Card>
                    </div>

                    {/* Right side: task board with one column per status */}
                    <div className="grid gap-4 md:grid-cols-3 xl:col-span-3">
                        {STATUSES.map((status) => {
                            const columnTasks = tasksWithStatus(tasks, status);

                            return (
                                <div
                                    key={status}
                                    className="flex flex-col gap-3 rounded-xl bg-muted/50 p-3"
                                >
                                    <h2 className="flex items-center justify-between font-medium">
                                        {STATUS_LABELS[status]}
                                        <Badge variant="outline">
                                            {columnTasks.length}
                                        </Badge>
                                    </h2>

                                    {columnTasks.length === 0 && (
                                        <p className="py-6 text-center text-sm text-muted-foreground">
                                            No tasks
                                        </p>
                                    )}

                                    {columnTasks.map((task) => (
                                        <TaskCard
                                            key={task.id}
                                            task={task}
                                            isOverdue={isTaskOverdue(
                                                task,
                                                today,
                                            )}
                                            onStatusChange={handleStatusChange}
                                            onDelete={handleDeleteTask}
                                        />
                                    ))}
                                </div>
                            );
                        })}
                    </div>
                </div>
            </div>
        </>
    );
}

type TaskCardProps = {
    task: Task;
    isOverdue: boolean;
    onStatusChange: (task: Task, status: TaskStatus) => void;
    onDelete: (task: Task) => void;
};

function TaskCard({
    task,
    isOverdue,
    onStatusChange,
    onDelete,
}: TaskCardProps) {
    return (
        <div className="flex flex-col gap-2 rounded-lg border bg-background p-3 shadow-xs">
            <div className="flex items-start justify-between gap-2">
                <p className="font-medium">{task.title}</p>
                <Button
                    variant="ghost"
                    size="icon"
                    className="size-7 shrink-0 text-muted-foreground hover:text-red-600"
                    onClick={() => onDelete(task)}
                    aria-label="Delete task"
                >
                    <Trash2 className="size-4" />
                </Button>
            </div>

            {task.description && (
                <p className="text-sm text-muted-foreground">
                    {task.description}
                </p>
            )}

            <div className="flex flex-col gap-1 text-xs text-muted-foreground">
                <span className="flex items-center gap-1">
                    <User className="size-3" />
                    {task.assignee ? task.assignee.name : 'Unassigned'}
                </span>
                {task.due_date && (
                    <span
                        className={
                            isOverdue
                                ? 'flex items-center gap-1 font-medium text-red-600'
                                : 'flex items-center gap-1'
                        }
                    >
                        <CalendarDays className="size-3" />
                        {formatDate(task.due_date)}
                        {isOverdue && ' (overdue)'}
                    </span>
                )}
            </div>

            <select
                className={fieldClass + ' py-1 text-xs'}
                value={task.status}
                onChange={(e) => {
                    // The <select> only offers our 3 statuses, so we can
                    // tell TypeScript the value is a TaskStatus.
                    const newStatus = e.target.value as TaskStatus;
                    onStatusChange(task, newStatus);
                }}
                aria-label="Change status"
            >
                {STATUSES.map((status) => (
                    <option key={status} value={status}>
                        {STATUS_LABELS[status]}
                    </option>
                ))}
            </select>
        </div>
    );
}

ShowProject.layout = {
    breadcrumbs: [
        {
            title: 'My Projects',
            href: dashboard(),
        },
        {
            title: 'Project',
            href: '#',
        },
    ],
};
