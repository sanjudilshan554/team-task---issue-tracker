import { STATUS_COLORS, statusTint } from '@/lib/tasks';
import { cn } from '@/lib/utils';
import { STATUS_LABELS } from '@/types/project';
import type { TaskStatus } from '@/types/project';

type Props = {
    status: TaskStatus;
    className?: string;
};

// A small pill like "● In progress": a colored dot on a lightly tinted
// background. The text stays in the normal text color, so it is always
// readable and the status never depends on color alone.
export default function StatusBadge({ status, className }: Props) {
    return (
        <span
            className={cn(
                'inline-flex items-center gap-1.5 rounded-full px-2.5 py-0.5 text-xs font-medium whitespace-nowrap text-foreground',
                className,
            )}
            style={{ backgroundColor: statusTint(status, 14) }}
        >
            <span
                className="size-1.5 rounded-full"
                style={{ backgroundColor: STATUS_COLORS[status] }}
            />
            {STATUS_LABELS[status]}
        </span>
    );
}
