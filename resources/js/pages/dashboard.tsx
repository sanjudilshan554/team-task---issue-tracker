import { Head, Link, usePage } from '@inertiajs/react';
import {
    AlertTriangle,
    ArrowRight,
    CalendarDays,
    CircleCheck,
    FolderKanban,
    ListChecks,
    Plus,
} from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { useEffect, useState } from 'react';
import { Button } from '@/components/ui/button';
import { Card } from '@/components/ui/card';
import { Skeleton } from '@/components/ui/skeleton';
import { api, errorMessage } from '@/lib/api';
import PageLoader from '@/components/page-loader';
import {
    formatDate,
    isTaskOverdue,
    STATUS_COLORS,
    STATUSES,
    todayString,
} from '@/lib/tasks';
import { cn } from '@/lib/utils';
import { dashboard, myTasks } from '@/routes';
import { index as projectsIndex } from '@/routes/projects';
import { STATUS_LABELS } from '@/types/project';
import type { DashboardData, Project, TaskStatus } from '@/types/project';

// How many projects to show in "Project progress".
const MAX_PROJECTS = 5;

// "Good morning" / "Good afternoon" / "Good evening" for the current time.
function greeting(): string {
    const hour = new Date().getHours();

    if (hour < 12) {
        return 'Good morning';
    }

    if (hour < 17) {
        return 'Good afternoon';
    }

    return 'Good evening';
}

// A part of a whole as a whole-number percentage (0 when the whole is 0).
function percentOf(part: number, whole: number): number {
    if (whole === 0) {
        return 0;
    }

    return Math.round((part / whole) * 100);
}

export default function Dashboard() {
    const { auth } = usePage().props;

    const [stats, setStats] = useState<DashboardData | null>(null);
    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');

    // Load the numbers and the projects once when the page opens.
    useEffect(() => {
        async function loadDashboard() {
            try {
                const statsData = await api<DashboardData>('GET', '/dashboard');
                const projectsData = await api<Project[]>('GET', '/projects');
                setStats(statsData);
                setProjects(projectsData);
            } catch (error) {
                setLoadError(errorMessage(error));
            } finally {
                setLoading(false);
            }
        }

        // "void" means: start it, but we don't need to wait for it here.
        void loadDashboard();
    }, []);

    const firstName = auth.user.name.split(' ')[0];

    const todayLabel = new Date().toLocaleDateString(undefined, {
        weekday: 'long',
        day: 'numeric',
        month: 'long',
    });

    return (
        <>
            <Head title="Dashboard" />
            <PageLoader show={loading} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Greeting + quick actions */}
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <p className="text-sm text-muted-foreground">
                            {todayLabel}
                        </p>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            {greeting()}, {firstName}
                        </h1>
                    </div>

                    <div className="flex flex-wrap gap-2">
                        <Button variant="outline" asChild>
                            <Link href={myTasks()}>
                                <ListChecks className="size-4" />
                                My tasks
                            </Link>
                        </Button>
                        <Button asChild>
                            <Link href={projectsIndex.url() + '?new=1'}>
                                <Plus className="size-4" />
                                New project
                            </Link>
                        </Button>
                    </div>
                </div>

                {loadError && (
                    <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
                        {loadError}
                    </p>
                )}

                {loading && <DashboardSkeleton />}

                {!loading && stats && (
                    <DashboardContent stats={stats} projects={projects} />
                )}
            </div>
        </>
    );
}

// Grey placeholders in the same layout as the real content.
function DashboardSkeleton() {
    return (
        <>
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                {[1, 2, 3, 4].map((n) => (
                    <Skeleton key={n} className="h-[92px] rounded-xl" />
                ))}
            </div>
            <div className="grid gap-4 lg:grid-cols-3">
                <Skeleton className="h-[260px] rounded-xl" />
                <Skeleton className="h-[260px] rounded-xl lg:col-span-2" />
            </div>
            <Skeleton className="h-[220px] rounded-xl" />
        </>
    );
}

