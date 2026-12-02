import { Check, Monitor, Moon, Sun } from 'lucide-react';
import type { LucideIcon } from 'lucide-react';
import { Button } from '@/components/ui/button';
import {
    DropdownMenu,
    DropdownMenuContent,
    DropdownMenuItem,
    DropdownMenuTrigger,
} from '@/components/ui/dropdown-menu';
import type { Appearance } from '@/hooks/use-appearance';
import { useAppearance } from '@/hooks/use-appearance';

const options: { value: Appearance; icon: LucideIcon; label: string }[] = [
    { value: 'light', icon: Sun, label: 'Light' },
    { value: 'dark', icon: Moon, label: 'Dark' },
    { value: 'system', icon: Monitor, label: 'System' },
];

// Small button that lets the user pick light, dark or system theme.
// The choice is saved (localStorage + cookie) by useAppearance, so it
// carries over to the rest of the app after logging in.
export default function AppearanceDropdown() {
    const { appearance, resolvedAppearance, updateAppearance } =
        useAppearance();

    const CurrentIcon = resolvedAppearance === 'dark' ? Moon : Sun;

    return (
        <DropdownMenu>
            <DropdownMenuTrigger asChild>
                <Button
                    variant="ghost"
                    size="icon"
                    className="rounded-full"
                    aria-label="Change color theme"
                >
                    <CurrentIcon className="size-5" />
                </Button>
            </DropdownMenuTrigger>
            <DropdownMenuContent align="end" className="w-36">
                {options.map((option) => {
                    // Components must start with a capital letter to be used as <Icon />.
                    const Icon = option.icon;

                    return (
                        <DropdownMenuItem
                            key={option.value}
                            onClick={() => updateAppearance(option.value)}
                        >
                            <Icon className="size-4" />
                            {option.label}
                            {appearance === option.value && (
                                <Check className="ml-auto size-4" />
                            )}
                        </DropdownMenuItem>
                    );
                })}
            </DropdownMenuContent>
        </DropdownMenu>
    );
}
