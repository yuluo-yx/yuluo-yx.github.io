import { useEffect, useMemo, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { FiX, FiSearch, FiCrosshair, FiArrowUpRight } from 'react-icons/fi';
import type { KnowledgeGraph, KnowledgeNode } from '../../types/knowledgeGraph';
import { getNodeRelations, loadKnowledgeGraph, nodeTypeLabels } from '../../utils/knowledgeGraph';
import KnowledgeGraphView from './KnowledgeGraphView';
import './knowledgeGraph.css';

export default function KnowledgeGraphPanel({ currentId, onClose }: { currentId: string; onClose: () => void }) {
  const dialogRef = useRef<HTMLDialogElement>(null);
  const [graph, setGraph] = useState<KnowledgeGraph | null>(null);
  const [error, setError] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [selectedId, setSelectedId] = useState(currentId);
  const [query, setQuery] = useState('');
  const [listView, setListView] = useState(false);
  const [viewKey, setViewKey] = useState(0);

  useEffect(() => {
    const dialog = dialogRef.current;
    const activeElement = document.activeElement as HTMLElement | null;
    dialog?.showModal();
    const overflow = document.body.style.overflow;
    document.body.style.overflow = 'hidden';
    return () => {
      dialog?.close();
      document.body.style.overflow = overflow;
      activeElement?.focus();
    };
  }, []);

  useEffect(() => {
    let active = true;
    setError(false);
    loadKnowledgeGraph().then(data => {
      if (active) setGraph(data);
    }).catch(() => {
      if (active) setError(true);
    });
    return () => { active = false; };
  }, [attempt]);

  const selected = graph?.nodes.find(node => node.id === selectedId);
  const relations = useMemo(() => graph ? getNodeRelations(graph, selectedId) : null, [graph, selectedId]);
  const matches = useMemo(() => {
    const term = query.trim().toLocaleLowerCase();
    return graph?.nodes.filter(node => !term || node.label.toLocaleLowerCase().includes(term)) ?? [];
  }, [graph, query]);
  const select = (id: string) => {
    setSelectedId(id);
    setViewKey(value => value + 1);
  };
  const renderGroup = (title: string, nodes: KnowledgeNode[]) => nodes.length > 0 && (
    <section className="kg-relation-group">
      <h4>{title} <span>{nodes.length}</span></h4>
      <ul>{nodes.map(node => <li key={node.id}><button type="button" onClick={() => select(node.id)}><span className={`kg-swatch kg-swatch-${node.type}`} aria-hidden="true" />{node.label}</button></li>)}</ul>
    </section>
  );

  return (
    <dialog ref={dialogRef} className="kg-dialog" aria-labelledby="kg-title" onCancel={event => { event.preventDefault(); onClose(); }} onClick={event => { if (event.target === event.currentTarget) onClose(); }}>
      <div className="kg-panel">
        <header className="kg-header">
          <div><p className="kg-eyebrow">EXPLORE THE CONNECTIONS</p><h2 id="kg-title">Knowledge graph</h2><p className="kg-subtitle">Articles, topics and the ideas they share.</p></div>
          <button type="button" className="kg-icon-button" onClick={onClose} aria-label="Close knowledge graph"><FiX /></button>
        </header>
        <div className="kg-toolbar">
          <label className="kg-search"><FiSearch aria-hidden="true" /><input type="search" value={query} onChange={event => setQuery(event.target.value)} placeholder="Search articles, tags and topics…" aria-label="Search graph nodes" /></label>
          <button type="button" onClick={() => { select(currentId); setQuery(''); setListView(false); }}><FiCrosshair aria-hidden="true" />Current page</button>
          <button type="button" aria-pressed={listView} onClick={() => setListView(value => !value)}>{listView ? 'Graph view' : 'List view'}</button>
        </div>
        {query.trim() && !listView && graph && (
          <div className="kg-search-results" aria-live="polite">
            <p>{matches.length} results</p>
            <ul>{matches.slice(0, 30).map(node => <li key={node.id}><button type="button" onClick={() => { select(node.id); setQuery(''); }}><span className={`kg-swatch kg-swatch-${node.type}`} aria-hidden="true" />{node.label}<small>{nodeTypeLabels[node.type]}</small></button></li>)}</ul>
            {matches.length > 30 && <p>Showing the first 30. Refine your search or use List view.</p>}
          </div>
        )}
        {!graph ? <div className="kg-state" role={error ? 'alert' : 'status'}>{error ? <><p>The graph could not be loaded.</p><button type="button" onClick={() => setAttempt(value => value + 1)}>Try again</button></> : 'Loading connections…'}</div> : (
          <>
            <div className="kg-workspace">
              <div className="kg-main">
                {listView ? (
                  <div className="kg-table-wrap">
                    <table><caption>{matches.length} nodes{query.trim() ? ` matching “${query.trim()}”` : ' in the knowledge graph'}</caption><thead><tr><th scope="col">Name</th><th scope="col">Type</th><th scope="col">Page</th></tr></thead><tbody>{matches.map(node => <tr key={node.id} aria-selected={node.id === selectedId}><td><button type="button" onClick={() => select(node.id)}>{node.label}{node.id === currentId && <small> · Current page</small>}</button></td><td>{nodeTypeLabels[node.type]}</td><td>{node.url && <Link to={node.url} onClick={onClose} aria-label={`Read ${node.label}`}>Read <FiArrowUpRight aria-hidden="true" /></Link>}</td></tr>)}</tbody></table>
                  </div>
                ) : <KnowledgeGraphView key={viewKey} graph={graph} selectedId={selectedId} currentId={currentId} highlighted={relations?.neighbors ?? new Set()} onSelect={select} />}
              </div>
              <aside className="kg-details" aria-label="Selected node details" aria-live="polite">
                {selected && relations ? <>
                  <p className="kg-eyebrow">{nodeTypeLabels[selected.type]}{selected.id === currentId ? ' · CURRENT PAGE' : ''}</p>
                  <h3>{selected.label}</h3>
                  {selected.url && <Link className="kg-read-link" to={selected.url} onClick={onClose}>{selected.type === 'topic' ? 'Explore topic' : 'Read article'}<FiArrowUpRight aria-hidden="true" /></Link>}
                  {selected.type === 'post' ? <>
                    {renderGroup('Tags, categories & topics', relations.memberships)}
                    {renderGroup('Links to', relations.outgoing)}
                    {renderGroup('Linked from', relations.incoming)}
                    {renderGroup('Shared themes', relations.related)}
                  </> : renderGroup('Connected articles', relations.members)}
                  {relations.neighbors.size === 0 && <p className="kg-subtitle">No connections yet.</p>}
                </> : <p>Select a node to explore its connections.</p>}
              </aside>
            </div>
            <footer className="kg-footer">
              <ul aria-label="Graph legend">{(['post', 'tag', 'category', 'topic'] as const).map(type => <li key={type}><span className={`kg-swatch kg-swatch-${type}`} aria-hidden="true" />{nodeTypeLabels[type]}</li>)}<li><span className="kg-current-swatch" aria-hidden="true" />Current page</li></ul>
              <span>{graph.nodes.length} nodes · {graph.edges.length} connections</span>
            </footer>
          </>
        )}
      </div>
    </dialog>
  );
}
