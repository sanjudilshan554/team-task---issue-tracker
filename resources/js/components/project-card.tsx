import { Link } from '@inertiajs/react';
import { ArrowUpRight, FolderKanban, ListChecks } from 'lucide-react';
import { Avatar, AvatarFallback } from '@/components/ui/avatar';
import { Badge } from '@/components/ui/badge';
import { Card } from '@/components/ui/card';
import { useInitials } from '@/hooks/use-initials';
import type { Project } from '@/types/project';

// How many member avatars to show before "+N".
const MAX_AVATARS = 3;

type Props = {
    project: Project;
    currentUserId: number;
};

export default function ProjectCard({ project, currentUserId }: Props) {
    const getInitials = useInitials();

    // Progress: how many tasks are done, as a percentage.
    const total = project.tasks_count ?? 0;
    const done = project.done_tasks_count ?? 0;
    let percent = 0;

    if (total > 0) {
        percent = Math.round((done / total) * 100);
    }

    // Members: show the first few avatars, then "+N" for the rest.
    const members = project.members ?? [];
    const memberCount = project.members_count ?? members.length;
    const shownMembers = members.slice(0, MAX_AVATARS);
    const extraMembers = memberCount - shownMembers.length;

    const isOwner = project.owner_id === currentUserId;

    return (
        <Link
            href={`/projects/${project.id}`}
            className="group block rounded-xl outline-none focus-visible:ring-[3px] focus-visible:ring-ring/50"
        >
            <Card className="h-full gap-0 py-0 transition-all duration-200 group-hover:-translate-y-0.5 group-hover:border-foreground/20 group-hover:shadow-lg">
                <div className="flex flex-1 flex-col gap-5 p-5">
                    {/* Icon + role */}
                    <div className="flex items-start justify-between gap-3">
                        <div className="flex size-10 shrink-0 items-center justify-center rounded-lg bg-primary text-primary-foreground shadow-sm">
                            <FolderKanban className="size-5" />
                        </div>
                        <Badge variant={isOwner ? 'default' : 'secondary'}>
                            {isOwner ? 'Owner' : 'Member'}
                        </Badge>
                    </div>

                    {/* Title + description */}
                    <div className="space-y-1.5">
                        <h3 className="line-clamp-1 text-base leading-tight font-semibold">
                            {project.title}
                        </h3>
                        <p className="line-clamp-2 min-h-10 text-sm text-muted-foreground">
                            {project.description || 'No description'}
                        </p>
                    </div>

                    {/* Progress */}
                    <div className="mt-auto space-y-2">
                        <div className="flex items-center justify-between text-xs">
                            <span className="text-muted-foreground">
                                Progress
                            </span>
                            <span className="font-medium tabular-nums">
                                {percent}%
                            </span>
                        </div>
                        <div
                            className="h-1.5 overflow-hidden rounded-full bg-muted"
                            role="progressbar"
                            aria-valuenow={percent}
                            aria-valuemin={0}
                            aria-valuemax={100}
                            aria-label={`${project.title} progress`}
                        >
                            <div
                                className="h-full rounded-full bg-primary transition-[width] duration-500"
                                style={{ width: `${percent}%` }}
                            />
                        </div>
                    </div>
                </div>

                {/* Footer: members + task count */}
                <div className="flex items-center justify-between gap-3 border-t px-5 py-3">
                    <div className="flex items-center -space-x-2">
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
                    </div>

                    <div className="flex items-center gap-3 text-xs text-muted-foreground">
                        <span className="flex items-center gap-1.5 tabular-nums">
                            <ListChecks className="size-4" />
                            {done}/{total} {total === 1 ? 'task' : 'tasks'}
                        </span>
                        <ArrowUpRight className="size-4 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5 group-hover:text-foreground" />
                    </div>
                </div>
            </Card>
        </Link>
    );
}
