"use client";

import { artist } from '@/app/tj/content';
import { useSheetReached } from '@/app/tj/components/useSheetReached';
import styles from '@/app/tj/tj.module.scss';

const halfBarHeight = () => 24;

/** Clear glass over the cream intro, green glass over everything after it. */
export const TopBar = () => {
    const overGreen = useSheetReached(halfBarHeight);

    return (
        <header className={styles.topBar} data-over-green={overGreen || undefined}>
            <nav className={styles.topBarInner} aria-label="Page sections">
                <a href="#top" className={styles.wordmark}>{artist.name}</a>
                <div className={styles.navLinks}>
                    <a href="#beats">Beats</a>
                    <a href="#about">About</a>
                    <a href="#contact">Contact</a>
                </div>
            </nav>
        </header>
    );
};
