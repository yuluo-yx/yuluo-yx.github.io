import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { FiArrowUpRight, FiBookmark, FiCheck, FiMinusCircle, FiInfo, FiSearch, FiX, FiMonitor, FiCoffee, FiHome, FiBookOpen, FiShoppingBag, FiGrid, FiSliders } from 'react-icons/fi';
import Comments from '../components/common/Comments';
import { curatedCategories, curatedPicks, curatedStatuses, filterCuratedPicks } from '../utils/curated';
import type { CuratedPick, CuratedCategory, CuratedStatus } from '../types/curated';
import './radar.css';

const categoryIcons = { electronics: FiMonitor, living: FiHome, food: FiCoffee, style: FiShoppingBag, books: FiBookOpen };
const statusIcons = { untested: FiBookmark, verified: FiCheck, mixed: FiInfo, debunked: FiMinusCircle };

function PickCard({ item, index }: { item: CuratedPick; index: number }) {
  const [expanded, setExpanded] = useState(false);
  const [copied, setCopied] = useState(false);
  const [copyError, setCopyError] = useState(false);
  const Icon = categoryIcons[item.category];
  const StatusIcon = statusIcons[item.status];
  const isLong = [item.community_summary, item.my_review, item.my_cons].join('').length > 150;

  const copyName = async () => {
    try {
      await navigator.clipboard.writeText(item.name);
      setCopied(true);
      setCopyError(false);
    } catch { setCopyError(true); }
  };

  return (
    <article id={item.id} className={`radar-card radar-card-${item.category}`} aria-labelledby={`title-${item.id}`}>
      {item.image && <img className="radar-product-image" src={item.image} alt={item.name} loading="lazy" />}
      <div className="radar-card-body">
        <div className="radar-card-top"><span className="radar-item-icon"><Icon aria-hidden="true" /></span><span className="radar-category-label">{curatedCategories[item.category]}</span><span className={`radar-status radar-status-${item.status}`}><StatusIcon aria-hidden="true" />{curatedStatuses[item.status].label}</span></div>
        <div className="radar-card-title"><h3 id={`title-${item.id}`}>{item.name}</h3><span aria-hidden="true">{String(index + 1).padStart(2, '0')}</span></div>
        <div className="radar-source-line"><span className="radar-source-platform">{item.source_platform === 'X' ? '𝕏' : item.source_platform}</span><span>社区推荐</span><span className="radar-small-dot" /><time dateTime={item.collected_date}>{item.collected_date.replaceAll('-', '.')}</time></div>
        <p id={`note-${item.id}`} className={`radar-summary ${isLong && !expanded ? 'radar-clamped' : ''}`}>{item.community_summary}</p>
        {item.tested && <div className="radar-personal-note"><p className="radar-note-label">我的实测{item.used_duration && <span> · {item.used_duration}</span>}</p><p className={isLong && !expanded ? 'radar-clamped' : ''}>{item.my_review}</p>{item.my_cons && <p className={isLong && !expanded ? 'radar-clamped' : ''}><strong>使用局限：</strong>{item.my_cons}</p>}</div>}
        {isLong && <button type="button" className="radar-expand" aria-expanded={expanded} aria-controls={`note-${item.id}`} onClick={() => setExpanded(value => !value)}>{expanded ? '收起笔记 −' : '展开完整笔记 ＋'}</button>}
      </div>
      <div className="radar-card-bottom">
        {!item.tested && <p className="radar-untested"><span className="radar-avatar" aria-hidden="true">Y</span>我还没用过，先放进收藏夹。</p>}
        <div className="radar-card-actions">
          {item.source_url && <a href={item.source_url} target="_blank" rel="noopener noreferrer" aria-label={`查看 ${item.name} 的推荐来源`}>查看来源 <FiArrowUpRight aria-hidden="true" /></a>}
          {item.product_url ? <a href={item.product_url} target="_blank" rel="noopener noreferrer">产品主页 <FiArrowUpRight aria-hidden="true" /></a> : <button type="button" onClick={copyName}>{copied ? '名称已复制' : '复制名称'}</button>}
        </div>
        {copyError && <p role="status" className="radar-copy-error">暂时无法复制，请选中商品名称手动复制。</p>}
      </div>
    </article>
  );
}

