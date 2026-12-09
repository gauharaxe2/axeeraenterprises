export type RevealDirection = 'up' | 'down' | 'left' | 'right';
export type ScrollDirection = 'down' | 'up';
export type ViewportEdge = 'top' | 'bottom';

export interface RevealRule {
  containerSelector: string;
  mode: 'single' | 'header' | 'split' | 'grid' | 'alternating-lr';
  fixedDirection?: RevealDirection;
}

/**
 * Semantic containers across the homepage and inner Editorial pages.
 * Above-the-fold hero containers are intentionally excluded so initial paint
 * is never delayed or hidden.
 */
export const REVEAL_RULES: readonly RevealRule[] = [
  { containerSelector: '.section-header, .editorial-section-head', mode: 'header' },
  {
    containerSelector:
      '.about-content, .contact-content, .contact-layout, .location-layout, .case-detail-split-grid, .editorial-split, .add-review-layout',
    mode: 'split'
  },
  {
    containerSelector:
      '.services-grid, .portfolio-grid, .editorial-grid, .case-detail-three-grid, .stats, .about-stats, .editorial-metrics, .trust-logos, .footer-content',
    mode: 'grid'
  },
  { containerSelector: '.faq-grid, .editorial-stack, .editorial-facts', mode: 'alternating-lr' },
  {
    containerSelector:
      '.team-card, .team-member-card-link, .team-profile-block, .editorial-feature, .editorial-panel, .editorial-quote, .editorial-notice, .editorial-video-panel, .editorial-cta, .location-map, .partners-carousel, .blog-card',
    mode: 'single',
    fixedDirection: 'up'
  }
];

/**
 * Alternates section headers between swipe-down and swipe-up for rhythmic contrast.
 */
export function assignHeaderRevealDirection(headerIndex: number): RevealDirection {
  return headerIndex % 2 === 0 ? 'down' : 'up';
}

/**
 * Assigns directional swipe reveals to two-column split layouts:
 * left column swipes in from left, right column swipes in from right.
 */
export function assignSplitRevealDirection(childIndex: number): RevealDirection {
  return childIndex % 2 === 0 ? 'left' : 'right';
}

/**
 * Assigns balanced up / down / left / right directions across a responsive grid:
 * - 1 column: alternates left / right / up
 * - 2 columns: left column -> left, right column -> right
 * - 3+ columns: outer edges swipe left/right, inner columns alternate up/down by row
 */
export function assignGridRevealDirection(index: number, columns: number): RevealDirection {
  const safeIndex = Math.max(0, Math.floor(index));
  const safeCols = Math.max(1, Math.floor(columns));

  if (safeCols === 1) {
    const cycle: RevealDirection[] = ['up', 'left', 'right', 'down'];
    return cycle[safeIndex % cycle.length];
  }

  if (safeCols === 2) {
    return safeIndex % 2 === 0 ? 'left' : 'right';
  }

  const col = safeIndex % safeCols;
  const row = Math.floor(safeIndex / safeCols);

  if (col === 0) return 'left';
  if (col === safeCols - 1) return 'right';
  return (row + col) % 2 === 0 ? 'down' : 'up';
}

/**
 * Adjusts vertical reveal direction when scrolling upward so elements re-entering
 * from the top naturally swipe down with the scroll, while preserving horizontal swipes.
 */
export function resolveEffectiveDirection(
  baseDirection: RevealDirection,
  scrollDirection: ScrollDirection,
  edge: ViewportEdge
): RevealDirection {
  if (baseDirection === 'left' || baseDirection === 'right') {
    return baseDirection;
  }
  if (edge === 'top' && scrollDirection === 'up') {
    return 'down';
  }
  if (edge === 'bottom' && scrollDirection === 'down') {
    return baseDirection;
  }
  return baseDirection;
}

/**
 * Computes a capped cascade delay so sibling cards stagger smoothly without sluggish tails.
 */
export function computeStaggerDelayMs(
  index: number,
  stepMs: number = 65,
  maxMs: number = 260
): number {
  if (index <= 0 || stepMs <= 0 || maxMs <= 0) return 0;
  return Math.min(Math.floor(index) * stepMs, maxMs);
}

/**
 * Estimates column count from sibling bounding-box top offsets in a CSS grid or flex row.
 */
export function estimateRowColumns(topOffsets: readonly number[], tolerancePx: number = 12): number {
  if (topOffsets.length <= 1) return 1;
  const firstTop = topOffsets[0];
  let count = 1;
  for (let i = 1; i < topOffsets.length; i += 1) {
    if (Math.abs(topOffsets[i] - firstTop) <= tolerancePx) {
      count += 1;
    } else {
      break;
    }
  }
  return Math.max(1, count);
}