type DashboardContentProps = {
    stats: DashboardData;
    projects: Project[];
};

function DashboardContent({ stats, projects }: DashboardContentProps) {
    const totalTasks =
        stats.tasks.todo + stats.tasks.in_progress + stats.tasks.done;
    const donePercent = percentOf(stats.tasks.done, totalTasks);

    return (
        <>
            {/* Key numbers. Each tile links to the page with the details. */}
            <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-4">
                <StatTile
                    icon={FolderKanban}
                    label="Projects"
                    value={stats.projects_count}
                    hint="View all projects"
                    href={projectsIndex.url()}
                />
                <StatTile
                    icon={ListChecks}
                    label="My open tasks"
                    value={stats.my_open_tasks}
                    hint="Assigned to you"
                    href={myTasks.url()}
                />
                <StatTile
                    icon={CircleCheck}
                    label="Completed"
                    value={donePercent + '%'}
                    hint={
                        stats.tasks.done + ' of ' + totalTasks + ' tasks done'
                    }
                />
                <StatTile
                    icon={AlertTriangle}
                    label="Overdue"
                    value={stats.tasks.overdue}
                    hint={
                        stats.tasks.overdue > 0
                            ? 'Need attention'
                            : 'Nothing overdue'
                    }
                    danger={stats.tasks.overdue > 0}
                />
            </div>

            <div className="grid gap-4 lg:grid-cols-3">
                <StatusChart tasks={stats.tasks} total={totalTasks} />
                <DeadlinesCard stats={stats} />
            </div>

            <ProjectProgressCard projects={projects} />
        </>
    );
}

type StatTileProps = {
    icon: LucideIcon;
    label: string;
    value: number | string;
    hint: string;
    href?: string;
    danger?: boolean;
};

// One number tile. With `href`, the whole tile is a link.
function StatTile({ icon, label, value, hint, href, danger }: StatTileProps) {
    // React components must start with a capital letter to be used as <Icon />.
    const Icon = icon;

    const content = (
        <Card
            className={cn(
                'h-full gap-0 py-0 transition-all',
                href &&
                    'group-hover:border-foreground/20 group-hover:shadow-md',
            )}
        >
            <div className="flex items-center gap-4 p-4">
                <div
                    className={cn(
                        'flex size-11 shrink-0 items-center justify-center rounded-lg',
                        danger
                            ? 'bg-red-100 text-red-600 dark:bg-red-950 dark:text-red-400'
                            : 'bg-muted text-foreground',
                    )}
                >
                    <Icon className="size-5" />
                </div>
                <div className="min-w-0 flex-1">
                    <p className="text-sm text-muted-foreground">{label}</p>
                    <p
                        className={cn(
                            'text-2xl leading-tight font-semibold tabular-nums',
                            danger && 'text-red-600 dark:text-red-400',
                        )}
                    >
                        {value}
                    </p>
                    <p className="truncate text-xs text-muted-foreground">
                        {hint}
                    </p>
                </div>
                {href && (
                    <ArrowRight className="size-4 text-muted-foreground transition-transform group-hover:translate-x-0.5 group-hover:text-foreground" />
                )}
            </div>
        </Card>
    );

    if (href) {
        return (
            <Link
                href={href}
                className="group block rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
            >
                {content}
            </Link>
        );
    }

    return content;
}

type StatusChartProps = {
    tasks: DashboardData['tasks'];
    total: number;
};

