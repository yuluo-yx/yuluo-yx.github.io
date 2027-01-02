// Reserve most of the axis for distinct milestones, then distribute the rest by elapsed time.
const timeWeight = 0.35;

export function layoutTimeline<T extends { year: string }>(items: T[]) {
  const last = items.length - 1;
  const dates = items.map(item => Date.parse(item.year));
  const duration = dates[last] - dates[0];
  const events = items.map((item, index) => {
    const sequence = last === 0 ? 0.5 : index / last;
    const elapsed = duration > 0 ? (dates[index] - dates[0]) / duration : sequence;
    return { ...item, position: (sequence + timeWeight * (elapsed - sequence)) * 100 };
  });

  // Leave room for each YYYY-MM label and reserve the final tick for the latest event.
  const months: { label: string; position: number }[] = [];
  const minGap = 8;
  for (const [index, event] of events.entries()) {
    const label = event.year.slice(0, 7);
    const previous = months.at(-1);
    if (index !== last && (100 - event.position < minGap || label === items[last].year.slice(0, 7))) continue;
    if (previous && (label === previous.label || event.position - previous.position < minGap)) continue;
    months.push({ label, position: event.position });
  }
  return { events, months };
}
