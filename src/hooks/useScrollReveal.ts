import { useEffect } from 'react';
import {
  assignGridRevealDirection,
  assignHeaderRevealDirection,
  assignSplitRevealDirection,
  computeStaggerDelayMs,
  estimateRowColumns,
  REVEAL_RULES,
  resolveEffectiveDirection,
  type RevealDirection,
  type ScrollDirection
} from '../utils/scrollReveal';

const EXCLUDED_ANCESTOR_SELECTOR =
  '#home, .hero, .editorial-hero, .site-preloader, .admin-panel, nav.navbar';

function isExcludedElement(el: HTMLElement): boolean {
  return Boolean(el.closest(EXCLUDED_ANCESTOR_SELECTOR));
}

function isAlreadyInView(el: HTMLElement): boolean {
  const rect = el.getBoundingClientRect();
  const vh = window.innerHeight || 900;
  return rect.height > 0 && rect.top < vh * 0.96 && rect.bottom > 24;
}

/**
 * Automatically attaches smooth swipe up / down / left / right scroll-reveal
 * visuals across homepage sections, inner Editorial pages, and the footer.
 * Re-animates naturally when scrolling both down and up, while keeping
 * above-the-fold hero content immediately visible and honoring reduced motion.
 */
export function useScrollReveal(routeKey: string, enabled: boolean = true): void {
  useEffect(() => {
    if (!enabled || typeof window === 'undefined' || typeof document === 'undefined') {
      return;
    }

    const reducedMotion =
      typeof window.matchMedia === 'function' &&
      window.matchMedia('(prefers-reduced-motion: reduce)').matches;

    if (reducedMotion || typeof IntersectionObserver === 'undefined') {
      document.querySelectorAll<HTMLElement>('[data-reveal]').forEach((el) => {
        el.dataset.revealState = 'visible';
        el.style.removeProperty('--reveal-delay');
      });
      return;
    }

    const root = document.querySelector<HTMLElement>('.app-container') || document.body;
    const observed = new WeakSet<HTMLElement>();
    const clearDelayTimers = new WeakMap<HTMLElement, number>();
    let lastScrollY = window.scrollY;
    let scrollDirection: ScrollDirection = 'down';
    let headerCounter = 0;

    const handleScroll = () => {
      const nextY = window.scrollY;
      if (Math.abs(nextY - lastScrollY) >= 2) {
        scrollDirection = nextY > lastScrollY ? 'down' : 'up';
        lastScrollY = nextY;
      }
    };

    window.addEventListener('scroll', handleScroll, { passive: true });

    const revealElement = (el: HTMLElement) => {
      el.dataset.revealState = 'visible';
      const existing = clearDelayTimers.get(el);
      if (existing) window.clearTimeout(existing);
      const timer = window.setTimeout(() => {
        el.dataset.revealSettled = 'true';
        el.style.removeProperty('--reveal-delay');
      }, 920);
      clearDelayTimers.set(el, timer);
    };

    const observer = new IntersectionObserver(
      (entries) => {
        const vh = window.innerHeight || 900;
        for (const entry of entries) {
          const el = entry.target as HTMLElement;
          const base = (el.dataset.revealBase as RevealDirection) || 'up';

          if (entry.isIntersecting) {
            revealElement(el);
            continue;
          }

          // Only reset to hidden once fully outside the viewport with a small buffer
          // so items never flicker at the screen edges.
          const rect = entry.boundingClientRect;
          const completelyAbove = rect.bottom < -36;
          const completelyBelow = rect.top > vh + 36;

          if (completelyAbove || completelyBelow) {
            const existing = clearDelayTimers.get(el);
            if (existing) window.clearTimeout(existing);
            delete el.dataset.revealSettled;
            const nextEdge = completelyAbove ? 'top' : 'bottom';
            const nextDir = resolveEffectiveDirection(
              base,
              completelyAbove ? 'up' : scrollDirection,
              nextEdge
            );
            el.dataset.reveal = nextDir;
            const baseDelay = Number(el.dataset.revealDelayMs || '0');
            if (baseDelay > 0) {
              el.style.setProperty('--reveal-delay', `${baseDelay}ms`);
            }
            el.dataset.revealState = 'hidden';
          }
        }
      },
      {
        threshold: 0.08,
        rootMargin: '0px 0px -32px 0px'
      }
    );

    const registerTarget = (
      el: HTMLElement,
      direction: RevealDirection,
      delayMs: number
    ) => {
      if (observed.has(el) || isExcludedElement(el)) return;
      // Avoid nesting scroll-reveal inside an already-observed parent card
      if (el.parentElement?.closest('[data-reveal]')) return;

      observed.add(el);
      el.dataset.revealBase = direction;
      el.dataset.reveal = direction;
      el.dataset.revealDelayMs = String(delayMs);

      if (isAlreadyInView(el)) {
        el.dataset.revealState = 'visible';
        el.dataset.revealSettled = 'true';
      } else {
        if (delayMs > 0) {
          el.style.setProperty('--reveal-delay', `${delayMs}ms`);
        }
        el.dataset.revealState = 'hidden';
      }

      observer.observe(el);
    };

    const scanTargets = () => {
      for (const rule of REVEAL_RULES) {
        const nodes = root.querySelectorAll<HTMLElement>(rule.containerSelector);
        nodes.forEach((node) => {
          if (isExcludedElement(node)) return;

          if (rule.mode === 'header') {
            if (!observed.has(node)) {
              const dir = assignHeaderRevealDirection(headerCounter);
              headerCounter += 1;
              registerTarget(node, dir, 0);
            }
            return;
          }

          if (rule.mode === 'single') {
            registerTarget(node, rule.fixedDirection || 'up', 0);
            return;
          }

          const children = Array.from(node.children).filter(
            (child): child is HTMLElement => child instanceof HTMLElement
          );
          if (children.length === 0) return;

          if (rule.mode === 'split') {
            children.forEach((child, idx) => {
              registerTarget(
                child,
                assignSplitRevealDirection(idx),
                computeStaggerDelayMs(idx, 90, 180)
              );
            });
            return;
          }

          if (rule.mode === 'alternating-lr') {
            children.forEach((child, idx) => {
              registerTarget(
                child,
                idx % 2 === 0 ? 'left' : 'right',
                computeStaggerDelayMs(idx % 4, 60, 180)
              );
            });
            return;
          }

          // Responsive grid mode: measure actual rendered first-row column count
          const tops = children.map((c) => c.getBoundingClientRect().top);
          const cols = estimateRowColumns(tops);
          children.forEach((child, idx) => {
            const colIndex = idx % cols;
            registerTarget(
              child,
              assignGridRevealDirection(idx, cols),
              computeStaggerDelayMs(colIndex, 75, 240)
            );
          });
        });
      }

      // Generic support for pages using inline CSS grids (e.g. BlogHub, BlogArticleDetail,
      // PoliciesView, ServiceDetailView) or standalone <article> blocks.
      const articleParents = new Set<HTMLElement>();
      root.querySelectorAll<HTMLElement>('article').forEach((article) => {
        if (observed.has(article) || isExcludedElement(article)) return;
        if (article.parentElement?.closest('[data-reveal]')) return;
        const parent = article.parentElement;
        if (parent) {
          const siblingArticles = Array.from(parent.children).filter(
            (c): c is HTMLElement => c instanceof HTMLElement && c.tagName === 'ARTICLE'
          );
          if (siblingArticles.length >= 2) {
            articleParents.add(parent);
            return;
          }
        }
        // Single long-form <article> (e.g. BlogArticleDetail / PoliciesView): animate its major headings/blocks
        const blocks = Array.from(
          article.querySelectorAll<HTMLElement>(':scope > section, :scope > div, :scope > h2, :scope > blockquote')
        ).filter((block) => block.offsetHeight >= 28 && !isExcludedElement(block));
        if (blocks.length >= 2) {
          blocks.forEach((block, idx) => {
            const dir = assignGridRevealDirection(idx, 1);
            registerTarget(block, dir, computeStaggerDelayMs(idx % 3, 55, 165));
          });
        } else {
          registerTarget(article, 'up', 0);
        }
      });

      articleParents.forEach((parent) => {
        const items = Array.from(parent.children).filter(
          (c): c is HTMLElement => c instanceof HTMLElement && c.tagName === 'ARTICLE'
        );
        const tops = items.map((c) => c.getBoundingClientRect().top);
        const cols = estimateRowColumns(tops);
        items.forEach((item, idx) => {
          const colIndex = idx % cols;
          registerTarget(
            item,
            assignGridRevealDirection(idx, cols),
            computeStaggerDelayMs(colIndex, 65, 220)
          );
        });
      });

      // Inline display:grid containers with 2+ card children (e.g. ServiceDetailView deliverables,
      // BlogArticleDetail related cards, Policy summary grids)
      root.querySelectorAll<HTMLElement>('section div[style*="grid"]').forEach((grid) => {
        if (isExcludedElement(grid) || grid.closest('[data-reveal]')) return;
        // Skip very small thumbnail/badge grids
        if (grid.offsetHeight < 80) return;
        const children = Array.from(grid.children).filter(
          (c): c is HTMLElement => c instanceof HTMLElement && c.offsetHeight >= 60
        );
        if (children.length < 2) return;
        const style = grid.getAttribute('style') || '';
        if (!/display\s*:\s*grid/i.test(style)) return;
        const tops = children.map((c) => c.getBoundingClientRect().top);
        const cols = estimateRowColumns(tops);
        children.forEach((child, idx) => {
          const colIndex = idx % cols;
          registerTarget(
            child,
            assignGridRevealDirection(idx, cols),
            computeStaggerDelayMs(colIndex, 65, 220)
          );
        });
      });
    };

    const rafId = window.requestAnimationFrame(scanTargets);

    let mutationTimer: number | null = null;
    const mutationObserver = new MutationObserver(() => {
      if (mutationTimer !== null) return;
      mutationTimer = window.setTimeout(() => {
        mutationTimer = null;
        scanTargets();
      }, 120);
    });

    mutationObserver.observe(root, { childList: true, subtree: true });

    return () => {
      window.cancelAnimationFrame(rafId);
      if (mutationTimer !== null) window.clearTimeout(mutationTimer);
      window.removeEventListener('scroll', handleScroll);
      observer.disconnect();
      mutationObserver.disconnect();
    };
  }, [routeKey, enabled]);
}
