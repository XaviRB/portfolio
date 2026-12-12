// Everything editable on /tj lives here: copy, links, email and beats.

export type Beat = {
    id: string;
    title: string;
    src: string;
    /** Length in seconds */
    duration: number;
    /** Loudness over time, 0 to 100, measured from the audio file */
    peaks: number[];
};

export const artist = {
    name: 'Producer_Tyy',
    realName: 'Ty Ellis',
    // Add Ty's address here and the "Email coming soon" button becomes a working email link.
    email: '',
    instagram: { handle: '@producer_tyy', url: 'https://www.instagram.com/producer_tyy/', dm: 'https://ig.me/m/producer_tyy' },
    tiktok: { handle: '@ty.musiq', url: 'https://www.tiktok.com/@ty.musiq' },
};

export const seo = {
    title: 'Producer_Tyy: beats, songwriting and production',
    description: 'Hear beats by Producer_Tyy (Ty Ellis) across hip-hop, soul, Afrobeats, Latin and R&B. Message me to lease or buy a beat, or to work together.',
};

export const hero = {
    line: 'Producer, songwriter and singer. Late night sessions, with the candles lit. 🕯️',
    // The intro video has no sound of its own, so its sound button plays this beat (an id from the beats list).
    beatId: 'soulful-vibe',
    videoLabel: 'Ty standing at his keyboard in a dim studio',
};

export const beatsSection = {
    title: 'Hear the beats.',
    intro: 'No free beats. If one fits your song, ask me about leasing or buying it. The button copies a message for you to paste into my DMs.',
};

export const about = {
    title: 'God and family first. Then the music.',
    body: 'Ty Ellis is a man of God, a husband and a father. He’s also a producer who loves making music, and he doesn’t stay in one lane: hip-hop, soul, Afrobeats, Latin, R&B, or whatever the therapy session brings.',
    reference: 'Psalm 144:33',
};

export const session = {
    title: 'Longgggg therapy session',
    emoji: '🤌🏾',
    quote: [
        'Figured I’d give a more behind the lens of music production. Before the “finished product” is posted there’s the switching of snares, hi hats, bass, etc! Here’s a glimpse of when the music takes over and you get caught in a vibe!',
        'I thank GOD DAILY for the gift🙏🏾',
    ],
};

export const work = {
    title: 'Make something with Ty.',
    services: [
        { name: 'Beats', detail: 'Lease or buy one you heard here, or ask what else I have.' },
        { name: 'Custom production', detail: 'A track built around your song.' },
        { name: 'Songwriting and vocals', detail: 'I write and sing, too.' },
    ],
};

export const artCredit = {
    title: '“Life is full of ART”',
    before: 'Contact ',
    handle: '@_kingspen',
    url: 'https://www.instagram.com/_kingspen/',
    after: ' for all of your art needs.',
};

export const contact = {
    title: 'Talk to Ty.',
    body: 'Tell him what you’re working on.',
};

export const beats: Beat[] = [
    {
        id: '6am-cook-up',
        title: '6:00am cook up',
        src: '/tj/6am-cook-up.mp3',
        duration: 72,
        peaks: [21, 30, 18, 67, 92, 96, 98, 67, 74, 79, 78, 66, 86, 82, 41, 71, 85, 70, 53, 92, 57, 68, 76, 85, 65, 55, 73, 68, 72, 74, 85, 54, 60, 86, 67, 64, 71, 70, 62, 63, 84, 62, 60, 74, 78, 62, 67, 80, 53, 57, 85, 70, 61, 74, 71, 70, 60, 87, 60, 55, 71, 79, 68, 56, 100, 55, 70, 88, 84, 62, 64, 21],
    },
    {
        id: 'afro-beats',
        title: 'Afro Beats',
        src: '/tj/afro-beats.mp3',
        duration: 57,
        peaks: [49, 34, 37, 28, 34, 67, 90, 93, 59, 85, 54, 79, 81, 81, 55, 79, 93, 70, 88, 63, 62, 66, 78, 90, 84, 53, 73, 51, 100, 85, 63, 51, 90, 22, 76, 94, 69, 35, 96, 48, 91, 90, 73, 43, 80, 50, 97, 78, 75, 53, 74, 50, 100, 85, 82, 60, 84, 54, 85, 88, 74, 60, 85, 89, 71, 97, 59, 68, 78, 77, 91, 91],
    },
    {
        id: 'soul-samples',
        title: 'Soul Samples',
        src: '/tj/soul-samples.mp3',
        duration: 49,
        peaks: [92, 86, 48, 25, 82, 78, 45, 61, 24, 15, 8, 74, 66, 86, 42, 67, 30, 78, 61, 63, 66, 44, 38, 83, 35, 59, 76, 70, 70, 46, 61, 67, 97, 47, 62, 32, 50, 84, 73, 52, 41, 64, 63, 57, 82, 73, 58, 79, 94, 70, 64, 43, 21, 32, 73, 100, 73, 67, 50, 57, 89, 69, 57, 57, 62, 69, 82, 45, 42, 74, 70, 89],
    },
    {
        id: 'soulful-vibe',
        title: 'Soulful Vibe',
        src: '/tj/soulful-vibe.mp3',
        duration: 48,
        peaks: [55, 46, 64, 50, 46, 62, 87, 53, 20, 50, 47, 60, 20, 54, 54, 100, 26, 52, 45, 45, 40, 52, 56, 76, 57, 20, 52, 50, 55, 18, 51, 8, 70, 49, 14, 52, 50, 53, 19, 53, 58, 97, 23, 40, 28, 43, 54, 15, 53, 66, 83, 21, 51, 42, 53, 21, 55, 49, 75, 55, 16, 50, 47, 52, 20, 52, 8, 86, 34, 12, 53, 52],
    },
];
