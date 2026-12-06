import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiCornerUpLeft } from 'react-icons/fi';
import type { BacklinkIndex } from '../../types/knowledgeGraph';

let backlinksPromise: Promise<BacklinkIndex> | undefined;

function loadBacklinks() {
  backlinksPromise ??= fetch('/knowledge-graph/backlinks.json').then(async response => {
    if (!response.ok) throw new Error('Unable to load backlinks');
    return await response.json() as BacklinkIndex;
  }).catch(error => {
    backlinksPromise = undefined;
    throw error;
  });
  return backlinksPromise;
}

export default function Backlinks({ currentId }: { currentId: string }) {
  const ref = useRef<HTMLDivElement>(null);
  const [index, setIndex] = useState<BacklinkIndex | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    const load = () => {
      setError(false);
      loadBacklinks().then(data => { if (active) setIndex(data); }).catch(() => { if (active) setError(true); });
    };
    // 文末进入视口附近时才请求引用索引，首屏无需加载图谱数据。
    const observer = new IntersectionObserver(entries => {
      if (entries.some(entry => entry.isIntersecting)) {
        observer.disconnect();
        load();
      }
    }, { rootMargin: '300px' });
    if (ref.current) observer.observe(ref.current);
    return () => { active = false; observer.disconnect(); };
  }, [attempt]);

  const links = index?.[currentId] ?? [];
  return (
    <div ref={ref}>
      {links.length > 0 && <section className="mt-12 rounded-xl border border-gray-200 p-6 dark:border-gray-800" aria-label="Backlinks">
        <h2 className="mb-2 flex items-center gap-2 text-lg font-semibold"><FiCornerUpLeft aria-hidden="true" />Linked from</h2>
        <p className="mb-4 text-sm text-gray-500 dark:text-gray-400">Articles that reference this page.</p>
        <ul className="space-y-3">{links.map(link => <li key={link.url}><Link to={link.url} className="text-sm underline decoration-gray-300 underline-offset-4 hover:text-blue-600 dark:decoration-gray-600 dark:hover:text-blue-400">{link.title}</Link></li>)}</ul>
      </section>}
      {error && <p className="mt-6 text-sm text-gray-500" role="status">Backlinks could not be loaded. <button type="button" className="underline" onClick={() => setAttempt(value => value + 1)}>Try again</button></p>}
    </div>
  );
}
