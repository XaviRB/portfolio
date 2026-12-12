"use client";

import { HiPause, HiPlay, HiXMark } from 'react-icons/hi2';

import { InquiryButton } from '@/app/tj/components/InquiryButton';
import { usePlayer } from '@/app/tj/components/Player';
import { useSheetReached } from '@/app/tj/components/useSheetReached';
import styles from '@/app/tj/tj.module.scss';

export const formatTime = (seconds: number) => {
    const whole = Math.max(0, Math.floor(seconds));
    return `${Math.floor(whole / 60)}:${String(whole % 60).padStart(2, '0')}`;
};

const WaveformBars = ({ peaks }: { peaks: number[] }) => (
    <svg viewBox={`0 0 ${peaks.length} 100`} preserveAspectRatio="none" aria-hidden>
        {peaks.map((peak, i) => (
            <rect key={i} x={i + 0.2} y={(100 - peak) / 2} width={0.6} height={peak}/>
        ))}
    </svg>
);

interface SeekProps {
    label: string;
    duration: number;
    time: number;
    onSeek: (time: number) => void;
}

const Seek = ({ label, duration, time, onSeek }: SeekProps) => (
    <input
        type="range"
        min={0} max={duration} step={1}
        value={Math.min(time, duration)}
        onChange={(e) => onSeek(Number(e.target.value))}
        aria-label={label}
        aria-valuetext={`${formatTime(time)} of ${formatTime(duration)}`}/>
);

export const BeatList = ({ dmUrl }: { dmUrl: string }) => {
    const { beats, current, playing, time, toggle, seek } = usePlayer();

    return (
        <ol className={styles.beatList}>
            {beats.map((beat) => {
                const isCurrent = beat.id === current?.id;
                const isPlaying = isCurrent && playing;
                const beatTime = isCurrent ? time : 0;
                const remaining = 100 - (beatTime / beat.duration) * 100;

                return (
                    <li key={beat.id} className={styles.beat} data-current={isCurrent || undefined}>
                        <button
                            type="button"
                            className={styles.beatToggle}
                            onClick={() => toggle(beat)}
                            aria-label={`${isPlaying ? 'Pause' : 'Play'} ${beat.title}`}>
                            <span className={styles.playIcon}>
                                {isPlaying ? <HiPause aria-hidden/> : <HiPlay aria-hidden/>}
                            </span>
                            <span>
                                <span className={styles.beatTitle}>{beat.title}</span>
                                <span className={styles.beatTime}>
                                    {isCurrent ? `${formatTime(beatTime)} / ` : ''}{formatTime(beat.duration)}
                                </span>
                            </span>
                        </button>
                        <div className={styles.waveform}>
                            <WaveformBars peaks={beat.peaks}/>
                            <div
                                className={styles.waveformPlayed}
                                data-playing={isPlaying || undefined}
                                style={{ clipPath: `inset(0 ${Math.max(0, remaining)}% 0 0)` }}>
                                <WaveformBars peaks={beat.peaks}/>
                            </div>
                            <Seek
                                label={`Seek in ${beat.title}`}
                                duration={beat.duration}
                                time={beatTime}
                                onSeek={(to) => seek(beat, to)}/>
                        </div>
                        <InquiryButton beatTitle={beat.title} dmUrl={dmUrl}/>
                    </li>
                );
            })}
        </ol>
    );
};

const mostOfWindow = (windowHeight: number) => windowHeight * 0.4;

/** Follows the visitor down the page. Stays out of the intro, which has its own sound control. */
export const NowPlaying = () => {
    const { current, playing, time, failed, toggle, seek, close } = usePlayer();
    const pastIntro = useSheetReached(mostOfWindow);

    if (!current || !pastIntro) return null;

    return (
        <section className={styles.nowPlaying} data-now-playing aria-label="Now playing">
            <button
                type="button"
                className={styles.playIcon}
                onClick={() => toggle(current)}
                aria-label={`${playing ? 'Pause' : 'Play'} ${current.title}`}>
                {playing ? <HiPause aria-hidden/> : <HiPlay aria-hidden/>}
            </button>
            <div className={styles.nowPlayingBody}>
                <div className={styles.nowPlayingText}>
                    <span role={failed ? 'alert' : undefined}>
                        {failed ? `${current.title} didn’t load. Press play to try again.` : current.title}
                    </span>
                    <span className={styles.beatTime}>{formatTime(time)} / {formatTime(current.duration)}</span>
                </div>
                <div
                    className={styles.scrubber}
                    style={{ '--played': `${Math.min(100, (time / current.duration) * 100)}%` } as React.CSSProperties}>
                    <Seek
                        label={`Seek in ${current.title}, now playing`}
                        duration={current.duration}
                        time={time}
                        onSeek={(to) => seek(current, to)}/>
                </div>
            </div>
            <button type="button" className={styles.closeButton} onClick={close} aria-label="Stop and close player">
                <HiXMark aria-hidden/>
            </button>
        </section>
    );
};
