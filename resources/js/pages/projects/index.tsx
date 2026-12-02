import { Head, usePage } from '@inertiajs/react';
import { FolderKanban, Plus, Search } from 'lucide-react';
import { useEffect, useState } from 'react';
import type { FormEvent } from 'react';
import { toast } from 'sonner';
import InputError from '@/components/input-error';
import PageLoader from '@/components/page-loader';
import ProjectCard from '@/components/project-card';
import { Button } from '@/components/ui/button';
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
import { Skeleton } from '@/components/ui/skeleton';
import { Spinner } from '@/components/ui/spinner';
import { api, ApiError, errorMessage, firstError } from '@/lib/api';
import type { ValidationErrors } from '@/lib/api';
import { index as projectsIndex } from '@/routes/projects';
import type { Project } from '@/types/project';

const textareaClass =
    'w-full resize-none rounded-md border border-input bg-transparent px-3 py-2 text-sm shadow-xs outline-none placeholder:text-muted-foreground focus-visible:border-ring focus-visible:ring-[3px] focus-visible:ring-ring/50';

export default function ProjectsIndex() {
    const { auth } = usePage().props;

    const [projects, setProjects] = useState<Project[]>([]);
    const [loading, setLoading] = useState(true);
    const [loadError, setLoadError] = useState('');
    const [search, setSearch] = useState('');

    // "New project" popup. The dashboard links here with "?new=1"
    // to open the popup straight away.
    const startWithForm = window.location.search.includes('new=1');
    const [formOpen, setFormOpen] = useState(startWithForm);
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

    // The projects whose title matches the search box (not case-sensitive).
    const searchText = search.trim().toLowerCase();
    const visibleProjects: Project[] = [];

    for (const project of projects) {
        if (project.title.toLowerCase().includes(searchText)) {
            visibleProjects.push(project);
        }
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
            setFormOpen(false);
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
            <Head title="Projects" />
            <PageLoader show={loading} />

            <div className="flex flex-1 flex-col gap-6 p-4 md:p-6">
                {/* Page header */}
                <div className="flex flex-wrap items-end justify-between gap-4">
                    <div>
                        <h1 className="text-2xl font-semibold tracking-tight">
                            Projects
                        </h1>
                        <p className="text-sm text-muted-foreground">
                            Projects you are a member of.
                        </p>
                    </div>

                    <Button onClick={() => setFormOpen(true)}>
                        <Plus className="size-4" />
                        New project
                    </Button>
                </div>

                {/* Search */}
                <div className="relative max-w-sm">
                    <Search className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-muted-foreground" />
                    <Input
                        value={search}
                        onChange={(e) => setSearch(e.target.value)}
                        placeholder="Search projects..."
                        className="bg-card pl-9"
                        aria-label="Search projects"
                    />
                </div>

                {loadError && (
                    <p className="rounded-lg border border-destructive/30 bg-destructive/5 p-4 text-sm text-destructive">
                        {loadError}
                    </p>
                )}

                {/* Grey placeholder cards while loading */}
                {loading && (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {[1, 2, 3].map((n) => (
                            <Skeleton
                                key={n}
                                className="h-[236px] rounded-xl"
                            />
                        ))}
                    </div>
                )}

                {/* No projects at all */}
                {!loading && !loadError && projects.length === 0 && (
                    <div className="flex flex-col items-center justify-center gap-3 rounded-xl border border-dashed bg-card px-6 py-16 text-center">
                        <div className="flex size-12 items-center justify-center rounded-xl bg-muted">
                            <FolderKanban className="size-6 text-muted-foreground" />
                        </div>
                        <div className="space-y-1">
                            <p className="font-medium">No projects yet</p>
                            <p className="text-sm text-muted-foreground">
                                Create your first project, or ask a teammate to
                                add you.
                            </p>
                        </div>
                        <Button onClick={() => setFormOpen(true)}>
                            <Plus className="size-4" />
                            New project
                        </Button>
                    </div>
                )}

                {/* Projects exist, but none match the search */}
                {!loading &&
                    projects.length > 0 &&
                    visibleProjects.length === 0 && (
                        <p className="py-10 text-center text-sm text-muted-foreground">
                            No projects match "{search}".
                        </p>
                    )}

                {!loading && visibleProjects.length > 0 && (
                    <div className="grid gap-4 sm:grid-cols-2 xl:grid-cols-3">
                        {visibleProjects.map((project) => (
                            <ProjectCard
                                key={project.id}
                                project={project}
                                currentUserId={auth.user.id}
                            />
                        ))}
                    </div>
                )}
            </div>

            {/* "New project" popup */}
            <Dialog open={formOpen} onOpenChange={setFormOpen}>
                <DialogContent>
                    <DialogHeader>
                        <DialogTitle>New project</DialogTitle>
                        <DialogDescription>
                            You will be the owner of this project.
                        </DialogDescription>
                    </DialogHeader>

                    <form onSubmit={handleCreateProject} className="grid gap-4">
                        <div className="grid gap-2">
                            <Label htmlFor="title">Title</Label>
                            <Input
                                id="title"
                                value={title}
                                onChange={(e) => setTitle(e.target.value)}
                                placeholder="e.g. Ceylon Tours Website"
                                autoFocus
                            />
                            <InputError message={firstError(errors, 'title')} />
                        </div>

                        <div className="grid gap-2">
                            <Label htmlFor="description">Description</Label>
                            <textarea
                                id="description"
                                rows={3}
                                className={textareaClass}
                                value={description}
                                onChange={(e) => setDescription(e.target.value)}
                                placeholder="What is this project about?"
                            />
                            <InputError
                                message={firstError(errors, 'description')}
                            />
                        </div>

                        <DialogFooter>
                            <Button
                                type="button"
                                variant="outline"
                                onClick={() => setFormOpen(false)}
                            >
                                Cancel
                            </Button>
                            <Button type="submit" disabled={saving}>
                                {saving ? (
                                    <Spinner />
                                ) : (
                                    <Plus className="size-4" />
                                )}
                                Create project
                            </Button>
                        </DialogFooter>
                    </form>
                </DialogContent>
            </Dialog>
        </>
    );
}

ProjectsIndex.layout = {
    breadcrumbs: [
        {
            title: 'Projects',
            href: projectsIndex(),
        },
    ],
};
