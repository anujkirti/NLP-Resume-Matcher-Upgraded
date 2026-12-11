import { useEffect, useMemo, useState } from 'react';
import { getImprovementPlan, improvementReply, simulateEvidence } from '../services/improvementAdvisor.js';
import LocalChat from './LocalChat.jsx';
import Icon from './Icon.jsx';

export default function ScoreAssistant({ resumeText, jdText, result, engine, extractor, pending = false }) {
  const plan = useMemo(() => getImprovementPlan(result), [result]);
  const [selected, setSelected] = useState([]);
  const [simulation, setSimulation] = useState(null);
  const [simulating, setSimulating] = useState(false);
  const [simError, setSimError] = useState('');

  useEffect(() => {
    setSelected(plan.gaps.filter(x => x.need === 'req').slice(0, 3).map(x => x.name));
    setSimulation(null);
  }, [plan]);

  const welcome = pending
    ? 'I am waiting for the current document analysis to finish before giving score-specific advice.'
    : result?.scorable
      ? `Hello! Your current match is ${result.score}/100. I can explain the score breakdown, prioritize real gaps from this job description, suggest resources and projects, and simulate hypothetical evidence using the existing matcher. Learning by itself will not change your real score.`
      : 'Hello! Add both a resume and a job description with recognizable requirements. Then I can use the current SkillMatch score and evidence to make a personalized improvement plan.';

  async function simulate(names = selected) {
    setSimulating(true); setSimError('');
    try {
      const next = await simulateEvidence({ resumeText, jdText, skills: names, engine, extractor, currentScore: result?.score });
      setSimulation(next);
      return next;
    } catch (err) { setSimError(err?.message || 'Simulation failed.'); throw err; }
    finally { setSimulating(false); }
  }

  const canAnalyze = Boolean(result?.scorable && resumeText?.trim() && jdText?.trim() && !pending);
  const chatReply = async (question, history) => {
    if (pending) return 'The documents are still being analyzed. Please send that question again in a moment so I can use the latest score.';
    return improvementReply(question, plan, result, names => simulate(names), history);
  };

  return (
    <>
      <div className="sechead"><h2>Score Improvement Assistant</h2><p>Use the selected job's actual score components, skill matches, and resume evidence to plan your next steps.</p></div>
      {pending && <div className="analysis-status" role="status"><span className="spinner" />Updating analysis from your latest document text…</div>}
      {!canAnalyze && <div className="card advisor-empty"><span className="ichip soft"><Icon name="info" /></span><div><h3>Add both documents to get score-specific advice</h3><p>This assistant does not calculate a separate score. It uses the existing SkillMatch analysis.</p><a className="btn primary sm" href="#documents">Open Documents</a></div></div>}

      <div className="improve-layout">
        <LocalChat title="Resume improvement conversation" subtitle={canAnalyze ? `Current SkillMatch score: ${result.score}/100 · follow-up questions use this analysis.` : 'Waiting for a current resume and job match.'}
          welcome={welcome}
          suggestions={['Why is my current score low?', 'How can I reach an 80+ match score?', 'Which three skills should I learn first?', 'Which programming language fits this job?', 'Suggest projects for my missing skills.', 'Create a 30-day learning roadmap.']}
          reply={chatReply} />
        <aside className="card score-snapshot">
          <span className="eyebrow">CURRENT MATCH</span>
          <div className="score-snapshot-number">{pending ? '…' : result?.scorable ? result.score : '–'}<small>/100</small></div>
          <p className="muted">{pending ? 'Waiting for updated analysis' : result?.scorable ? result.components.filter(c => c.on).sort((a,b) => a.score - b.score).slice(0,2).map(c => `${c.label}: ${Math.round(c.score * 100)}%`).join(' · ') : 'No score yet'}</p>
          <div className="component-list">{!pending && plan.components.filter(c => c.on).map(c => <div key={c.key}><span>{c.label}</span><b>{c.points.toFixed(1)}<small>/{c.max.toFixed(1)}</small></b></div>)}</div>
          {pending && <p className="muted sm">The values above update when current text analysis finishes.</p>}
        </aside>
      </div>

      {canAnalyze && <>
        <section className="advisor-section">
          <div className="sechead"><h3>Skill priorities from this job</h3><p>Ordered by required status and estimated points available if supported by real evidence.</p></div>
          {plan.gaps.length ? <div className="priority-grid">{plan.gaps.slice(0, 8).map(item => <article className="card priority-card" key={item.name}>
            <div className="priority-top"><span className={`badge ${item.need === 'req' ? 'neutral' : 'ghost'}`}>{item.need === 'req' ? 'Required' : 'Preferred'}</span><span className={`badge ${item.priority === 'High' ? 'warn' : 'ghost'}`}>{item.priority} priority</span><b>+{item.gain.toFixed(1)} pts</b></div>
            <h4>{item.name}</h4><p>{item.importance}. {item.why} {item.evidence ? `Resume evidence: “${item.evidence.slice(0, 150)}${item.evidence.length > 150 ? '…' : ''}”` : 'No direct resume evidence was found.'}</p>
            <a href={item.resource.url} {...{ target: '_blank', rel: 'noreferrer noopener' }}>{item.resource.label}<Icon name="arrowUp" size={13} /></a>
            <p className="project-idea"><b>Practice idea:</b> {item.project}</p>
          </article>)}</div> : <p className="card emptyrow">No missing or partial job skills were found. Review Requirements for semantic evidence gaps.</p>}
        </section>

        <section className="advisor-section">
          <div className="sechead"><h3>Personalized learning roadmap</h3><p>Suggested sequence and approximate durations; actual progress depends on your background and available study time.</p></div>
          <div className="roadmap">{plan.roadmap.map((phase, i) => <article className="card roadmap-card" key={phase.phase}>
            <span className="roadmap-phase">PHASE {phase.phase}</span><h4>{phase.title}</h4><span className="badge ghost"><Icon name="clock" size={13} />{phase.duration}</span>
            {phase.skills.length > 0 && <div className="roadmap-skills">{phase.skills.map(skill => <a key={skill.name} href={skill.resource.url} target="_blank" rel="noreferrer noopener">{skill.name} · {skill.resource.label}</a>)}</div>}
            <p><b>Practice:</b> {phase.assignment}</p><p><b>Project:</b> {phase.project}</p>
            {i < plan.roadmap.length - 1 && <Icon className="roadmap-arrow" name="arrowUp" size={17} />}
          </article>)}</div>
        </section>

        <section className="advisor-section">
          <div className="sechead"><h3>What If I Learn These Skills?</h3><p>Choose gaps to add as hypothetical project evidence, then run the original analyzer. Your real resume and score stay unchanged.</p></div>
          <div className="card simulator">
            <div className="simulator-head"><div><span className="eyebrow">HYPOTHETICAL SCENARIO</span><h3>Select missing or partial skills</h3></div><span className="badge ghost">Current score: {result.score}/100</span></div>
            {plan.gaps.length ? <div className="skill-check-grid">{plan.gaps.map(item => <label className="skill-check" key={item.name}>
              <input type="checkbox" checked={selected.includes(item.name)} disabled={simulating} onChange={e => {
                setSelected(s => e.target.checked ? [...s, item.name] : s.filter(x => x !== item.name));
                setSimulation(null); setSimError('');
              }} />
              <span className="check-custom"><Icon name="check" size={13} /></span>
              <span className="check-label"><b>{item.name}</b><small>{item.need === 'req' ? 'Required' : 'Preferred'} · {item.kind === 'missing' ? 'Missing' : 'Partial'}</small></span>
              <span className="check-gain">+{item.gain.toFixed(1)}</span>
            </label>)}</div> : <p className="emptyrow">No skills available for simulation.</p>}
            <div className="simulator-actions"><button type="button" className="btn primary" disabled={!canAnalyze || !selected.length || simulating} onClick={() => simulate()}>
              {simulating ? <><span className="spinner small" />Calculating…</> : <><Icon name="wave" size={16} />Simulate selected skills</>}
            </button><span className="muted sm">Simulation only · no resume edits are saved</span></div>
            {simError && <p className="chat-error" role="alert">{simError}</p>}
            {simulation && <div className="simulation-result" role="status">
              <div className="sim-score"><span>Current</span><b>{simulation.originalScore}</b></div><Icon name="arrowUp" className="sim-arrow" size={18} />
              <div className="sim-score"><span>Hypothetical</span><b>{simulation.score}</b></div>
              <span className={`badge ${simulation.score >= simulation.originalScore ? 'ok' : 'warn'}`}>{simulation.score >= simulation.originalScore ? '+' : ''}{simulation.score - simulation.originalScore} points</span>
              <div className="sim-details"><p><b>Added as example project evidence:</b> {simulation.selected.join(', ')}</p>
                <p>Now matched directly: {simulation.items.filter(x => ['direct','implied'].includes(x.kind)).length}/{simulation.items.length} skills · still missing or partial: {simulation.items.filter(x => ['missing','related','semantic'].includes(x.kind)).map(x => x.name).join(', ') || 'none'}.</p>
                <p className="muted sm">This scenario assumes genuine work is completed and accurately documented. It is hypothetical and does not change your stored resume, current analysis, or qualifications.</p></div>
            </div>}
          </div>
        </section>
      </>}
    </>
  );
}
