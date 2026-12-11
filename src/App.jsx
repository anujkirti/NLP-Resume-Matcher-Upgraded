import { useDeferredValue, useEffect, useMemo, useRef, useState } from 'react';
import { analyze, verdict, WEIGHTS } from './nlp/analyze.js';
import { SAMPLE_RESUME, SAMPLE_JD } from './data/samples.js';
import { buildReport } from './utils/report.js';
import { copyText, download } from './utils/download.js';
import { useEmbeddingModel, useSemantic } from './hooks/useSemantic.js';
import Icon from './components/Icon.jsx';
import EngineSwitch from './components/EngineSwitch.jsx';
import ScoreOverview from './components/ScoreOverview.jsx';
import DocPanel from './components/DocPanel.jsx';
import Requirements from './components/Requirements.jsx';
import Gaps from './components/Gaps.jsx';
import EvidenceTable from './components/EvidenceTable.jsx';
import Candidates from './components/Candidates.jsx';
import Pipeline from './components/Pipeline.jsx';
import Extracted from './components/Extracted.jsx';
import Evaluation from './components/Evaluation.jsx';
import Guide from './components/Guide.jsx';
import CareerAdvisor from './components/CareerAdvisor.jsx';
import ScoreAssistant from './components/ScoreAssistant.jsx';

const load = (key, fallback) => { try { return localStorage.getItem(key) ?? fallback; } catch { return fallback; } };
const save = (key, value) => { try { localStorage.setItem(key, value); } catch { /* storage unavailable */ } };

const NAV = [
  ['Start here', [['guide', 'Project guide', 'info']]],
  ['Analysis', [
    ['overview', 'Overview', 'dashboard'],
    ['documents', 'Documents', 'file'],
    ['requirements', 'Requirements', 'check'],
    ['gaps', 'Skill gaps', 'target'],
    ['evidence', 'Evidence', 'list'],
  ]],
  ['Screening', [['candidates', 'Candidates', 'user']]],
  ['AI Career Advisor', [
    ['career', 'Career Recommendations', 'sparkle'],
    ['improve', 'Score Improvement Assistant', 'wave'],
  ]],
  ['Under the hood', [
    ['pipeline', 'NLP pipeline', 'flow'],
    ['extraction', 'Extraction', 'layers'],
    ['evaluation', 'Evaluation', 'wave'],
  ]],
];
const ALL = NAV.flatMap(([, items]) => items);
const firstLine = t => (t.split(/\r?\n/).find(l => l.trim()) || '').trim();
const viewFromHash = () => {
  const id = window.location.hash.slice(1);
  return ALL.some(([k]) => k === id) ? id : 'overview';
};
const systemTheme = () => (window.matchMedia?.('(prefers-color-scheme: dark)').matches ? 'dark' : 'light');

/** One page per sidebar item, kept in the URL so Back and refresh work. */
function useView() {
  const [view, setView] = useState(viewFromHash);
  useEffect(() => {
    const onHash = () => { setView(viewFromHash()); window.scrollTo({ top: 0, behavior: 'instant' }); };
    window.addEventListener('hashchange', onHash);
    return () => window.removeEventListener('hashchange', onHash);
  }, []);
  useEffect(() => {
    document.querySelector('.mnav a.on')?.scrollIntoView({ block: 'nearest', inline: 'center', behavior: 'instant' });
  }, [view]);
  return view;
}
const go = id => { window.location.hash = id; };

// Hidden views stay mounted, so filters, uploads and evaluation results survive switching pages.
const View = ({ id, view, children }) => <section id={`view-${id}`} className="sec" hidden={view !== id}>{children}</section>;

const NoData = () => (
  <div className="card empty-state">
    <div><h3>Nothing to show yet</h3><p>Add both a resume and a job description first.</p><a className="btn primary" href="#documents">Open documents</a></div>
  </div>
);

