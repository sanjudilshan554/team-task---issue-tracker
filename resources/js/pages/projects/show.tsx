import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowLeft,
    CalendarDays,
    FolderKanban,
    Plus,
    Trash2,
    UserPlus,
    Users,
} from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import PageLoader from '@/components/page-loader';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import {
    Dialog,
    DialogContent,
    DialogDescription,
    DialogFooter,
    DialogHeader,
    DialogTitle,
} from '@/components/ui/dialog';
import { Input } from '@/components/ui/input';
import { Label } from '@/components/ui/label';
import { Spinner } from '@/components/ui/spinner';
import { useInitials } from '@/hooks/use-initials';
import { confirmDelete } from '@/lib/alerts';
import { api, ApiError, errorMessage, firstError } from '@/lib/api';
import type { ValidationErrors } from '@/lib/api';
import {
    formatDate,
    isTaskOverdue,
    STATUS_COLORS,
    STATUSES,
    statusTint,
    tasksWithStatus,
    todayString,
} from '@/lib/tasks';
import { cn } from '@/lib/utils';
import { index as projectsIndex } from '@/routes/projects';
import { STATUS_LABELS } from '@/types/project';
import type { Member, Project, Task, TaskStatus } from '@/types/project';

type Props = {
    projectId: number;
};

const fieldClass =
    'w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

// How many member avatars to show in the header before "+N".
const MAX_AVATARS = 4;