// "Tasks by status": one bar split into To do / In progress / Done,
// with a legend that shows the exact numbers.
function StatusChart({ tasks, total }: StatusChartProps) {
    // The status the mouse is over (bar segment or legend row), if any.
    const [hovered, setHovered] = useState<TaskStatus | null>(null);

    return (
        <Card className="gap-0 py-0">
            <div className="border-b px-5 py-4">
                <h2 className="font-semibold">Tasks by status</h2>
                <p className="text-sm text-muted-foreground">
                    {total} {total === 1 ? 'task' : 'tasks'} across your
                    projects
                </p>
            </div>

            <div className="flex flex-col gap-5 p-5">
                {total === 0 && (
                    <p className="py-6 text-center text-sm text-muted-foreground">
                        No tasks yet.
                    </p>
                )}

                {total > 0 && (
                    <>
                        {/* The bar. A 2px gap separates the parts. */}
                        <div
                            className="flex h-4 gap-0.5"
                            role="img"
                            aria-label={
                                'To do ' +
                                tasks.todo +
                                ', In progress ' +
                                tasks.in_progress +
                                ', Done ' +
                                tasks.done
                            }
                        >
                            {STATUSES.map((status) => {
                                const count = tasks[status];

                                if (count === 0) {
                                    return null;
                                }

                                return (
                                    <div
                                        key={status}
                                        className={cn(
                                            'h-full rounded-[4px] transition-opacity',
                                            hovered !== null &&
                                                hovered !== status &&
                                                'opacity-30',
                                        )}
                                        style={{
                                            width:
                                                percentOf(count, total) + '%',
                                            backgroundColor:
                                                STATUS_COLORS[status],
                                        }}
                                        onMouseEnter={() => setHovered(status)}
                                        onMouseLeave={() => setHovered(null)}
                                        title={
                                            STATUS_LABELS[status] +
                                            ': ' +
                                            count +
                                            ' (' +
                                            percentOf(count, total) +
                                            '%)'
                                        }
                                    />
                                );
                            })}
                        </div>

                        {/* Legend with the exact numbers */}
                        <ul className="flex flex-col gap-1">
                            {STATUSES.map((status) => (
                                <li
                                    key={status}
                                    onMouseEnter={() => setHovered(status)}
                                    onMouseLeave={() => setHovered(null)}
                                    className={cn(
                                        'flex items-center gap-3 rounded-md px-2 py-1.5 text-sm transition-colors',
                                        hovered === status && 'bg-muted',
                                    )}
                                >
                                    <span
                                        className="size-3 shrink-0 rounded-[3px]"
                                        style={{
                                            backgroundColor:
                                                STATUS_COLORS[status],
                                        }}
                                    />
                                    <span className="flex-1">
                                        {STATUS_LABELS[status]}
                                    </span>
                                    <span className="font-medium tabular-nums">
                                        {tasks[status]}
                                    </span>
                                    <span className="w-10 text-right text-muted-foreground tabular-nums">
                                        {percentOf(tasks[status], total)}%
                                    </span>
                                </li>
                            ))}
                        </ul>
                    </>
                )}
            </div>
        </Card>
    );
}

