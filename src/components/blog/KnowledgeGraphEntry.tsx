import { lazy, Suspense, useState } from 'react';
import { createPortal } from 'react-dom';
import { FiShare2 } from 'react-icons/fi';

const KnowledgeGraphPanel = lazy(() => import('./KnowledgeGraphPanel'));

export default function KnowledgeGraphEntry({ currentId }: { currentId: string }) {
  const [open, setOpen] = useState(false);

  return createPortal(
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-haspopup="dialog"
        aria-expanded={open}
        className="fixed right-0 top-1/2 z-40 flex items-center gap-2 rounded-l-xl border border-r-0 border-gray-200 bg-white px-3 py-4 text-sm text-gray-900 shadow-lg hover:bg-gray-50 dark:border-gray-700 dark:bg-gray-900 dark:text-gray-100 dark:hover:bg-gray-800"
        style={{ writingMode: 'vertical-rl' }}
      >
        <FiShare2 aria-hidden="true" />
        Knowledge graph
      </button>
      {open && (
        <Suspense fallback={<div role="status" className="fixed bottom-6 right-6 z-50 rounded-lg bg-white p-4 shadow-lg dark:bg-gray-900">Loading knowledge graph…</div>}>
          <KnowledgeGraphPanel key={currentId} currentId={currentId} onClose={() => setOpen(false)} />
        </Suspense>
      )}
    </>,
    document.body,
  );
}