export default function ShowProject({ projectId }: Props) {
    const { auth } = usePage().props;

    const [project, setProject] = useState<Project | null>(null);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');

    // "Add task" popup
    const [taskFormOpen, setTaskFormOpen] = useState(false);
    const [taskTitle, setTaskTitle] = useState('');
    const [taskDescription, setTaskDescription] = useState('');
    const [taskStatus, setTaskStatus] = useState<TaskStatus>('todo');
    const [taskDueDate, setTaskDueDate] = useState('');
    const [taskAssignee, setTaskAssignee] = useState('');
    const [taskErrors, setTaskErrors] = useState<ValidationErrors>({});
    const [savingTask, setSavingTask] = useState(false);

    // "Members" popup
    const [membersOpen, setMembersOpen] = useState(false);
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

    // Open the "Add task" popup, with the status of the column it came from.
    function openTaskForm(status: TaskStatus) {
        setTaskStatus(status);
        setTaskErrors({});
        setTaskFormOpen(true);
    }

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
                status: taskStatus,
                due_date: dueDate,
                assigned_to: assignedTo,
            });

            setTaskTitle('');
            setTaskDescription('');
            setTaskDueDate('');
            setTaskAssignee('');
            setTaskFormOpen(false);
            toast.success(`Task added to "${STATUS_LABELS[taskStatus]}".`);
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
            <>
                <Head title="Project" />
                <PageLoader show={true} />
            </>
        );
    }

    if (loadError || !project) {
        return (
            <div className="flex flex-1 items-center justify-center p-6">
                <Head title="Project" />
                <Card className="max-w-md items-center gap-3 p-8 text-center">
                    <div className="flex size-12 items-center justify-center rounded-xl bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400">
                        <AlertTriangle className="size-6" />
                    </div>
                    <p className="font-semibold">Could not open this project</p>
                    <p className="text-sm text-muted-foreground">{loadError}</p>
                    <Button asChild variant="outline" className="mt-2">
                        <Link href={projectsIndex()}>
                            <ArrowLeft className="size-4" /> Back to projects
                        </Link>
                    </Button>
                </Card>
            </div>
        );
    }

    const isOwner = project.owner_id === auth.user.id;
    const tasks = project.tasks ?? [];
    const members = project.members ?? [];
    const today = todayString();

    // Numbers for the progress strip.
    let doneCount = 0;
    let overdueCount = 0;

    for (const task of tasks) {
        if (task.status === 'done') {
            doneCount++;
        }

        if (isTaskOverdue(task, today)) {
            overdueCount++;
        }
    }

    let percent = 0;

    if (tasks.length > 0) {
        percent = Math.round((doneCount / tasks.length) * 100);
    }

    return (
        <>
            <Head title={project.title} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                <Link
                    href={projectsIndex()}
                    className="inline-flex w-fit items-center gap-1 text-sm text-muted-foreground hover:text-foreground"
                >
                    <ArrowLeft className="size-4" /> Projects
                </Link>

                {/* Project header */}
                <Card className="gap-0 overflow-hidden py-0">
                    <div className="flex flex-wrap items-start justify-between gap-6 p-6">
                        <div className="flex min-w-0 items-start gap-4">
                            <div className="flex size-12 shrink-0 items-center justify-center rounded-xl bg-primary text-primary-foreground shadow-sm">
                                <FolderKanban className="size-6" />
                            </div>
                            <div className="min-w-0">
                                <div className="flex flex-wrap items-center gap-2">
                                    <h1 className="text-2xl font-semibold tracking-tight">
                                        {project.title}
                                    </h1>
                                    {isOwner && <Badge>Owner</Badge>}
                                </div>
                                {project.description && (
                                    <p className="mt-1 max-w-2xl text-muted-foreground">
                                        {project.description}
                                    </p>
                                )}
                                <div className="mt-3 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-muted-foreground">
                                    <span>
                                        Owned by{' '}
                                        <span className="font-medium text-foreground">
                                            {project.owner?.name}
                                        </span>
                                    </span>
                                    <button
                                        type="button"
                                        onClick={() => setMembersOpen(true)}
                                        className="flex items-center gap-2 rounded-full hover:text-foreground"
                                    >
                                        <AvatarStack members={members} />
                                        {members.length}{' '}
                                        {members.length === 1
                                            ? 'member'
                                            : 'members'}
                                    </button>
                                </div>
                            </div>
                        </div>

                        <div className="flex flex-wrap gap-2">
                            <Button
                                variant="outline"
                                onClick={() => setMembersOpen(true)}
                            >
                                <Users className="size-4" />
                                Members
                            </Button>
                            <Button onClick={() => openTaskForm('todo')}>
                                <Plus className="size-4" />
                                Add task
                            </Button>
                        </div>
                    </div>

                    {/* Progress strip */}
                    <div className="grid divide-y border-t bg-muted/30 sm:grid-cols-2 sm:divide-y-0 lg:grid-cols-[minmax(0,2fr)_repeat(4,minmax(0,1fr))] lg:divide-x">
                        <div className="flex flex-col justify-center gap-2 px-6 py-4">
                            <div className="flex items-center justify-between text-sm">
                                <span className="text-muted-foreground">
                                    Progress
                                </span>
                                <span className="font-semibold tabular-nums">
                                    {percent}%
                                </span>
                            </div>
                            <div
                                className="h-2 overflow-hidden rounded-full bg-muted"
                                role="progressbar"
                                aria-valuenow={percent}
                                aria-valuemin={0}
                                aria-valuemax={100}
                                aria-label="Project progress"
                            >
                                <div
                                    className="h-full rounded-full transition-[width] duration-500"
                                    style={{
                                        width: percent + '%',
                                        backgroundColor: STATUS_COLORS.done,
                                    }}
                                />
                            </div>
                        </div>

                        {STATUSES.map((status) => (
                            <div key={status} className="px-6 py-4">
                                <p className="flex items-center gap-2 text-sm text-muted-foreground">
                                    <span
                                        className="size-2 rounded-full"
                                        style={{
                                            backgroundColor:
                                                STATUS_COLORS[status],
                                        }}
                                    />
                                    {STATUS_LABELS[status]}
                                </p>
                                <p className="text-2xl font-semibold tabular-nums">
                                    {tasksWithStatus(tasks, status).length}
                                </p>
                            </div>
                        ))}

                        <div className="px-6 py-4">
                            <p className="flex items-center gap-2 text-sm text-muted-foreground">
                                <AlertTriangle
                                    className={cn(
                                        'size-3.5',
                                        overdueCount > 0 && 'text-red-600',
                                    )}
                                />
                                Overdue
                            </p>
                            <p
                                className={cn(
                                    'text-2xl font-semibold tabular-nums',
                                    overdueCount > 0 &&
                                        'text-red-600 dark:text-red-400',
                                )}
                            >
                                {overdueCount}
                            </p>
                        </div>
                    </div>
                </Card>

                {/* Task board: one column per status */}
                <div className="grid items-start gap-4 md:grid-cols-3">
                    {STATUSES.map((status) => (
                        <BoardColumn
                            key={status}
                            status={status}
                            tasks={tasksWithStatus(tasks, status)}
                            today={today}
                            onAddTask={openTaskForm}
                            onStatusChange={handleStatusChange}
                            onDelete={handleDeleteTask}
                        />
                    ))}
                </div>
            </div>

            {/* "Add task" popup */}
            <Dialog open={taskFormOpen} onOpenChange={setTaskFormOpen}>
                <DialogContent className="sm:max-w-lg">
                    <DialogHeader>
                        <DialogTitle>Add task</DialogTitle>
                        <DialogDescription>
                            Add a task to {project.title}.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleAddTask} className="grid gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="task-title">Title</Label>
                            <Input
                                id="task-title"
                                value={taskTitle}
                                onChange={(e) => setTaskTitle(e.target.value)}
                                placeholder="e.g. Design the booking page"
                                autoFocus
                            />
                            <InputError
                                message={firstError(taskErrors, 'title')}
                            />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="task-description">
                                Description
                            </Label>
                            <textarea
                                id="task-description"
                                rows={3}
                                className={fieldClass + ' resize-none'}
                                value={taskDescription}
                                onChange={(e) =>
                                    setTaskDescription(e.target.value)
                                }
                                placeholder="Optional details"
                            />
                            <InputError
                                message={firstError(taskErrors, 'description')}
                            />
                        </div>

                        <div className="grid gap-4 sm:grid-cols-3">
                            <div className="grid gap-2">
                                <Label htmlFor="task-status">Status</Label>
                                <select
                                    id="task-status"
                                    className={fieldClass}
                                    value={taskStatus}
                                    onChange={(e) => {
                                        // The <select> only offers our 3 statuses.
                                        const newStatus = e.target
                                            .value as TaskStatus;
                                        setTaskStatus(newStatus);
                                    }}
                                >
                                    {STATUSES.map((status) => (
                                        <option key={status} value={status}>
                                            {STATUS_LABELS[status]}
                                        </option>
                                    ))}
                                </select>
                                <InputError
                                    message={firstError(taskErrors, 'status')}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="task-due-date">Due date</Label>
                                <Input
                                    id="task-due-date"
                                    type="date"
                                    value={taskDueDate}
                                    onChange={(e) =>
                                        setTaskDueDate(e.target.value)
                                    }
                                />
                                <InputError
                                    message={firstError(taskErrors, 'due_date')}
                                />
                            </div>

                            <div className="grid gap-2">
                                <Label htmlFor="task-assignee">Assign to</Label>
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
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setTaskFormOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={savingTask}>
                                {savingTask ? (
                                    <Spinner />
                                ) : (
                                    <Plus className="size-4" />
                                )}
                                Add task
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>

            {/* "Members" popup */}
            <Dialog open={membersOpen} onOpenChange={setMembersOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>Members</DialogTitle>
                        <DialogDescription>
                            {members.length}{' '}
                            {members.length === 1 ? 'person' : 'people'} can see
                            and work on this project.
                        </DialogDescription>
                    </DialogHeader>

                    <ul className="-mx-2 flex max-h-72 flex-col overflow-y-auto">
                        {members.map((member) => (
                            <MemberRow
                                key={member.id}
                                member={member}
                                isOwner={member.id === project.owner_id}
                            />
                        ))}
                    </ul>

                    {/* Only the owner can add members */}
                    {isOwner && (
                        <form
                            onSubmit={handleAddMember}
                            className="grid gap-2 border-t pt-4"
                        >
                            <Label htmlFor="member-email">
                                Add a member by email
                            </Label>
                            <div className="flex gap-2">
                                <Input
                                    id="member-email"
                                    type="email"
                                    value={memberEmail}
                                    onChange={(e) =>
                                        setMemberEmail(e.target.value)
                                    }
                                    placeholder="name@example.com"
                                />
                                <Button type="submit" disabled={savingMember}>
                                    {savingMember ? (
                                        <Spinner />
                                    ) : (
                                        <UserPlus className="size-4" />
                                    )}
                                    Add
                                </Button>
                            </div>
                            <InputError
                                message={firstError(memberErrors, 'email')}
                            />
                        </form>
                    )}
                </DialogContent>
            </Dialog>
        </>
    );
}