// "Upcoming deadlines": the next open tasks with a due date.
function DeadlinesCard({ stats }: { stats: DashboardData }) {
    const today = todayString();

    return (
        <Card className="gap-0 py-0 lg:col-span-2">
            <div className="flex items-center justify-between gap-4 border-b px-5 py-4">
                <div>
                    <h2 className="font-semibold">Upcoming deadlines</h2>
                    <p className="text-sm text-muted-foreground">
                        Open tasks with a due date, soonest first
                    </p>
                </div>
                <Link
                    href={myTasks()}
                    className="flex shrink-0 items-center gap-1 text-sm font-medium hover:underline"
                >
                    My tasks <ArrowRight className="size-4" />
                </Link>
            </div>

            {stats.deadlines.length === 0 && (
                <p className="px-5 py-10 text-center text-sm text-muted-foreground">
                    No upcoming deadlines. 🎉
                </p>
            )}

            {stats.deadlines.length > 0 && (
                <ul className="divide-y">
                    {stats.deadlines.map((task) => {
                        const overdue = isTaskOverdue(task, today);

                        let dueText = '';

                        if (task.due_date === today) {
                            dueText = 'Today';
                        } else if (task.due_date) {
                            dueText = formatDate(task.due_date);
                        }

                        return (
                            <li key={task.id}>
                                <Link
                                    href={'/projects/' + task.project_id}
                                    className="flex items-center gap-4 px-5 py-3 transition-colors hover:bg-muted/50"
                                >
                                    <div className="min-w-0 flex-1">
                                        <p className="truncate text-sm font-medium">
                                            {task.title}
                                        </p>
                                        <p className="truncate text-xs text-muted-foreground">
                                            {task.project?.title}
                                            {' · '}
                                            {task.assignee
                                                ? task.assignee.name
                                                : 'Unassigned'}
                                        </p>
                                    </div>

                                    <span
                                        className={cn(
                                            'flex shrink-0 items-center gap-1.5 rounded-full px-2.5 py-1 text-xs font-medium',
                                            overdue
                                                ? 'bg-red-100 text-red-700 dark:bg-red-950 dark:text-red-300'
                                                : 'bg-muted text-muted-foreground',
                                        )}
                                    >
                                        {overdue ? (
                                            <AlertTriangle className="size-3.5" />
                                        ) : (
                                            <CalendarDays className="size-3.5" />
                                        )}
                                        {overdue ? 'Overdue · ' : ''}
                                        {dueText}
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </Card>
    );
}

// "Project progress": each project with a progress bar.
function ProjectProgressCard({ projects }: { projects: Project[] }) {
    const shownProjects = projects.slice(0, MAX_PROJECTS);

    return (
        <Card className="gap-0 py-0">
            <div className="flex items-center justify-between gap-4 border-b px-5 py-4">
                <div>
                    <h2 className="font-semibold">Project progress</h2>
                    <p className="text-sm text-muted-foreground">
                        Share of tasks done in each project
                    </p>
                </div>
                <Link
                    href={projectsIndex()}
                    className="flex shrink-0 items-center gap-1 text-sm font-medium hover:underline"
                >
                    All projects <ArrowRight className="size-4" />
                </Link>
            </div>

            {projects.length === 0 && (
                <div className="flex flex-col items-center gap-3 px-5 py-10 text-center">
                    <p className="text-sm text-muted-foreground">
                        You're not in any project yet.
                    </p>
                    <Button asChild size="sm">
                        <Link href={projectsIndex.url() + '?new=1'}>
                            <Plus className="size-4" />
                            Create your first project
                        </Link>
                    </Button>
                </div>
            )}

            {shownProjects.length > 0 && (
                <ul className="divide-y">
                    {shownProjects.map((project) => {
                        const total = project.tasks_count ?? 0;
                        const done = project.done_tasks_count ?? 0;
                        const percent = percentOf(done, total);

                        return (
                            <li key={project.id}>
                                <Link
                                    href={'/projects/' + project.id}
                                    className="grid items-center gap-x-6 gap-y-2 px-5 py-3.5 transition-colors hover:bg-muted/50 sm:grid-cols-[minmax(0,1fr)_minmax(0,2fr)_auto]"
                                >
                                    <span className="truncate text-sm font-medium">
                                        {project.title}
                                    </span>

                                    <div
                                        className="h-2 overflow-hidden rounded-full bg-muted"
                                        role="progressbar"
                                        aria-valuenow={percent}
                                        aria-valuemin={0}
                                        aria-valuemax={100}
                                        aria-label={project.title + ' progress'}
                                    >
                                        <div
                                            className="h-full rounded-full bg-primary"
                                            style={{ width: percent + '%' }}
                                        />
                                    </div>

                                    <span className="text-xs text-muted-foreground tabular-nums sm:w-28 sm:text-right">
                                        {done}/{total} done · {percent}%
                                    </span>
                                </Link>
                            </li>
                        );
                    })}
                </ul>
            )}
        </Card>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'Dashboard',
            href: dashboard(),
        },
    ],
};
