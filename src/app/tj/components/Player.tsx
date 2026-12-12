"use client";

import { createContext, useContext, useEffect, useRef, useState } from 'react';

import type { Beat } from '@/app/tj/content';

interface PlayerState {
    beats: Beat[];
    current?: Beat;
    playing: boolean;
    time: number;
    failed: boolean;
    toggle: (beat: Beat) => void;
    seek: (beat: Beat, to: number) => void;
    close: () => void;
}

const PlayerContext = createContext<PlayerState | null>(null);

export const usePlayer = () => {
    const player = useContext(PlayerContext);
    if (!player) throw new Error('usePlayer must be used inside PlayerProvider');
    return player;
};

/** Owns the page's single audio element, shared by the intro, beat list and now-playing bar. */
export const PlayerProvider = ({ beats, children }: { beats: Beat[]; children: React.ReactNode }) => {
    const audioRef = useRef<HTMLAudioElement>(null);
    const [currentId, setCurrentId] = useState<string | null>(null);
    const [playing, setPlaying] = useState(false);
    const [time, setTime] = useState(0);
    const [failed, setFailed] = useState(false);

    const current = beats.find((beat) => beat.id === currentId);

    // Only one thing on the page makes sound at a time, including the session video.
    useEffect(() => {
        const pauseOthers = (event: Event) => {
            const started = event.target as HTMLMediaElement;
            if (started.muted) return;
            document.querySelectorAll<HTMLMediaElement>('audio, video').forEach((media) => {
                if (media !== started && !media.muted) media.pause();
            });
        };
        document.addEventListener('play', pauseOthers, true);
        return () => document.removeEventListener('play', pauseOthers, true);
    }, []);

    const play = (beat: Beat, from?: number) => {
        const audio = audioRef.current;
        if (!audio) return;
        setFailed(false);
        if (beat.id !== currentId) {
            audio.src = beat.src;
            setCurrentId(beat.id);
            setTime(from ?? 0);
        }
        if (from !== undefined) {
            // Before the file has loaded, browsers treat this as the start position.
            audio.currentTime = from;
            setTime(from);
        }
        audio.play().catch((error: DOMException) => {
            // AbortError only means another beat was picked before this one started.
            if (error.name !== 'AbortError') setFailed(true);
        });
    };

    const toggle = (beat: Beat) => {
        if (beat.id === currentId && playing) {
            audioRef.current?.pause();
        } else {
            play(beat);
        }
    };

    const seek = (beat: Beat, to: number) => {
        if (beat.id === currentId && audioRef.current) {
            audioRef.current.currentTime = to;
            setTime(to);
        } else {
            play(beat, to);
        }
    };

    const close = () => {
        audioRef.current?.pause();
        setCurrentId(null);
        setTime(0);
        setFailed(false);
    };

    const playNext = () => {
        const next = beats[beats.findIndex((beat) => beat.id === currentId) + 1];
        if (next) play(next);
    };

    return (
        <PlayerContext.Provider value={{ beats, current, playing, time, failed, toggle, seek, close }}>
            <audio
                ref={audioRef}
                preload="none"
                onPlay={() => setPlaying(true)}
                onPause={() => setPlaying(false)}
                onTimeUpdate={(e) => setTime(e.currentTarget.currentTime)}
                onEnded={playNext}/>
            {children}
        </PlayerContext.Provider>
    );
};
