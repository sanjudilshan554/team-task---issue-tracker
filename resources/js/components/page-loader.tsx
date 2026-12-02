import lottie from 'lottie-web/build/player/lottie_light';
import { useEffect, useRef, useState } from 'react';
// The Lottie animation (exported from LottieFiles). Vite bundles the JSON.
import animationData from '@/animations/page-loader.json';
import { cn } from '@/lib/utils';

// Keep the loader on screen at least this long, so a very fast load
// shows a short, smooth animation instead of a flash.
const MIN_VISIBLE_MS = 600;

// How long the fade-out takes (matches "duration-300" below).
const FADE_MS = 300;

type Props = {
    show: boolean;
};

// Full-screen loader: blurs the page behind it and plays the animation
// in the center while `show` is true.
export default function PageLoader({ show }: Props) {
    const animationBox = useRef<HTMLDivElement>(null);
    const shownAt = useRef(Date.now());

    // "mounted": the loader is in the page. "fading": it's on its way out.
    const [mounted, setMounted] = useState(show);
    const [fading, setFading] = useState(false);

    // Show or hide the loader when `show` changes.
    useEffect(() => {
        if (show) {
            shownAt.current = Date.now();
            setFading(false);
            setMounted(true);

            return;
        }

        // Wait until it has been visible long enough, then fade out, then remove it.
        const timeShown = Date.now() - shownAt.current;
        const waitBeforeFade = Math.max(0, MIN_VISIBLE_MS - timeShown);

        const fadeTimer = setTimeout(() => setFading(true), waitBeforeFade);
        const removeTimer = setTimeout(
            () => setMounted(false),
            waitBeforeFade + FADE_MS,
        );

        return () => {
            clearTimeout(fadeTimer);
            clearTimeout(removeTimer);
        };
    }, [show]);

    // Start the animation while the loader is in the page, and stop it after.
    useEffect(() => {
        if (!mounted || !animationBox.current) {
            return;
        }

        const animation = lottie.loadAnimation({
            container: animationBox.current,
            renderer: 'svg',
            loop: true,
            autoplay: true,
            animationData: animationData,
        });

        return () => animation.destroy();
    }, [mounted]);

    if (!mounted) {
        return null;
    }

    return (
        <div
            role="status"
            aria-live="polite"
            className={cn(
                'fixed inset-0 z-50 flex items-center justify-center bg-background/50 backdrop-blur-md transition-opacity duration-300',
                fading ? 'opacity-0' : 'opacity-100',
            )}
        >
            <div ref={animationBox} className="size-36" aria-hidden />
            <span className="sr-only">Loading...</span>
        </div>
    );
}
