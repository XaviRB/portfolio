import styles from '@/app/tj/tj.module.scss';
import { TopBar } from '@/app/tj/components/TopBar';
import { artist } from '@/app/tj/content';

export default function TjLayout({ children }: { children: React.ReactNode }) {
    return (
        <div className={styles.page} id="top">
            <TopBar/>
            {children}
            <footer className={styles.footer}>
                <p>© {new Date().getFullYear()} {artist.realName}</p>
            </footer>
        </div>
    );
}