export default function App() {
  const [resume, setResume] = useState(() => load('rm-resume', SAMPLE_RESUME));
  const [jd, setJd] = useState(() => load('rm-jd', SAMPLE_JD));
  const [theme, setTheme] = useState(() => load('rm-theme', '') || systemTheme());
  const [toast, setToast] = useState({ show: false, msg: '', undo: null });
  const timer = useRef(0);
  const view = useView();
  useEffect(() => save('rm-resume', resume), [resume]);
  useEffect(() => save('rm-jd', jd), [jd]);
  useEffect(() => { document.documentElement.dataset.theme = theme; }, [theme]);

  // Typing stays smooth: analysis runs on a deferred copy of the text.
  const r = useDeferredValue(resume), j = useDeferredValue(jd);
  const model = useEmbeddingModel();
  const base = useMemo(() => (r.trim() && j.trim() ? analyze(r, j) : null), [r, j]);
  const { semantic, busy, error } = useSemantic(r, j, model, base);
  const result = useMemo(() => (base && semantic ? analyze(r, j, undefined, { semantic }) : base), [base, semantic]); // eslint-disable-line react-hooks/exhaustive-deps

  const flash = (msg, undo = null) => {
    clearTimeout(timer.current);
    setToast({ show: true, msg, undo });
    timer.current = setTimeout(() => setToast(t => ({ ...t, show: false })), undo ? 6000 : 2200);
  };
  /** Replace document text, offering a way back if it overwrote something. */
  const replace = (next, msg) => {
    const before = { resume, jd };
    const lost = Object.keys(next).some(k => before[k].trim() && before[k] !== next[k]);
    if ('resume' in next) setResume(next.resume);
    if ('jd' in next) setJd(next.jd);
    flash(msg, lost ? () => {
      if ('resume' in next) setResume(before.resume);
      if ('jd' in next) setJd(before.jd);
      flash('Restored');
    } : null);
  };
  const copy = async () => flash((await copyText(buildReport(result))) ? 'Report copied to clipboard' : 'Copy was blocked. Use Download instead.');
  const saveReport = () => { download('match-report.txt', buildReport(result)); flash('Report downloaded'); };
  const flipTheme = () => { const next = theme === 'dark' ? 'light' : 'dark'; setTheme(next); save('rm-theme', next); };

  const [role, company] = firstLine(jd).split(/\s+[—–-]\s+/);
  const candidate = firstLine(resume);
  const label = ALL.find(([id]) => id === view)[1];
  const scored = result?.scorable;

  return (
    <div className="shell">
      <aside className="side">
        <a className="logo" href="#overview"><span className="mark"><Icon name="sparkle" size={16} /></span>SkillMatch</a>
        {NAV.map(([group, items]) => (
          <div key={group} className="navgroup">
            <p className="sidelabel">{group}</p>
            <nav>
              {items.map(([id, name, icon]) => (
                <a key={id} href={`#${id}`} className={view === id ? 'on' : ''} aria-current={view === id ? 'page' : undefined}>
                  <Icon name={icon} />{name}
                </a>
              ))}
            </nav>
          </div>
        ))}
        <div className="sidecard">
          <p className="sidelabel flush">Matching engine</p>
          <EngineSwitch model={model} compact />
          <p>{model.state.status === 'ready' ? 'MiniLM embeddings · in-browser' : model.state.status === 'loading' ? `Downloading… ${model.state.progress}%` : model.state.status === 'error' ? 'Model unavailable. Using TF-IDF.' : 'TF-IDF word overlap'}</p>
        </div>
      </aside>

      <div className="main">
        <header className="topbar">
          <div className="crumbs">
            <span className="mlogo"><span className="mark"><Icon name="sparkle" size={14} /></span></span>
            <b>{label}</b>
            {scored && view !== 'overview' && (
              <a className="scorepill" href="#overview" title={verdict(result.score)}><b>{result.score}</b>/100</a>
            )}
          </div>
          <div className="actions">
            <button type="button" className="btn icon-only" onClick={flipTheme} aria-label={theme === 'dark' ? 'Switch to light theme' : 'Switch to dark theme'} title="Light / dark theme">
              <Icon name={theme === 'dark' ? 'sun' : 'moon'} />
            </button>
            <button type="button" className="btn" onClick={() => replace({ resume: SAMPLE_RESUME, jd: SAMPLE_JD }, 'Sample loaded')} title="Load sample">
              <Icon name="sparkle" /><span className="lbl">Load sample</span>
            </button>
            <button type="button" className="btn" onClick={saveReport} disabled={!result} title="Download report">
              <Icon name="download" /><span className="lbl">Download</span>
            </button>
            <button type="button" className="btn primary" onClick={copy} disabled={!result} title="Copy report">
              <Icon name="copy" /><span className="lbl">Copy report</span>
            </button>
          </div>
        </header>
        <nav className="mnav scroll" aria-label="Sections">
          {ALL.map(([id, name]) => <a key={id} href={`#${id}`} className={view === id ? 'on' : ''}>{name}</a>)}
        </nav>

        <main className="content">
          <View id="overview" view={view}>
            <div className="hero">
              <div>
                <h1>{role || 'Resume and job match'}</h1>
                <p className="meta">
                  {company && <span><Icon name="briefcase" size={15} />{company}</span>}
                  {candidate && <span><Icon name="user" size={15} />{candidate}</span>}
                  <span><Icon name="sparkle" size={15} />{result?.engine === 'minilm' ? 'MiniLM embeddings' : 'TF-IDF engine'}{busy ? ' · updating…' : ''}</span>
                </p>
              </div>
              <a className="btn" href="#documents"><Icon name="upload" />Change documents</a>
            </div>
            <ScoreOverview result={result} />
            <div className="method card">
              <Icon name="info" />
              <div>
                <h3>How the score works</h3>
                <p>
                  Required skills {WEIGHTS.req} · experience {WEIGHTS.exp} · requirement match {WEIGHTS.sem} · preferred skills{' '}
                  {WEIGHTS.pref} · keyword coverage {WEIGHTS.kw} · education {WEIGHTS.edu}. Parts the job post doesn't mention are
                  dropped and the rest rescaled to 100. Skill credit: used in experience or projects 100%, mentioned elsewhere 90%,
                  only in a skills list 85%, implied by a more specific skill 80%, described without being named (MiniLM) 60%, a
                  close alternative 30–60%. Soft skills count half. Sample resumes and job posts are invented.
                </p>
              </div>
            </div>
            <div className="overview-links" aria-label="Explore analysis views">
              <a className="card overview-link" href="#requirements"><span className="ichip soft"><Icon name="check" size={16} /></span><span><b>Review evidence</b><small>See the closest resume line for each job requirement.</small></span><Icon name="arrowUp" size={16} /></a>
              <a className="card overview-link" href="#gaps"><span className="ichip soft"><Icon name="target" size={16} /></span><span><b>Prioritize gaps</b><small>Find missing skills and estimated score gains.</small></span><Icon name="arrowUp" size={16} /></a>
              <a className="card overview-link" href="#pipeline"><span className="ichip soft"><Icon name="flow" size={16} /></span><span><b>Explain the NLP</b><small>Inspect the processing steps and live counts.</small></span><Icon name="arrowUp" size={16} /></a>
            </div>
          </View>

          <View id="guide" view={view}><Guide /></View>

          <View id="documents" view={view}>
            <div className="sechead"><h2>Documents</h2><p>Upload or paste both texts. Highlighted view shows what the NLP extracted.</p></div>
            <div className="docs">
              <DocPanel title="Resume" icon="user" kind="resume" value={resume} onChange={setResume}
                onClear={() => replace({ resume: '' }, 'Resume cleared')} entities={r === resume ? result?.entities.resume : undefined} />
              <DocPanel title="Job description" icon="briefcase" kind="jd" value={jd} onChange={setJd}
                onClear={() => replace({ jd: '' }, 'Job description cleared')} entities={j === jd ? result?.entities.jd : undefined} />
            </div>
          </View>

          <View id="requirements" view={view}>{result ? <Requirements result={result} model={model} busy={busy} error={error} /> : <NoData />}</View>
          <View id="gaps" view={view}>{result ? <Gaps result={result} /> : <NoData />}</View>
          <View id="evidence" view={view}>{result ? <EvidenceTable items={result.items} /> : <NoData />}</View>
          <View id="candidates" view={view}>
            {jd.trim()
              ? <Candidates jd={j} resume={r} onPickJob={text => replace({ jd: text }, 'Job description changed')}
                  onOpen={text => { replace({ resume: text }, 'Resume opened'); go('overview'); }} />
              : <NoData />}
          </View>
          <View id="career" view={view}><CareerAdvisor resumeText={resume} /></View>
          <View id="improve" view={view}><ScoreAssistant resumeText={resume} jdText={jd} result={result}
            engine={result?.engine || 'tfidf'} extractor={model.extractor.current} pending={resume !== r || jd !== j || (model.active && busy)} /></View>
          <View id="pipeline" view={view}>{result ? <Pipeline result={result} /> : <NoData />}</View>
          <View id="extraction" view={view}>{result ? <Extracted result={result} /> : <NoData />}</View>
          <View id="evaluation" view={view}><Evaluation model={model} /></View>
        </main>
      </div>
      <div className={`toast${toast.show ? ' show' : ''}`} role="status">
        <Icon name="check" size={16} />{toast.msg}
        {toast.undo && <button type="button" onClick={toast.undo} tabIndex={toast.show ? 0 : -1}>Undo</button>}
      </div>
    </div>
  );
}
