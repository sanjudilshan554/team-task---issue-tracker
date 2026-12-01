import { Head, Link } from '@inertiajs/react';
import { FolderKanban, ListTodo } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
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
import { api, ApiError, errorMessage } from '@/lib/api';
import type { ValidationErrors } from '@/lib/api';
import { dashboard } from '@/routes';
import type { Project } from '@/types/project';

const textareaClass =
    'w-full rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export default function Dashboard() {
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
        api<Project[]>('GET', '/projects')
            .then((data) => setProjects(data))
            .catch((error) => setLoadError(errorMessage(error)))
            .finally(() => setLoading(false));
    }, []);

    async function handleCreateProject(event: FormEvent) {
        event.preventDefault();
        setSaving(true);
        setErrors({});

        try {
            const project = await api<Project>('POST', '/projects', {
                title: title,
                description: description,
            });

            // Show the new project first in the list.
            setProjects([{ ...project, tasks_count: 0 }, ...projects]);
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

            <div className="flex flex-1 flex-col gap-6 p-4">
                <div>
                    <h1 className="text-2xl font-semibold">My Projects</h1>
                    <p className="text-sm text-muted-foreground">
                        Projects you are a member of.
                    </p>
                </div>

                <div className="grid gap-6 lg:grid-cols-3">
                    {/* Create project form */}
                    <Card className="h-fit">
                        <CardHeader>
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
                                    <InputError message={errors.title?.[0]} />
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
                                        message={errors.description?.[0]}
                                    />
                                </div>

                                <Button type="submit" disabled={saving}>
                                    {saving && <Spinner />}
                                    Create project
                                </Button>
                            </form>
                        </CardContent>
                    </Card>

                    {/* Project list */}
                    <div className="lg:col-span-2">
                        {loading && (
                            <div className="flex items-center gap-2 text-sm text-muted-foreground">
                                <Spinner /> Loading projects...
                            </div>
                        )}

                        {loadError && (
                            <p className="text-sm text-red-600">{loadError}</p>
                        )}

                        {!loading && !loadError && projects.length === 0 && (
                            <div className="rounded-xl border border-dashed p-10 text-center text-sm text-muted-foreground">
                                You don't have any projects yet. Create your
                                first one.
                            </div>
                        )}

                        <div className="grid gap-4 sm:grid-cols-2">
                            {projects.map((project) => (
                                <Link
                                    key={project.id}
                                    href={`/projects/${project.id}`}
                                >
                                    <Card className="h-full transition hover:border-primary hover:shadow-md">
                                        <CardHeader>
                                            <CardTitle className="flex items-center gap-2">
                                                <FolderKanban className="size-5 text-muted-foreground" />
                                                {project.title}
                                            </CardTitle>
                                            <CardDescription>
                                                {project.description ||
                                                    'No description'}
                                            </CardDescription>
                                        </CardHeader>
                                        <CardContent>
                                            <p className="flex items-center gap-2 text-sm text-muted-foreground">
                                                <ListTodo className="size-4" />
                                                {project.tasks_count ?? 0}{' '}
                                                {project.tasks_count === 1
                                                    ? 'task'
                                                    : 'tasks'}
                                            </p>
                                        </CardContent>
                                    </Card>
                                </Link>
                            ))}
                        </div>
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