// The first few member avatars overlapping, then "+N".
function AvatarStack({ members }: { members: Member[] }) {
    const getInitials = useInitials();
    const shownMembers = members.slice(0, MAX_AVATARS);
    const extraMembers = members.length - shownMembers.length;

    return (
        <span className="flex -space-x-2">
            {shownMembers.map((member) => (
                <Avatar
                    key={member.id}
                    className="size-7 border-2 border-card"
                    title={member.name}
                >
                    <AvatarFallback className="text-[10px] font-medium">
                        {getInitials(member.name)}
                    </AvatarFallback>
                </Avatar>
            ))}
            {extraMembers > 0 && (
                <Avatar className="size-7 border-2 border-card">
                    <AvatarFallback className="text-[10px] font-medium">
                        +{extraMembers}
                    </AvatarFallback>
                </Avatar>
            )}
        </span>
    );
}

// One person in the "Members" popup.
function MemberRow({ member, isOwner }: { member: Member; isOwner: boolean }) {
    const getInitials = useInitials();

    return (
        <li className="flex items-center gap-3 rounded-md px-2 py-2">
            <Avatar className="size-9">
                <AvatarFallback className="text-xs font-medium">
                    {getInitials(member.name)}
                </AvatarFallback>
            </Avatar>
            <div className="min-w-0 flex-1">
                <p className="truncate text-sm font-medium">{member.name}</p>
                <p className="truncate text-xs text-muted-foreground">
                    {member.email}
                </p>
            </div>
            {isOwner && <Badge variant="secondary">Owner</Badge>}
        </li>
    );
}

