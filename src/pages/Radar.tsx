import { useMemo, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { motion, useReducedMotion } from 'framer-motion';
import { FiArrowUpRight, FiArrowDown, FiBookmark, FiCheck, FiMinusCircle, FiInfo, FiSearch, FiX, FiMonitor, FiCoffee, FiHome, FiBookOpen, FiShoppingBag, FiMessageCircle, FiSliders } from 'react-icons/fi';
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
          {item.source_url && <a href={item.source_url} target="_blank" rel="noopener noreferrer" aria-label={`查看 ${item.name} 的推荐原帖`}>推荐原帖 <FiArrowUpRight aria-hidden="true" /></a>}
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
  const testedCount = curatedPicks.filter(item => item.tested).length;
  const latestDate = curatedPicks.reduce((latest, item) => [latest, item.updated_date ?? item.collected_date].sort().at(-1)!, '');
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
          <div className="radar-hero-copy">
            <p className="radar-kicker"><span /> A PERSONAL COLLECTION <span className="radar-issue">VOL. 01 / ONGOING</span></p>
            <h1>好物雷达<span>把值得的，留下来<span className="radar-period">。</span></span></h1>
            <p className="radar-intro">从 X、V2EX 的日常浏览里，捡起那些让人心动的好东西。<br className="radar-desktop-break" />先收藏，再体验；把社区的推荐，慢慢变成自己的答案。</p>
            <div className="radar-hero-links"><a href="#radar-collection">翻翻收藏夹 <FiArrowDown aria-hidden="true" /></a><span>个人整理 · 无返佣推广</span></div>
          </div>
          <aside className="radar-field-note" aria-label="收录原则">
            <span className="radar-note-number">FIELD NOTES / 001</span>
            <FiBookmark className="radar-note-icon" aria-hidden="true" />
            <h2>被种草，不等于亲测。</h2>
            <p>别人的推荐是线索，自己的体验才是答案。每一条记录，都保留出处和当前的体验状态。</p>
            <div className="radar-note-signature"><span>慢慢收集，认真使用。</span><span className="radar-signature">yuluo</span></div>
          </aside>
        </header>
        <div className="radar-meta" aria-label="收藏概况"><p><strong>{curatedPicks.length}</strong> 项收录<span>/</span><strong>{testedCount}</strong> 项亲测<span>/</span><strong>{Object.keys(curatedCategories).length}</strong> 个分类</p><p>最近更新 <time dateTime={latestDate}>{latestDate.replaceAll('-', '.')}</time></p></div>
        <section id="radar-collection" className="radar-collection" aria-labelledby="radar-collection-title">
          <div className="radar-section-title"><div><p className="radar-kicker">THE COLLECTION</p><h2 id="radar-collection-title">一份持续生长的清单</h2></div><span className="radar-section-aside">少一点冲动，多一点了解。</span></div>
          <div className="radar-categories" aria-label="按品类筛选"><button type="button" aria-pressed={category === 'all'} onClick={() => updateFilter('category', 'all')}>全部收藏 <span>{curatedPicks.length}</span></button>{(Object.entries(curatedCategories) as [CuratedCategory, string][]).map(([key, label]) => { const Icon = categoryIcons[key]; return <button type="button" key={key} aria-pressed={category === key} onClick={() => updateFilter('category', key)}><Icon aria-hidden="true" />{label}<span>{curatedPicks.filter(item => item.category === key).length}</span></button>; })}</div>
          <div className="radar-filters">
            <label className="radar-search"><FiSearch aria-hidden="true" /><input type="search" value={query} onChange={event => updateFilter('q', event.target.value)} placeholder="搜名称、推荐理由或使用笔记…" aria-label="搜索好物" />{query && <button type="button" onClick={() => updateFilter('q', '')} aria-label="清除搜索"><FiX /></button>}</label>
            <label className="radar-select"><FiSliders aria-hidden="true" /><span className="sr-only">体验状态</span><select value={status} onChange={event => updateFilter('status', event.target.value)}><option value="all">全部体验状态</option>{(Object.entries(curatedStatuses) as [CuratedStatus, typeof curatedStatuses[CuratedStatus]][]).map(([key, value]) => <option key={key} value={key}>{value.label}（{curatedPicks.filter(item => item.status === key).length}）</option>)}</select></label>
            <label className="radar-select"><span className="sr-only">推荐来源</span><select value={source} onChange={event => updateFilter('source', event.target.value)}><option value="all">全部来源</option>{sources.map(value => <option key={value} value={value}>{value === 'X' ? 'X / Twitter' : value}</option>)}</select></label>
          </div>
          <div className="radar-result-line"><p role="status" aria-live="polite">{hasFilters ? '找到' : '正在展示'} <strong>{filtered.length}</strong> 项{category !== 'all' ? ` · ${curatedCategories[category as CuratedCategory]}` : ''}</p>{hasFilters ? <button type="button" onClick={() => setParams({}, { replace: true, preventScrollReset: true })}>重置筛选 <FiX aria-hidden="true" /></button> : <span>保留原帖，方便回溯</span>}</div>
          {filtered.length ? <div className="radar-grid">{filtered.map(item => <PickCard key={item.id} item={item} index={curatedPicks.indexOf(item)} />)}</div> : <div className="radar-empty"><FiSearch aria-hidden="true" /><h3>{status !== 'all' && curatedPicks.every(item => item.status !== status) ? '这个体验状态，还没有记录' : '还没有找到这样的好物'}</h3><p>{status !== 'all' && curatedPicks.every(item => item.status !== status) ? '目前都来自社区收藏。等我用过，再回来认真写下体验。' : '试试更短的关键词，或换一个分类和体验状态。'}</p><button type="button" onClick={() => setParams({}, { replace: true, preventScrollReset: true })}>查看全部收藏 <FiArrowUpRight aria-hidden="true" /></button></div>}
        </section>
        <section className="radar-legend" aria-labelledby="radar-legend-title"><h2 id="radar-legend-title">每一种状态，都有依据。</h2><div>{(Object.entries(curatedStatuses) as [CuratedStatus, typeof curatedStatuses[CuratedStatus]][]).map(([key, value]) => { const Icon = statusIcons[key]; return <div key={key}><span className={`radar-status radar-status-${key}`}><Icon aria-hidden="true" />{value.label}</span><p>{value.description}</p></div>; })}</div></section>
        <section className="radar-conversation" aria-labelledby="radar-conversation-title"><FiMessageCircle aria-hidden="true" /><p className="radar-kicker">GOOD FINDS TRAVEL</p><h2 id="radar-conversation-title">你用过吗？聊聊真实感受。</h2><p>欢迎留下使用体验，或者分享你在 X、V2EX 发现的新好物。<br />带上名字和原帖链接，让下一位少走一点弯路。</p><Comments /></section>
      </div>
    </motion.div>
  );
}
