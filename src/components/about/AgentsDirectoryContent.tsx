import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { ArrowUpRight, Phone, Mail, MessageCircle, UserRound } from 'lucide-react';
import { useTranslation } from 'react-i18next';
import { getAgents, type Agent } from '../../lib/dbService';

const ROLE_FILTERS = ['All', 'Residential', 'Commercial', 'Advisory'] as const;

function AgentPortrait({ agent, className }: { agent: Agent; className: string }) {
  const [failed, setFailed] = useState(false);
  useEffect(() => setFailed(false), [agent.portrait_url]);
  return agent.portrait_url && !failed ? (
    <img src={agent.portrait_url} alt={agent.name} loading="lazy" referrerPolicy="no-referrer" onError={() => setFailed(true)} className={className} />
  ) : (
    <div className={`${className} flex items-center justify-center bg-brand-ivory text-neutral-400`} aria-hidden="true"><UserRound size={64} strokeWidth={1.5} /></div>
  );
}

export const AgentsDirectoryContent: React.FC = () => {
  const { t, i18n } = useTranslation();
  const [agents, setAgents] = useState<Agent[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(false);
  const [roleFilter, setRoleFilter] = useState<typeof ROLE_FILTERS[number]>('All');

  const loadAgents = useCallback(async (isCurrent: () => boolean = () => true) => {
    setLoading(true);
    setError(false);
    try {
      const list = await getAgents();
      if (!Array.isArray(list)) throw new Error('Invalid directory response');
      if (isCurrent()) setAgents(list.filter(agent => agent.published));
    } catch {
      if (isCurrent()) { setAgents([]); setError(true); }
    } finally {
      if (isCurrent()) setLoading(false);
    }
  }, []);

  useEffect(() => {
    let current = true;
    void loadAgents(() => current);
    return () => { current = false; };
  }, [loadAgents]);

  const filteredAgents = agents.filter(agent => {
    const role = `${agent.role} ${agent.background}`.toLowerCase();
    if (roleFilter === 'Residential') return /residential|villa|مسکونی/.test(role);
    if (roleFilter === 'Commercial') return /commercial|leasing|تجارتی|تجاری/.test(role);
    if (roleFilter === 'Advisory') return /advis|director|مشاور/.test(role);
    return true;
  });
  const featured = agents[0];
  const count = new Intl.NumberFormat(i18n.language === 'fa' ? 'fa-AF' : 'en-US', { numberingSystem: 'latn' }).format(filteredAgents.length);

  return (
    <div data-testid="about-agents-section">
      {/* MotionCarousel Agent Highlights Spotlight */}
      {!loading && featured && (
        <section className="container-custom pt-12">
          <div className="mb-5"><p className="text-sm text-neutral-500">{t('agentsDirectory.highlights')}</p><h2 className="text-2xl font-display font-semibold text-brand-navy mt-1">{t('agentsDirectory.featured')}</h2></div>
          <div className="grid grid-cols-1 md:grid-cols-3 rounded-2xl overflow-hidden bg-white border border-brand-navy/10">
            <AgentPortrait agent={featured} className="w-full h-64 md:h-full object-cover" />
            <div className="md:col-span-2 p-6 md:p-8">
              <p className="text-sm text-neutral-500" dir="auto">{featured.role}</p>
              <h3 className="text-2xl font-semibold text-brand-navy mt-2" dir="auto">{featured.name}</h3>
              <p className="text-neutral-600 leading-relaxed mt-4" dir="auto">{featured.background}</p>
              <div className="flex flex-wrap gap-3 mt-6">
                {featured.phone && <a href={`tel:${featured.phone.replace(/[^\d+]/g, '')}`} className="ap-ui-primary inline-flex items-center gap-2"><Phone size={16} /><bdi dir="ltr">{featured.phone}</bdi></a>}
                {featured.whatsapp && <a href={`https://wa.me/${featured.whatsapp.replace(/[^\d]/g, '')}`} target="_blank" rel="noopener noreferrer" className="ap-ui-secondary inline-flex items-center gap-2"><MessageCircle size={16} />{t('agentsDirectory.whatsapp')}</a>}
                <Link to={`/agents/${featured.id}`} className="inline-flex items-center gap-2 text-sm text-brand-gold font-medium">{t('agentsDirectory.profile')}<ArrowUpRight size={16} className="rtl:-scale-x-100" /></Link>
              </div>
            </div>
          </div>
        </section>
      )}

      {/* Profile Cards Grid */}
      <section className="container-custom py-12 md:py-16">
        {!loading && !error && agents.length > 0 && <div className="flex flex-wrap items-center justify-between gap-4 mb-8">
          <div className="flex flex-wrap gap-2" role="group" aria-label={t('agentsDirectory.filterLabel')}>
            {ROLE_FILTERS.map(tab => <button key={tab} type="button" aria-pressed={roleFilter === tab} onClick={() => setRoleFilter(tab)} className={`px-4 py-2 rounded-lg text-sm transition-colors ${roleFilter === tab ? 'bg-brand-navy text-white' : 'bg-white text-neutral-600 border border-brand-navy/10 hover:text-brand-navy'}`}>{t(`agentsDirectory.filters.${tab}`)}</button>)}
          </div>
          <span className="text-sm text-neutral-500 tabular-nums">{t('agentsDirectory.count', { count: filteredAgents.length, formattedCount: count })}</span>
        </div>}

        {loading ? <div role="status" aria-busy="true" className="py-12 text-center text-neutral-500">{t('agentsDirectory.loading')}</div>
          : error ? <div role="alert" className="rounded-xl border border-neutral-200 bg-white p-8 text-center"><h2 className="text-xl font-semibold text-brand-navy">{t('agentsDirectory.errorTitle')}</h2><p className="text-neutral-600 mt-3">{t('agentsDirectory.errorBody')}</p><button type="button" onClick={() => void loadAgents()} className="ap-ui-primary mt-6">{t('inventoryState.retry')}</button></div>
          : filteredAgents.length === 0 ? <div className="rounded-xl border border-neutral-200 bg-white p-8 text-center"><h2 className="text-xl font-semibold text-brand-navy">{t(agents.length ? 'agentsDirectory.noMatches' : 'agentsDirectory.emptyTitle')}</h2><p className="text-neutral-600 mt-3">{t(agents.length ? 'agentsDirectory.filterHint' : 'agentsDirectory.emptyBody')}</p>{agents.length ? <button type="button" onClick={() => setRoleFilter('All')} className="ap-ui-secondary mt-6">{t('agentsDirectory.filters.All')}</button> : <Link to="/contact#inquiry-form" className="ap-ui-primary inline-flex mt-6">{t('nav.contact')}</Link>}</div>
          : <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-6">{filteredAgents.map(agent => <article key={agent.id} className="flex flex-col overflow-hidden rounded-xl bg-white border border-brand-navy/10">
            <Link to={`/agents/${agent.id}`} aria-label={t('agentsDirectory.namedProfile', { name: agent.name })}><AgentPortrait agent={agent} className="h-64 w-full object-cover" /></Link>
            <div className="p-6 flex-1"><p className="text-sm text-neutral-500" dir="auto">{agent.role}</p><Link to={`/agents/${agent.id}`}><h3 className="text-xl font-semibold text-brand-navy mt-2" dir="auto">{agent.name}</h3></Link>{agent.background && <p className="mt-3 text-sm text-neutral-600 leading-relaxed line-clamp-3" dir="auto">{agent.background}</p>}</div>
            <div className="px-6 py-4 border-t border-neutral-100 flex items-center justify-between gap-3"><div className="flex gap-2">{agent.phone && <a href={`tel:${agent.phone.replace(/[^\d+]/g, '')}`} aria-label={t('agentsDirectory.call', { name: agent.name })} className="p-2 rounded-lg bg-brand-ivory text-brand-navy hover:bg-neutral-200"><Phone size={16} /></a>}{agent.email && <a href={`mailto:${agent.email}`} aria-label={t('agentsDirectory.email', { name: agent.name })} className="p-2 rounded-lg bg-brand-ivory text-brand-navy hover:bg-neutral-200"><Mail size={16} /></a>}</div><Link to={`/agents/${agent.id}`} className="inline-flex items-center gap-2 text-sm font-medium text-brand-gold">{t('agentsDirectory.profile')}<ArrowUpRight size={16} className="rtl:-scale-x-100" /></Link></div>
          </article>)}</div>}
      </section>
    </div>
  );
};
