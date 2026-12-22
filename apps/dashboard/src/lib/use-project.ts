import { useCallback, useEffect, useState } from 'react';

/** The selected project, remembered per browser. '' while loading, null when the user has none. */
export function useProject(): [string | null, (slug: string) => void] {
  const [project, set] = useState<string | null>('');
  const choose = useCallback((slug: string) => {
    localStorage.setItem('fp_project', slug);
    set(slug);
  }, []);
  useEffect(() => {
    fetch('/api/projects')
      .then((r) => (r.ok ? r.json() : null))
      .then((d) => {
        if (!d) return;
        const slugs: string[] = d.projects.map((p: { slug: string }) => p.slug);
        const saved = localStorage.getItem('fp_project');
        set(saved && slugs.includes(saved) ? saved : (slugs[0] ?? null));
      })
      .catch(() => {});
  }, []);
  return [project, choose];
}
