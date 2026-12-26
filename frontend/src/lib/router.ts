/**
 * Zero-dependency mini router — popstate + the current path.
 * The landing page lives at `/`, the app at `/app`. Navigation is plain
 * anchors (`LinkButton`), so history stays the browser's job.
 */

const listeners = new Set<() => void>();

let currentPath: string =
  typeof window !== 'undefined' ? window.location.pathname : '/';

function emit(): void {
  for (const fn of listeners) fn();
}

if (typeof window !== 'undefined') {
  window.addEventListener('popstate', () => {
    currentPath = window.location.pathname;
    emit();
  });
}

export function getRoute(): string {
  return currentPath;
}

export function subscribe(fn: () => void): () => void {
  listeners.add(fn);
  return () => {
    listeners.delete(fn);
  };
}
