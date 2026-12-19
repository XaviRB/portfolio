import type { PrecisionFormatter, ViewerLocation, XYType } from '../types/viewer';
import { defaultJuliaStart, defaultMandelbrotStart } from './springs';
import { MIN_ZOOM, MAX_ZOOM_DEEP } from '../types/viewer';

/**
 * URL format: #/m@x,y,zoom,theta/j@x,y,zoom,theta
 *
 * Each viewer's state is encoded as a named segment after the # symbol.
 * This format is preserved from v1 so existing bookmarks continue to work.
 */
export class NamedHashURLViewer {
  name: string;
  v: ViewerLocation;

  constructor(name: string, v: ViewerLocation) {
    this.name = name;
    this.v = v;
  }

  asHashURL(): string {
    const { xy, z, theta } = this.v;
    return `/${this.name}@${xy[0]},${xy[1]},${z},${theta}`;
  }
}

export class ViewerURLManager {
  vs: Record<string, NamedHashURLViewer>;

  constructor() {
    this.vs = {};
    this.updateFromURL();
  }

  asFullHashURL(): string {
    return `#${this.vs['m'].asHashURL()}${this.vs['j'].asHashURL()}`;
  }

  updateFromURL(): void {
    const params = parseViewerStateFromHash();
    this.vs['m'] = new NamedHashURLViewer('m', params['m'] ?? { ...defaultMandelbrotStart });
    this.vs['j'] = new NamedHashURLViewer('j', params['j'] ?? { ...defaultJuliaStart });
  }

  updateViewer(name: string, v: Partial<ViewerLocation>, fmt: PrecisionFormatter): void {
    const { xy, z, theta } = v;
    const newV = this.vs[name].v;
    if (xy !== undefined) newV.xy = xy.map((n) => +fmt.toFloatDisplayFixed(n)) as XYType;
    if (z !== undefined) newV.z = +fmt.toFloatDisplayShort(z);
    if (theta !== undefined) newV.theta = +fmt.toFloatDisplayShort(theta);
    this.vs[name].v = newV;
  }

  updateFromViewers(
    m: Partial<ViewerLocation>,
    j: Partial<ViewerLocation>,
    fmt: PrecisionFormatter,
  ): void {
    this.updateViewer('m', m, fmt);
    this.updateViewer('j', j, fmt);
  }
}

/**
 * Parse a URL hash (`#/m@x,y,z,theta/j@x,y,z,theta`, leading `#` optional) into
 * viewer locations, keyed by viewer name.
 *
 * Each segment is checked on its own, and one that doesn't parse is skipped —
 * the caller then uses that viewer's default — without affecting the others.
 * A segment parses when it is `name@` followed by exactly four finite numbers
 * with a positive zoom. Zoom is clamped to [MIN_ZOOM, MAX_ZOOM_DEEP]; the
 * caller applies the tighter normal-mode cap where it applies.
 *
 * (This used to throw on a segment without `@` — losing every segment after it —
 * and accepted short ones like `m@1,2`, leaving zoom and theta undefined, which
 * rendered a blank viewer.)
 */
export const parseViewerState = (hash: string): Record<string, ViewerLocation> => {
  const viewerParams: Record<string, ViewerLocation> = {};

  for (const segment of hash.replace(/^#/, '').split('/')) {
    const match = /^(\w+)@(.+)$/.exec(segment);
    if (!match) continue;
    const [, name, params] = match;

    const values = params.split(',').map((v) => (v.trim() === '' ? NaN : Number(v)));
    if (values.length !== 4 || !values.every(Number.isFinite)) continue;

    const [x, y, z, theta] = values;
    if (z <= 0) continue;
    viewerParams[name] = {
      xy: [x, y] as XYType,
      z: Math.min(Math.max(z, MIN_ZOOM), MAX_ZOOM_DEEP),
      theta,
    };
  }

  return viewerParams;
};

/** Parse the current URL hash into viewer locations */
export const parseViewerStateFromHash = (): Record<string, ViewerLocation> =>
  parseViewerState(window.location.hash);

/**
 * Replace the URL hash without triggering a page navigation/reload.
 * Keeps the existing history state rather than nulling it, so a host router that
 * stores its own state there (Next.js's App Router does) isn't disturbed.
 */
export const replaceHash = (hash: string): void => {
  window.history.replaceState(window.history.state, document.title, hash);
};
