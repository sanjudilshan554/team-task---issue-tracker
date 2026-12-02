import { Head, usePage } from '@inertiajs/react';
import { CircleCheck, FolderKanban, ListTodo, Plus } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import type { LucideIcon } from 'lucide-react';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import ProjectCard from '@/components/project-card';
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
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { api, ApiError, errorMessage, firstError } from '@/lib/api';
import type { ValidationErrors } from '@/lib/api';
import { dashboard } from '@/routes';
import type { Project } from '@/types/project';

const textareaClass =
    'w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

type StatTileProps = {
    icon: LucideIcon;
    label: string;
    value: number | string;
    hint?: string;
};

// One small summary tile at the top of the page.
function StatTile({ icon, label, value, hint }: StatTileProps) {
    // React components must start with a capital letter to be used as <Icon />.
    const Icon = icon;

    return (
        <Card className="gap-0 py-0">
            <div className="flex items-center gap-4 p-4">
                <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-muted text-foreground">
                    <Icon className="size-5" />
                </div>
                <div className="min-w-0">
                    <p className="text-sm text-muted-foreground">{label}</p>
                    <p className="text-2xl leading-tight font-semibold tabular-nums">
                        {value}
                        {hint && (
                            <span className="ml-1.5 text-sm font-normal text-muted-foreground">
                                {hint}
                            </span>
                        )}
                    </p>
                </div>
            </div>
        </Card>
    );
}

