"use client";

import { useEffect, useRef, useState } from 'react';
import { HiPause, HiPlay } from 'react-icons/hi2';

import { HeroSound } from '@/app/tj/components/HeroSound';
import styles from '@/app/tj/tj.module.scss';

/** Silent studio loop. Stays on its still image when the visitor prefers reduced motion. */
export const HeroVideo = ({ label, beatId }: { label: string; beatId: string }) => {
    const videoRef = useRef<HTMLVideoElement>(null);
    const [playing, setPlaying] = useState(false);

    useEffect(() => {
        if (!window.matchMedia('(prefers-reduced-motion: reduce)').matches) {
            // Browsers may refuse autoplay (e.g. low power mode); the still image and play button remain.
            videoRef.current?.play().catch(() => {});
        }
    }, []);

    const toggle = () => {
        const video = videoRef.current;
        if (!video) return;
        if (video.paused) {
            video.play().catch(() => {});
        } else {
            video.pause();
        }
    };

    return (
        <div className={styles.heroMedia}>
            <div className={styles.heroVideo}>
                <video
                    ref={videoRef}
                    src="/tj/hero-loop.mp4"
                    poster="/tj/hero-poster.jpg"
                    width={720} height={1280}
                    aria-label={label}
                    muted loop playsInline preload="none"
                    onPlay={() => setPlaying(true)}
                    onPause={() => setPlaying(false)}/>
                <button
                    type="button"
                    className={styles.heroVideoToggle}
                    onClick={toggle}
                    aria-label={playing ? 'Pause background video' : 'Play background video'}>
                    {playing ? <HiPause aria-hidden/> : <HiPlay aria-hidden/>}
                </button>
            </div>
            <HeroSound beatId={beatId}/>
        </div>
    );
};
