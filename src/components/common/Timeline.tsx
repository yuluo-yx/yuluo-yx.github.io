import { motion } from 'framer-motion';
import { memo, useMemo } from 'react';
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

function Timeline({ items }: TimelineProps) {
  const { events, months } = useMemo(() => layoutTimeline(items), [items]);

  return (
    <div className="relative mt-8 md:mt-12">
      {/* 移动端使用纵向时间线，避免横向节点挤压重叠。 */}
      <div className="md:hidden">
        <div className="relative pl-5">
          <div className="absolute left-2 top-2 bottom-2 w-px bg-primary/40" />
          <div className="space-y-4">
            {items.map((item, index) => (
              <motion.article
                key={`${item.year}-${item.title}`}
                className="relative rounded-lg border border-gray-200 bg-white/95 p-4 shadow-sm dark:border-gray-800 dark:bg-black/95"
                initial={{ opacity: 0, y: 16 }}
                whileInView={{ opacity: 1, y: 0 }}
                viewport={{ once: true, margin: '-40px' }}
                transition={{ duration: 0.35, delay: Math.min(index * 0.03, 0.3) }}
              >
                <span className="absolute -left-[19px] top-5 h-3 w-3 rounded-full border-2 border-light-bg bg-primary dark:border-dark-bg" />
                <div className="mb-2 flex flex-wrap items-center gap-2">
                  <time className="rounded-full bg-primary/10 px-2.5 py-1 text-xs font-bold text-primary">
                    {item.year}
                  </time>
                  <span className="text-xs text-light-text-secondary dark:text-dark-text-secondary">
                    {item.organization}
                  </span>
                </div>
                <h3 className="text-base font-bold leading-snug text-light-text dark:text-dark-text">
                  {item.title}
                </h3>
                <p className="mt-2 text-sm leading-6 text-light-text-secondary dark:text-dark-text-secondary">
                  {item.description}
                </p>
              </motion.article>
            ))}
          </div>
        </div>
      </div>

      {/* Keep the last milestone clear of the floating scroll button. */}
      <div className="relative ml-10 mr-28 hidden h-[432px] md:block lg:ml-28">
        <div className="absolute inset-x-0 top-1/2 h-0.5 bg-primary" />
        {months.map((month, index) => (
          <div
            key={month.label}
            className={`absolute top-1/2 ${index % 2 && index < months.length - 1 ? 'hidden xl:block' : ''}`}
            style={{ left: `${month.position}%` }}
          >
            <div className="absolute -top-1 h-3 w-0.5 bg-primary/50" />
            <span className="absolute top-3 z-10 -translate-x-1/2 whitespace-nowrap bg-light-bg text-xs tabular-nums text-light-text-secondary dark:bg-dark-bg dark:text-dark-text-secondary">
              {month.label}
            </span>
          </div>
        ))}

        {events.map((item, index) => {
          const isAbove = index % 2 === 0;
          // Shift nearby labels together so the stagger follows the axis without forming rigid rows.
          const offset = Math.round(9 * Math.sin(4 * Math.PI * item.position / 100));
          const level = stemLevels[index % stemLevels.length];
          const lineHeight = level * 46 + (isAbove ? 36 + offset : 44 - offset);
          const align = item.position < 15 ? 'left-0' : item.position > 85 ? 'right-0' : '-translate-x-1/2';
          const delay = Math.min(index * 0.03, 0.6);
          return (
            <motion.div
              key={`${item.year}-${item.title}`}
              className="group absolute top-1/2 focus-within:z-30 hover:z-30"
              style={{ left: `${item.position}%` }}
              initial={{ opacity: 0, y: 20 }}
              whileInView={{ opacity: 1, y: 0 }}
              viewport={{ once: true }}
              transition={{ duration: 0.5, delay }}
            >
              <motion.div
                className={`absolute w-0.5 bg-primary ${isAbove ? 'bottom-0' : 'top-0'}`}
                initial={{ height: 0 }}
                whileInView={{ height: lineHeight }}
                viewport={{ once: true }}
                transition={{ duration: 0.5, delay: delay + 0.2 }}
              />
              <div
                tabIndex={0}
                className="absolute z-10 w-max max-w-[88px] -translate-x-1/2 cursor-help bg-light-bg py-0.5 text-center text-xs font-bold leading-[14px] group-hover:text-primary dark:bg-dark-bg lg:max-w-[108px]"
                style={{ [isAbove ? 'bottom' : 'top']: lineHeight }}
              >
                {item.title}
              </div>
              <div className={`pointer-events-none absolute z-20 w-56 rounded-lg border border-gray-200 bg-light-bg-secondary p-3 text-xs opacity-0 shadow-xl transition-opacity group-focus-within:opacity-100 group-hover:opacity-100 dark:border-gray-800 dark:bg-dark-bg-secondary ${align} ${isAbove ? 'top-4' : 'bottom-4'}`}>
                <time className="font-bold text-primary">{item.year}</time>
                <p className="mt-2 break-words text-light-text-secondary dark:text-dark-text-secondary">
                  {item.description}
                </p>
              </div>
            </motion.div>
          );
        })}
      </div>
    </div>
  );
}

export default memo(Timeline);