export default function Dashboard() {
    const { auth } = usePage().props;

    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');

    // "Create project" form
    const [title, setTitle] = useState('');
    const [description, setDescription] = useState('');
    const [errors, setErrors] = useState<ValidationErrors>({});
    const [saving, setSaving] = useState(false);

    // Load the projects once when the page opens.
    useEffect(() => {
        async function loadProjects() {
            try {
                const data = await api<Project[]>('GET', '/projects');
                setProjects(data);
            } catch (error) {
                setLoadError(errorMessage(error));
            } finally {
                setLoading(false);
            }
        }

        // "void" means: start it, but we don't need to wait for it here.
        void loadProjects();
    }, []);

    // Numbers for the summary tiles: add up the counts of every project.
    let totalTasks = 0;
    let doneTasks = 0;

    for (const project of projects) {
        totalTasks += project.tasks_count ?? 0;
        doneTasks += project.done_tasks_count ?? 0;
    }

    // Percentage of tasks that are done (0 when there are no tasks,
    // so we never divide by zero).
    let donePercent = 0;

    if (totalTasks > 0) {
        donePercent = Math.round((doneTasks / totalTasks) * 100);
    }

    async function handleCreateProject(event: FormEvent) {
        event.preventDefault();
        setSaving(true);
        setErrors({});

        try {
            const project = await api<Project>('POST', '/projects', {
                title: title,
                description: description,
            });

            // A new project has no tasks yet, and the creator is its only member.
            project.tasks_count = 0;
            project.done_tasks_count = 0;
            project.members_count = 1;
            project.members = [
                {
                    id: auth.user.id,
                    name: auth.user.name,
                    email: auth.user.email,
                },
            ];

            // Show the new project first in the list.
            setProjects([project].concat(projects));
            setTitle('');
            setDescription('');
            toast.success('Project created.');
        } catch (error) {
            if (error instanceof ApiError && error.status === 422) {
                setErrors(error.errors);
            } else {
                toast.error(errorMessage(error));
            }
        } finally {
            setSaving(false);
        }
    }

    return (
        <>
            <Head title="My Projects" />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Page header */}
                <div>
                    <h1 className="text-2xl font-semibold tracking-tight">
                        My Projects
                    </h1>
                    <p className="text-sm text-muted-foreground">
                        Projects you are a member of.
                    </p>
                </div>

                {/* Summary */}
                <div className="grid gap-4 sm:grid-cols-3">
                    {loading ? (
                        // Three grey placeholders while loading
                        [1, 2, 3].map((n) => (
                            <Skeleton key={n} className="h-[74px] rounded-xl" />
                        ))
                    ) : (
                        <>
                            <StatTile
                                icon={FolderKanban}
                                label="Projects"
                                value={projects.length}
                            />
                            <StatTile
                                icon={ListTodo}
                                label="Open tasks"
                                value={totalTasks - doneTasks}
                                hint={`of ${totalTasks}`}
                            />
                            <StatTile
                                icon={CircleCheck}
                                label="Completed"
                                value={`${donePercent}%`}
                                hint={`${doneTasks} done`}
                            />
                        </>
                    )}
                </div>

                <div className="grid items-start gap-6 lg:grid-cols-3">
                    {/* Create project form */}
                    <Card className="lg:sticky lg:top-4">
                        <CardHeader>
                            <div className="mb-2 flex size-10 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                                <Plus className="size-5" />
                            </div>
                            <CardTitle>New project</CardTitle>
                            <CardDescription>
                                You will be the owner of this project.
                            </CardDescription>
                        </CardHeader>
                        <CardContent>
                            <form
                                onSubmit={handleCreateProject}
                                className="grid gap-4"
                            >
                                <div className="grid gap-2">
                                    <Label htmlFor="title">Title</Label>
                                    <Input
                                        id="title"
                                        value={title}
                                        onChange={(e) =>
                                            setTitle(e.target.value)
                                        }
                                        placeholder="e.g. Ceylon Tours Website"
                                    />
                                    <InputError
                                        message={firstError(errors, 'title')}
                                    />
                                </div>

                                <div className="grid gap-2">
                                    <Label htmlFor="description">
                                        Description
                                    </Label>
                                    <textarea
                                        id="description"
                                        rows={3}
                                        className={textareaClass}
                                        value={description}
                                        onChange={(e) =>
                                            setDescription(e.target.value)
                                        }
                                        placeholder="What is this project about?"
                                    />
                                    <InputError
                                        message={firstError(
                                            errors,
                                            'description',
                                        )}
                                    />
                                </div>

                                <Button
                                    type="submit"
                                    disabled={saving}
                                    className="w-full"
                                >
                                    {saving ? (
                                        <Spinner />
                                    ) : (
                                        <Plus className="size-4" />
                                    )}
                                    Create project
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    {/* Project list */}
                    <div className="flex flex-col gap-4 lg:col-span-2">
                        <div className="flex items-center justify-between">
                            <h2 className="text-sm font-medium text-muted-foreground">
                                All projects
                                {!loading && (
                                    <span className="ml-1.5 tabular-nums">
                                        · {projects.length}
                                    </span>
                                )}
                            </h2>
                        </div>

                        {loadError && (
                            <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
                                {loadError}
                            </p>
                        )}

                        {loading && (
                            <div className="grid gap-4 sm:grid-cols-2">
                                {[1, 2].map((n) => (
                                    <Skeleton
                                        key={n}
                                        className="h-[236px] rounded-xl"
                                    />
                                ))}
                            </div>
                        )}

                        {!loading && !loadError && projects.length === 0 && (
                            <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed px-6 py-16 text-center">
                                <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
                                    <FolderKanban className="size-6 text-muted-foreground" />
                                </div>
                                <div className="space-y-1">
                                    <p className="font-medium">
                                        No projects yet
                                    </p>
                                    <p className="text-sm text-muted-foreground">
                                        Create your first project with the form,
                                        or ask a teammate to add you.
                                    </p>
                                </div>
                            </div>
                        )}

                        {!loading && projects.length > 0 && (
                            <div className="grid gap-4 sm:grid-cols-2">
                                {projects.map((project) => (
                                    <ProjectCard
                                        key={project.id}
                                        project={project}
                                        currentUserId={auth.user.id}
                                    />
                                ))}
                            </div>
                        )}
                    </div>
                </div>
            </div>
        </>
    );
}

Dashboard.layout = {
    breadcrumbs: [
        {
            title: 'My Projects',
            href: dashboard(),
        },
    ],
};
