"use client";

import { HiPause, HiSpeakerWave } from 'react-icons/hi2';

import { formatTime } from '@/app/tj/components/BeatPlayer';
import { usePlayer } from '@/app/tj/components/Player';
import styles from '@/app/tj/tj.module.scss';

/** Glass card over the intro video. The video is silent, so this plays a beat and names it. */
export const HeroSound = ({ beatId }: { beatId: string }) => {
    const { beats, current, playing, time, toggle } = usePlayer();
    const beat = current ?? beats.find((item) => item.id === beatId) ?? beats[0];
    const started = beat.id === current?.id;

    return (
        <button
            type="button"
            className={styles.heroSound}
            onClick={() => toggle(beat)}
            aria-label={playing ? `Pause ${beat.title}` : `Play sound: ${beat.title}`}>
            <span className={styles.heroSoundIcon}>
                {playing ? <HiPause aria-hidden/> : <HiSpeakerWave aria-hidden/>}
            </span>
            <span>
                <span className={styles.heroSoundTitle}>{beat.title}</span>
                <span className={styles.heroSoundNote}>
                    {started ? `${formatTime(time)} / ${formatTime(beat.duration)}` : 'Tap for sound'}
                </span>
            </span>
        </button>
    );
};
