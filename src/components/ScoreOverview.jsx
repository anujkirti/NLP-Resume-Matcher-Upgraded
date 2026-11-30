import { verdict } from '../nlp/analyze.js';
import Icon from './Icon.jsx';

const f1 = n => (Math.round(n * 10) / 10).toFixed(1);
const R = 78, C = 2 * Math.PI * R, ARC = C * 0.75; // 270° gauge
// One colour per score part, shared by the stacked bar and the list.
const SHADES = ['var(--c1)', 'var(--c2)', 'var(--c3)', 'var(--c4)', 'var(--c5)', 'var(--c6)'];
const PART_ORDER = ['req', 'sem', 'pref', 'exp', 'kw', 'edu'];
const colour = key => SHADES[PART_ORDER.indexOf(key)];
const tone = s => (s >= 75 ? 'ok' : s >= 50 ? 'warn' : 'bad');

function Gauge({ score }) {
  return (
    <div className="gauge">
      <svg viewBox="0 0 200 200" role="img" aria-label={score == null ? 'No score yet' : `Match score ${score} out of 100`}>
        <circle cx="100" cy="100" r={R} className="track" strokeDasharray={`${ARC} ${C}`} transform="rotate(135 100 100)" />
        {score != null && (
          <circle cx="100" cy="100" r={R} className="value" strokeDasharray={`${(ARC * score) / 100} ${C}`} transform="rotate(135 100 100)" />
        )}
      </svg>
      <div className="gnum"><b>{score ?? '–'}</b><span>/ 100</span></div>
    </div>
  );
}

function Kpi({ icon, label, value, sub, pct }) {
  return (
    <div className="card kpi">
      <div className="kpitop"><span className="ichip"><Icon name={icon} size={16} /></span>{label}</div>
      <div className="kpival">{value}</div>
      {pct != null && <div className="mini"><i style={{ width: `${Math.min(100, pct * 100)}%` }} /></div>}
      <p className="kpisub">{sub}</p>
    </div>
  );
}

export default function ScoreOverview({ result }) {
  if (!result?.scorable) return (
    <div className="card empty-state">
      <Gauge score={null} />
      <div>
        <h3>No score yet</h3>
        <p>{result
          ? 'The job description needs at least one known skill, a years-of-experience line or a degree.'
          : 'Add a resume and a job description, or load the sample.'}</p>
        <a className="btn primary" href="#documents">Open documents</a>
      </div>
    </div>
  );
  const full = a => a.filter(x => x.kind === 'direct' || x.kind === 'implied').length;
  const missing = result.items.filter(x => x.kind === 'missing').length;
  const reqPartial = result.required.filter(x => x.kind === 'related' || x.kind === 'semantic').length;
  const on = result.components.filter(c => c.on);
  const t = tone(result.score);
  const ranked = [...on].sort((a, b) => b.score - a.score);
  const best = ranked[0], worst = ranked[ranked.length - 1];

  return (
    <div className="overview">
      <div className="card scorecard">
        <div className="cardhead"><h3>Match score</h3><span className={`badge ${t}`}><span className="bdot" />{verdict(result.score)}</span></div>
        <Gauge score={result.score} />
        <p className="scoresub">
          {result.items.length ? <>
            Covers <b>{full(result.required)} of {result.required.length}</b> required and{' '}
            <b>{full(result.preferred)} of {result.preferred.length}</b> nice-to-have skills.
          </> : 'No known skills found in the job post, so the score rests on the other parts.'}
        </p>
        <div className="extremes">
          {[['Strongest', best], ['Weakest', worst]].map(([label, c]) => (
            <div key={label}><span className="muted">{label}</span><b>{c.label}</b><span className="pct">{Math.round(c.score * 100)}%</span></div>
          ))}
        </div>
      </div>

      <div className="ovright">
        <div className="kpis">
          <Kpi icon="target" label="Required skills" value={<>{full(result.required)}<small>/{result.required.length}</small></>}
            pct={result.required.length ? full(result.required) / result.required.length : 0}
            sub={!result.required.length ? 'None detected in the job post' : reqPartial ? `${reqPartial} partly covered` : `${result.required.length - full(result.required)} missing`} />
          <Kpi icon="clock" label="Experience" value={<>{result.haveYears}<small> yrs</small></>}
            pct={result.needYears ? (result.needYears.years ? result.haveYears / result.needYears.years : 1) : null}
            sub={result.needYears ? `${result.needYears.years}+ yrs asked` : 'No requirement stated'} />
          <Kpi icon="wave" label="Text similarity" value={result.cosine.toFixed(2)} pct={result.cosine}
            sub="TF-IDF cosine, 0 to 1" />
          <Kpi icon="x" label="Missing skills" value={missing}
            sub={`${result.items.length} skills asked in total`} />
        </div>

        <div className="card breakdown">
          <div className="cardhead">
            <div><h3>Score breakdown</h3><p className="muted">How the {result.score} points were earned</p></div>
          </div>
          <div className="sbar" aria-hidden="true">
            {on.map(c => <i key={c.key} style={{ width: `${c.points}%`, background: colour(c.key) }} />)}
          </div>
          <ul className="parts">
            {result.components.map(c => (
              <li key={c.key} className={c.on ? '' : 'off'}>
                <span className="sw" style={{ background: c.on ? colour(c.key) : 'var(--border)' }} />
                <div className="ptxt"><b>{c.label}</b><span>{c.detail}</span></div>
                <span className="pval">{c.on ? <>{f1(c.points)}<small> / {f1(c.max)}</small></> : <small>Not scored</small>}</span>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </div>
  );
}
