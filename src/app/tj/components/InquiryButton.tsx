"use client";

import { useEffect, useRef, useState } from 'react';

import styles from '@/app/tj/tj.module.scss';

interface InquiryButtonProps {
    beatTitle: string;
    dmUrl: string;
}

/**
 * Opens Ty's Instagram DMs. Instagram links can't pre-fill a message,
 * so a message naming the beat is copied for the visitor to paste.
 */
export const InquiryButton = ({ beatTitle, dmUrl }: InquiryButtonProps) => {
    const [copied, setCopied] = useState(false);
    const timer = useRef<ReturnType<typeof setTimeout>>(undefined);

    useEffect(() => () => clearTimeout(timer.current), []);

    const copyMessage = async () => {
        try {
            await navigator.clipboard.writeText(`Hi Ty, I heard "${beatTitle}" on your site and I'd like to ask about leasing or buying it.`);
            setCopied(true);
            clearTimeout(timer.current);
            timer.current = setTimeout(() => setCopied(false), 15000);
        } catch {
            // Clipboard blocked: the DM still opens, so leave the label alone.
        }
    };

    return (
        <a
            href={dmUrl}
            target="_blank" rel="noopener noreferrer"
            className={styles.inquiryButton}
            onClick={copyMessage}>
            <span aria-live="polite">{copied ? 'Copied. Paste in DM' : 'Ask about this beat'}</span>
            <span className={styles.srOnly}>: {beatTitle}</span>
        </a>
    );
};
