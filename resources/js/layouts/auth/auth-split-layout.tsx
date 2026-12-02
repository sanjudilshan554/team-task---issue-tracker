import { Link, usePage } from '@inertiajs/react';
import AppLogoIcon from '@/components/app-logo-icon';
import AppearanceDropdown from '@/components/appearance-dropdown';
import { home } from '@/routes';
import type { AuthLayoutProps } from '@/types';

// Brand mark + app name, used on both the image panel and the mobile header.
// The mark is a frosted-glass tile with a soft blurred glow behind it.
// With `glass`, the whole brand also sits in a frosted pill (for the image panel).
type BrandProps = {
    name: string;
    glass?: boolean;
    className?: string;
};

function Brand({ name, glass = false, className = '' }: BrandProps) {
    // Build the CSS classes step by step.
    let linkClass = 'flex w-fit items-center gap-3 text-lg font-semibold';

    if (glass) {
        linkClass +=
            ' rounded-2xl border border-white/15 bg-white/10 py-2 pr-4 pl-2 shadow-xl shadow-black/20 backdrop-blur-xl';
    }

    if (className !== '') {
        linkClass += ' ' + className;
    }

    return (
        <Link href={home()} className={linkClass}>
            <span className="relative flex size-10 items-center justify-center">
                {/* soft blurred glow */}
                <span
                    aria-hidden
                    className="absolute -inset-1.5 rounded-2xl bg-white/25 blur-lg"
                />
                {/* plain tile: black in light mode, white in dark mode */}
                <span className="relative flex size-10 items-center justify-center rounded-xl border border-white/20 bg-black text-white shadow-lg dark:border-black/10 dark:bg-white dark:text-black">
                    {/* soft blurred glow around the check icon */}
                    <AppLogoIcon className="size-5 [filter:drop-shadow(0_0_4px_rgba(255,255,255,0.7))] dark:[filter:none]" />
                </span>
            </span>
            {name}
        </Link>
    );
}

export default function AuthSplitLayout({
    children,
    title,
    description,
}: AuthLayoutProps) {
    const { name } = usePage().props;

    return (
        <div className="grid min-h-svh lg:grid-cols-2">
            {/* Left: illustration (large screens only) */}
            <div className="relative hidden overflow-hidden bg-[#05060f] lg:block">
                <img
                    src="/images/neon-task-workspace.jpg"
                    alt=""
                    className="absolute inset-0 size-full object-cover object-left"
                />
                <div className="absolute inset-0 bg-linear-to-t from-black/85 via-black/10 to-black/40" />

                <div className="relative z-10 flex h-full flex-col justify-between p-10 text-white">
                    <Brand name={name} glass />

                    <div className="max-w-md space-y-3">
                        <h2 className="text-3xl leading-tight font-semibold">
                            Plan, collaborate, track and deliver.
                        </h2>
                        <p className="text-white/70">
                            Keep every project and task in one place, and see
                            what your team is working on at a glance.
                        </p>
                    </div>
                </div>
            </div>

            {/* Right: form */}
            <div className="flex flex-col bg-background p-6 md:p-10">
                <div className="flex items-center justify-between">
                    <Brand name={name} className="lg:hidden" />
                    <div className="ml-auto">
                        <AppearanceDropdown />
                    </div>
                </div>

                <div className="flex flex-1 items-center justify-center py-10">
                    <div className="flex w-full max-w-sm flex-col gap-6">
                        <div className="space-y-2 text-center">
                            <h1 className="text-2xl font-semibold tracking-tight">
                                {title}
                            </h1>
                            <p className="text-sm text-balance text-muted-foreground">
                                {description}
                            </p>
                        </div>
                        {children}
                    </div>
                </div>
            </div>
        </div>
    );
}
