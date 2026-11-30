/** Summarize recorded inquiry sources without guessing how an inquiry arrived. */
export function summarizeInquirySources(leads: ReadonlyArray<{ source?: string | null }>) {
  const counts = { Website: 0, WhatsApp: 0, 'Call Center': 0, Other: 0, Unrecorded: 0 };
  for (const lead of leads) {
    const source = lead.source?.trim().toLowerCase() || '';
    if (!source || ['unknown', 'unrecorded', 'unattributed', 'n/a'].includes(source)) counts.Unrecorded += 1;
    else if (source.includes('whatsapp')) counts.WhatsApp += 1;
    else if (/\b(?:call|phone|hotline)\b/.test(source)) counts['Call Center'] += 1;
    else if (/\b(?:website|web|portal|seo)\b/.test(source)) counts.Website += 1;
    else counts.Other += 1;
  }
  const total = leads.length;
  const recorded = total - counts.Unrecorded;
  const ranked = Object.entries(counts).filter(([label, count]) => label !== 'Unrecorded' && count > 0).sort((a, b) => b[1] - a[1]);
  const leaders = ranked.filter(([, count]) => count === ranked[0]?.[1]).map(([label]) => label);
  return { counts, total, recorded, percent: total ? Math.round(recorded / total * 100) : null, leaders };
}