export default function Radar() {
  const [params, setParams] = useSearchParams();
  const reducedMotion = useReducedMotion();
  const sources = [...new Set(curatedPicks.map(item => item.source_platform))];
  const categoryParam = params.get('category') ?? 'all';
  const statusParam = params.get('status') ?? 'all';
  const sourceParam = params.get('source') ?? 'all';
  const category = Object.hasOwn(curatedCategories, categoryParam) ? categoryParam : 'all';
  const status = Object.hasOwn(curatedStatuses, statusParam) ? statusParam : 'all';
  const source = sources.includes(sourceParam) ? sourceParam : 'all';
  const query = params.get('q') ?? '';
  const filtered = useMemo(() => filterCuratedPicks(curatedPicks, { category, status, source, query }), [category, status, source, query]);
  const hasFilters = category !== 'all' || status !== 'all' || source !== 'all' || query.length > 0;
  const updateFilter = (key: string, value: string) => {
    setParams(previous => {
      const next = new URLSearchParams(previous);
      if (!value || value === 'all') next.delete(key); else next.set(key, value);
      return next;
    }, { replace: true, preventScrollReset: true });
  };

  return (
    <motion.div className="radar-page" initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} transition={{ duration: reducedMotion ? 0 : 0.25 }}>
      <div className="radar-shell">
        <header className="radar-hero">
          <div className="radar-hero-heading">
            <h1>好物雷达</h1>
            <p className="radar-intro">从 X、V2EX 的日常浏览里，收集值得了解的好东西。</p>
          </div>
          <aside className="radar-field-note" aria-label="收录原则">
            <FiInfo aria-hidden="true" />
            <p><strong>收录原则</strong> · 社区推荐不等于亲测。每条记录都保留出处和当前的体验状态，方便回头核对。</p>
          </aside>
        </header>
        <section id="radar-collection" className="radar-collection" aria-labelledby="radar-collection-title">
          <div className="radar-section-title"><h2 id="radar-collection-title">收藏清单</h2><span className="radar-section-aside">少一点冲动，多一点了解。</span></div>
          <div className="radar-filters">
            <label className="radar-search"><FiSearch aria-hidden="true" /><input type="search" value={query} onChange={event => updateFilter('q', event.target.value)} placeholder="搜名称、推荐理由或使用笔记…" aria-label="搜索好物" />{query && <button type="button" onClick={() => updateFilter('q', '')} aria-label="清除搜索"><FiX /></button>}</label>
            <label className="radar-select"><FiGrid aria-hidden="true" /><span className="sr-only">收藏分类</span><select value={category} onChange={event => updateFilter('category', event.target.value)}><option value="all">全部分类</option>{(Object.entries(curatedCategories) as [CuratedCategory, string][]).map(([key, label]) => <option key={key} value={key}>{label}（{curatedPicks.filter(item => item.category === key).length}）</option>)}</select></label>
            <label className="radar-select"><FiSliders aria-hidden="true" /><span className="sr-only">体验状态</span><select value={status} onChange={event => updateFilter('status', event.target.value)}><option value="all">全部体验状态</option>{(Object.entries(curatedStatuses) as [CuratedStatus, typeof curatedStatuses[CuratedStatus]][]).map(([key, value]) => <option key={key} value={key}>{value.label}（{curatedPicks.filter(item => item.status === key).length}）</option>)}</select></label>
            <label className="radar-select"><span className="sr-only">推荐来源</span><select value={source} onChange={event => updateFilter('source', event.target.value)}><option value="all">全部来源</option>{sources.map(value => <option key={value} value={value}>{value === 'X' ? 'X / Twitter' : value}</option>)}</select></label>
          </div>
          <div className="radar-result-line"><p role="status" aria-live="polite">{hasFilters ? '找到' : '正在展示'} <strong>{filtered.length}</strong> 项{category !== 'all' ? ` · ${curatedCategories[category as CuratedCategory]}` : ''}</p>{hasFilters ? <button type="button" onClick={() => setParams({}, { replace: true, preventScrollReset: true })}>重置筛选 <FiX aria-hidden="true" /></button> : <span>保留来源，方便回溯</span>}</div>
          {filtered.length ? <div className="radar-grid">{filtered.map(item => <PickCard key={item.id} item={item} index={curatedPicks.indexOf(item)} />)}</div> : <div className="radar-empty"><FiSearch aria-hidden="true" /><h3>{status !== 'all' && curatedPicks.every(item => item.status !== status) ? '这个体验状态，还没有记录' : '还没有找到这样的好物'}</h3><p>{status !== 'all' && curatedPicks.every(item => item.status !== status) ? '目前都来自社区收藏。等我用过，再回来认真写下体验。' : '试试更短的关键词，或换一个分类和体验状态。'}</p><button type="button" onClick={() => setParams({}, { replace: true, preventScrollReset: true })}>查看全部收藏 <FiArrowUpRight aria-hidden="true" /></button></div>}
        </section>
        <section className="radar-comments" aria-label="评论">
          <Comments />
        </section>
      </div>
    </motion.div>
  );
}
