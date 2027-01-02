import { motion } from 'framer-motion';
import { memo, useMemo, useState } from 'react';
import { FiGitCommit } from 'react-icons/fi';
import { layoutTimeline } from '../../utils/timeline';

interface TimelineItem {
  year: string;
  title: string;
  organization: string;
  description: string;
  type: 'work' | 'education';
}

interface TimelineProps {
  items: TimelineItem[];
}

// Each side uses all four levels before repeating, leaving room for two-line titles.
const stemLevels = [1, 3, 3, 1, 0, 2, 2, 0];

function TimelineAxis({ items }: TimelineProps) {
  const { events, months } = useMemo(() => layoutTimeline(items), [items]);
  const [selectedIndex, setSelectedIndex] = useState(items.length - 1);
  const selected = events[selectedIndex] ?? events.at(-1);
  if (!selected) return null;

  return (
    <div className="hidden md:block">
      {/* Keep the readout below the fixed header on short screens without moving the axis. */}
      <div className="sticky top-[5.5rem] z-30 flex h-20 items-center justify-center gap-3 bg-light-bg px-6 dark:bg-dark-bg lg:h-16">
        <time dateTime={selected.year} className="flex shrink-0 items-center gap-2 font-mono text-xs font-medium text-blue-700 dark:text-primary-dark">
          <FiGitCommit aria-hidden className="h-5 w-5" />
          {selected.year}
        </time>
        <strong className="shrink-0 font-semibold">{selected.title}</strong>
        <p className="min-w-0 max-w-xl break-words border-l border-slate-200 pl-3 text-sm leading-relaxed text-light-text-secondary dark:border-slate-700 dark:text-dark-text-secondary lg:text-[15px]">
          {selected.description}
        </p>
      </div>

      {/* Keep the last milestone clear of the floating scroll button. */}
      <div className="relative isolate mb-6 ml-12 mr-28 h-[clamp(396px,100svh_-_372px,448px)] lg:mb-0 lg:ml-28">
        <div aria-hidden className="absolute inset-x-0 top-1/2 h-px bg-slate-300 dark:bg-slate-700" />
        {months.map((month, index) => (
          <span
            key={month.label}
            aria-hidden
            className={`pointer-events-none absolute top-1/2 z-10 mt-3 -translate-x-1/2 whitespace-nowrap bg-light-bg px-1 font-mono text-[11px] text-light-text-secondary dark:bg-dark-bg dark:text-dark-text-secondary ${index % 2 && index < months.length - 1 ? 'hidden xl:block' : ''}`}
            style={{ left: `${month.position}%` }}
          >
            {month.label}
          </span>
        ))}

        {events.map((item, index) => {
          const active = item === selected;
          const isAbove = index % 2 === 0;
          // Scale the stagger with the plot and leave space below the axis for month labels.
          const offset = Math.sin(4 * Math.PI * item.position / 100);
          const level = stemLevels[index % stemLevels.length];
          const height = level * 10.5 + (isAbove ? 8 + offset : 10 - offset);
          const select = () => setSelectedIndex(index);
          return (
            <button
              key={`${item.year}-${item.title}`}
              type="button"
              aria-pressed={active}
              onPointerEnter={select}
              onFocus={select}
              onClick={select}
              className={`group absolute -ml-3 w-6 scroll-mt-48 focus:outline-none ${isAbove ? 'bottom-1/2' : 'top-1/2'}`}
              style={{ left: `${item.position}%`, height: `${height}%` }}
            >
              <span
                aria-hidden
                className={`absolute inset-y-0 left-1/2 -translate-x-1/2 transition-colors ${active ? 'w-0.5 bg-primary' : 'w-px bg-slate-300 dark:bg-slate-600'}`}
              />
              <span
                aria-hidden
                className={`absolute left-1/2 z-20 h-2 w-2 -translate-x-1/2 rounded-full bg-primary ring-2 ring-light-bg motion-safe:transition-transform dark:ring-dark-bg
                  ${isAbove ? 'bottom-0 translate-y-1/2' : 'top-0 -translate-y-1/2'}
                  ${active ? 'scale-125 shadow-[0_0_0_6px_rgba(59,130,246,0.18)]' : 'border border-light-bg dark:border-dark-bg'}`}
              />
              <span
                className={`absolute left-1/2 z-10 w-max max-w-[88px] -translate-x-1/2 rounded-md px-1 py-0.5 text-center text-xs font-medium leading-[14px] transition-colors group-focus-visible:ring-2 group-focus-visible:ring-primary lg:max-w-[124px] lg:text-[13px] lg:leading-4 xl:max-w-[136px] xl:text-sm xl:leading-[17px]
                  ${isAbove ? 'bottom-full' : 'top-full'}
                  ${active ? 'bg-blue-50 text-blue-700 dark:bg-blue-950 dark:text-blue-300' : 'bg-light-bg text-slate-800 dark:bg-dark-bg dark:text-slate-200'}`}
              >
                {item.title}
              </span>
              <span className="sr-only">{item.year}: {item.description}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}

function Timeline({ items }: TimelineProps) {
  return (
    <>
      <TimelineAxis items={items} />
      <ol className="mt-9 pl-2 md:hidden">
        {items.map((item, index) => (
          <motion.li
            key={`${item.year}-${item.title}`}
            className="group relative border-l border-slate-200 pb-8 pl-6 last:border-transparent last:pb-0 dark:border-slate-800 dark:last:border-transparent"
            initial={{ opacity: 0, y: 12 }}
            whileInView={{ opacity: 1, y: 0 }}
            viewport={{ once: true }}
            transition={{ duration: 0.35, delay: Math.min(index * 0.03, 0.15) }}
          >
            <span aria-hidden className="absolute -left-[5px] top-1 h-2 w-2 rounded-full bg-primary ring-4 ring-light-bg group-last:scale-125 group-last:ring-blue-100 dark:ring-dark-bg dark:group-last:ring-blue-950" />
            <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs text-light-text-secondary dark:text-dark-text-secondary">
              <time dateTime={item.year} className="font-mono">{item.year}</time>
              <span>{item.organization}</span>
            </div>
            <h3 className="mt-1.5 text-base font-semibold">{item.title}</h3>
            <p className="mt-1 break-words text-sm leading-6 text-light-text-secondary dark:text-dark-text-secondary">
              {item.description}
            </p>
          </motion.li>
        ))}
      </ol>
    </>
  );
}

export default memo(Timeline);
