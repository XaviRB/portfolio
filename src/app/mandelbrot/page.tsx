import type { Metadata } from 'next';
import { baseURL } from '@/app/resources';
import MandelbrotLoader from './components/MandelbrotLoader';

const url = `https://${baseURL}/mandelbrot`;
const title = 'Mandelbrot Maps';
const description =
    'Explore the Mandelbrot and Julia sets side by side, rendered live on the GPU with WebGL, with a deep-zoom mode for going far past normal precision.';

export const metadata: Metadata = {
    title,
    description,
    alternates: { canonical: url },
    openGraph: {
        title,
        description,
        url,
        siteName: title,
        locale: 'en_US',
        type: 'website',
    },
    twitter: {
        card: 'summary_large_image',
        title,
        description,
    },
};

export default function MandelbrotPage() {
    return <MandelbrotLoader />;
}
