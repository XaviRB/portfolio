import Image from 'next/image';
import type { Metadata } from 'next';
import { FaInstagram, FaTiktok } from 'react-icons/fa6';

import { baseURL } from '@/app/resources';
import { BeatList, NowPlaying } from '@/app/tj/components/BeatPlayer';
import { HeroVideo } from '@/app/tj/components/HeroVideo';
import { PlayerProvider } from '@/app/tj/components/Player';
import { about, artCredit, artist, beats, beatsSection, contact, hero, seo, session, work } from '@/app/tj/content';
import styles from '@/app/tj/tj.module.scss';

const url = `https://${baseURL}/tj`;

export const metadata: Metadata = {
    title: seo.title,
    description: seo.description,
    alternates: { canonical: url },
    openGraph: {
        title: seo.title,
        description: seo.description,
        url,
        siteName: artist.name,
        locale: 'en_US',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title: seo.title,
        description: seo.description,
    },
};

const structuredData = {
    '@context': 'https://schema.org',
    '@type': 'Person',
    name: artist.realName,
    alternateName: artist.name,
    jobTitle: 'Music producer',
    description: seo.description,
    url,
    image: `https://${baseURL}/tj/portrait-trees.jpg`,
    sameAs: [artist.instagram.url, artist.tiktok.url],
};

/** A coloured section: one of Ty's pictures seen through tinted, frosted glass. */
const GlassSection = ({ backdrop, children }: { backdrop: string; children: React.ReactNode }) => (
    <div className={styles.glassSection}>
        <div className={styles.backdrop}>
            {/* Always heavily blurred, so a small version is enough */}
            <Image src={backdrop} alt="" fill sizes="320px"/>
        </div>
        {children}
    </div>
);

export default function TjPage() {
    return (
        <main>
            <script
                type="application/ld+json"
                dangerouslySetInnerHTML={{ __html: JSON.stringify(structuredData) }}
            />

            <PlayerProvider beats={beats}>
                {/* The intro stays put while the beats sheet slides over it */}
                <div className={styles.intro}>
                    <section className={styles.hero}>
                        <div className={styles.heroText}>
                            <h1>{artist.name}</h1>
                            <p className={styles.lead}>{hero.line}</p>
                            <div className={styles.actions}>
                                <a href="#beats" className={styles.primaryButton}>Hear the beats</a>
                                <a
                                    href={artist.instagram.dm}
                                    target="_blank" rel="noopener noreferrer"
                                    className={styles.secondaryButton}>
                                    Message on Instagram
                                </a>
                            </div>
                        </div>
                        <HeroVideo label={hero.videoLabel} beatId={hero.beatId}/>
                    </section>

                    <section id="beats" className={styles.sheet}>
                        <div className={styles.section}>
                            <div className={styles.sectionHead}>
                                <h2>{beatsSection.title}</h2>
                                <p className={styles.lead}>{beatsSection.intro}</p>
                            </div>
                            <BeatList dmUrl={artist.instagram.dm}/>
                        </div>
                    </section>
                </div>
                <NowPlaying/>
            </PlayerProvider>

            <GlassSection backdrop="/tj/portrait-trees.jpg">
                <section id="about" className={`${styles.section} ${styles.split}`}>
                    <Image
                        src="/tj/portrait-trees.jpg"
                        alt="Ty sitting on a fallen log among tall trees"
                        width={1200} height={1500}
                        sizes="(max-width: 768px) 100vw, 480px"
                        className={styles.photo}/>
                    <div>
                        <h2>{about.title}</h2>
                        <p className={styles.lead}>{about.body}</p>
                        <p className={styles.reference}>{about.reference}</p>
                    </div>
                </section>
            </GlassSection>

            <GlassSection backdrop="/tj/therapy-session-poster.jpg">
                <section className={`${styles.section} ${styles.split} ${styles.sessionSplit}`}>
                    <div>
                        <h2>{session.title}<span aria-hidden>{session.emoji}</span></h2>
                        <div className={styles.sessionQuote}>
                            {session.quote.map((paragraph) => <p key={paragraph}>{paragraph}</p>)}
                        </div>
                    </div>
                    <video
                        className={styles.sessionVideo}
                        src="/tj/therapy-session.mp4"
                        poster="/tj/therapy-session-poster.jpg"
                        width={720} height={1280}
                        aria-label="Ty playing keys in his studio, with sound"
                        controls playsInline preload="none"/>
                </section>
            </GlassSection>

            <GlassSection backdrop="/tj/portrait-gym.jpg">
                <section className={styles.section}>
                    <h2>{work.title}</h2>
                    <div className={styles.photoPair}>
                        <Image
                            src="/tj/portrait-gym.jpg"
                            alt="Ty in a green hoodie, leaning forward in a gym"
                            width={1200} height={1600}
                            sizes="(max-width: 560px) 100vw, (max-width: 768px) 50vw, 520px"
                            className={styles.photo}/>
                        <figure className={styles.artPhoto}>
                            <Image
                                src="/tj/portrait-art.jpg"
                                alt="Ty sitting on the floor, surrounded by large, colourful paintings"
                                width={1440} height={1679}
                                sizes="(max-width: 560px) 100vw, (max-width: 768px) 50vw, 520px"
                                className={styles.photo}/>
                            <figcaption>
                                <strong>{artCredit.title}</strong>
                                <span>
                                    {artCredit.before}
                                    <a href={artCredit.url} target="_blank" rel="noopener noreferrer">{artCredit.handle}</a>
                                    {artCredit.after}
                                </span>
                            </figcaption>
                        </figure>
                    </div>
                    <dl className={styles.services}>
                        {work.services.map((service) => (
                            <div key={service.name}>
                                <dt>{service.name}</dt>
                                <dd>{service.detail}</dd>
                            </div>
                        ))}
                    </dl>
                </section>
            </GlassSection>

            <GlassSection backdrop="/tj/hero-poster.jpg">
                <section id="contact" className={`${styles.section} ${styles.contact}`}>
                    <h2>{contact.title}</h2>
                    <p className={styles.lead}>{contact.body}</p>
                    <div className={styles.actions}>
                        <a
                            href={artist.instagram.dm}
                            target="_blank" rel="noopener noreferrer"
                            className={styles.primaryButton}>
                            Message on Instagram
                        </a>
                        {artist.email ? (
                            <a href={`mailto:${artist.email}`} className={styles.secondaryButton}>
                                Email Ty
                            </a>
                        ) : (
                            <button type="button" disabled className={styles.secondaryButton}>
                                Email coming soon
                            </button>
                        )}
                    </div>
                    <ul className={styles.socials}>
                        <li>
                            <a href={artist.instagram.url} target="_blank" rel="noopener noreferrer">
                                <FaInstagram aria-hidden/>
                                <span><span className={styles.srOnly}>Instagram: </span>{artist.instagram.handle}</span>
                            </a>
                        </li>
                        <li>
                            <a href={artist.tiktok.url} target="_blank" rel="noopener noreferrer">
                                <FaTiktok aria-hidden/>
                                <span><span className={styles.srOnly}>TikTok: </span>{artist.tiktok.handle}</span>
                            </a>
                        </li>
                    </ul>
                </section>
            </GlassSection>
        </main>
    );
}
