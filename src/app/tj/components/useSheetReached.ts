"use client";

import { useEffect, useState } from 'react';

/** True once the green beats sheet has risen to the given distance from the top of the window. */
export const useSheetReached = (distance: (windowHeight: number) => number) => {
    const [reached, setReached] = useState(false);

    useEffect(() => {
        const update = () => {
            const sheet = document.getElementById('beats');
            if (sheet) setReached(sheet.getBoundingClientRect().top <= distance(window.innerHeight));
        };
        update();
        window.addEventListener('scroll', update, { passive: true });
        window.addEventListener('resize', update);
        return () => {
            window.removeEventListener('scroll', update);
            window.removeEventListener('resize', update);
        };
    }, [distance]);

    return reached;
};
