import { describe, expect, it } from 'vitest';
import { summarizeInquirySources } from '../../admin-panel/src/pages/inquirySources';

describe('inquiry source attribution', () => {
  it('does not claim attribution or a leading source without inquiries', () => {
    expect(summarizeInquirySources([])).toMatchObject({ total: 0, recorded: 0, percent: null, leaders: [] });
  });
  it('includes missing sources in the denominator without assuming Website', () => {
    const summary = summarizeInquirySources([{ source: 'Website' }, { source: null }, {}, { source: ' Unknown ' }]);
    expect(summary).toMatchObject({ total: 4, recorded: 1, percent: 25, leaders: ['Website'] });
    expect(summary.counts).toMatchObject({ Website: 1, Unrecorded: 3 });
  });
  it('does not fabricate SEO or a winner when recorded sources tie', () => {
    const summary = summarizeInquirySources([{ source: 'WhatsApp' }, { source: 'website' }]);
    expect(summary.leaders).toEqual(['Website', 'WhatsApp']);
    expect(summary.percent).toBe(100);
  });
  it('keeps unrecognized but recorded channels separate from unrecorded sources', () => {
    const summary = summarizeInquirySources([{ source: 'Radio' }, { source: 'phone' }, { source: 'WhatsApp' }, { source: '  ' }]);
    expect(summary.counts).toEqual({ Website: 0, WhatsApp: 1, 'Call Center': 1, Other: 1, Unrecorded: 1 });
    expect(summary.percent).toBe(75);
  });
  it('does not infer a website source from unrelated channel names', () => {
    expect(summarizeInquirySources([{ source: 'webinar' }]).counts).toMatchObject({ Website: 0, Other: 1 });
  });
});