type BoardColumnProps = {
    status: TaskStatus;
    tasks: Task[];
    today: string;
    onAddTask: (status: TaskStatus) => void;
    onStatusChange: (task: Task, status: TaskStatus) => void;
    onDelete: (task: Task) => void;
};

// One column of the board ("To do", "In progress" or "Done").
function BoardColumn({
    status,
    tasks,
    today,
    onAddTask,
    onStatusChange,
    onDelete,
}: BoardColumnProps) {
    const tint = statusTint(status, 6);

    return (
        <section
            className="flex flex-col overflow-hidden rounded-xl border bg-card"
            // A light layer of the status color on top of the card color.
            style={{ backgroundImage: `linear-gradient(${tint}, ${tint})` }}
        >
            {/* Colored line at the top of the column */}
            <div
                className="h-1"
                style={{ backgroundColor: STATUS_COLORS[status] }}
            />

            <header className="flex items-center justify-between px-4 pt-3 pb-2">
                <h2 className="flex items-center gap-2 text-sm font-semibold">
                    <span
                        className="size-2.5 rounded-full"
                        style={{ backgroundColor: STATUS_COLORS[status] }}
                    />
                    {STATUS_LABELS[status]}
                </h2>
                <span
                    className="rounded-full px-2 py-0.5 text-xs font-semibold tabular-nums"
                    style={{ backgroundColor: statusTint(status, 16) }}
                >
                    {tasks.length}
                </span>
            </header>

            <div className="flex flex-col gap-3 px-3 pb-3">
                {tasks.length === 0 && (
                    <p className="rounded-lg border border-dashed bg-card/60 py-8 text-center text-sm text-muted-foreground">
                        No tasks here yet
                    </p>
                )}

                {tasks.map((task) => (
                    <TaskCard
                        key={task.id}
                        task={task}
                        isOverdue={isTaskOverdue(task, today)}
                        onStatusChange={onStatusChange}
                        onDelete={onDelete}
                    />
                ))}

                <button
                    type="button"
                    onClick={() => onAddTask(status)}
                    className="flex items-center justify-center gap-1.5 rounded-lg py-2 text-sm text-muted-foreground transition-colors hover:bg-card hover:text-foreground"
                >
                    <Plus className="size-4" />
                    Add task
                </button>
            </div>
        </section>
    );
}

type TaskCardProps = {
    task: Task;
    isOverdue: boolean;
    onStatusChange: (task: Task, status: TaskStatus) => void;
    onDelete: (task: Task) => void;
};

// One task on the board.
function TaskCard({
    task,
    isOverdue,
    onStatusChange,
    onDelete,
}: TaskCardProps) {
    const getInitials = useInitials();

    return (
        <article className="flex flex-col gap-3 rounded-lg border bg-card p-3.5 shadow-xs transition-shadow hover:shadow-md">
            <div className="flex items-start justify-between gap-2">
                <p className="text-sm leading-snug font-medium">{task.title}</p>
                <Button
                    variant="ghost"
                    size="icon"
                    className="-mt-1 -mr-1 size-7 shrink-0 text-muted-foreground hover:text-red-600"
                    onClick={() => onDelete(task)}
                    aria-label="Delete task"
                >
                    <Trash2 className="size-4" />
                </Button>
            </div>

            {task.description && (
                <p className="line-clamp-2 text-xs text-muted-foreground">
                    {task.description}
                </p>
            )}

            <div className="flex flex-wrap items-center justify-between gap-2">
                {/* Assignee */}
                {task.assignee ? (
                    <span className="flex min-w-0 items-center gap-1.5 text-xs">
                        <Avatar className="size-6">
                            <AvatarFallback className="text-[9px] font-medium">
                                {getInitials(task.assignee.name)}
                            </AvatarFallback>
                        </Avatar>
                        <span className="truncate">{task.assignee.name}</span>
                    </span>
                ) : (
                    <span className="text-xs text-muted-foreground">
                        Unassigned
                    </span>
                )}

                {/* Due date */}
                {task.due_date && (
                    <span
                        className={cn(
                            'flex items-center gap-1 rounded-full px-2 py-0.5 text-xs whitespace-nowrap',
                            isOverdue
                                ? 'bg-red-100 font-medium text-red-700 dark:bg-red-950 dark:text-red-300'
                                : 'bg-muted text-muted-foreground',
                        )}
                    >
                        {isOverdue ? (
                            <AlertTriangle className="size-3" />
                        ) : (
                            <CalendarDays className="size-3" />
                        )}
                        {formatDate(task.due_date)}
                    </span>
                )}
            </div>

            {/* Move to another status */}
            <select
                className={fieldClass + ' h-8 py-1 text-xs'}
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
        </article>
    );
}

ShowProject.layout = {
    breadcrumbs: [
        {
            title: 'Projects',
            href: projectsIndex(),
        },
        {
            title: 'Project',
            href: '#',
        },
    ],
};
