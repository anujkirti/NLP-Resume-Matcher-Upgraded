import { useEffect, useMemo, useState } from 'react';
import { careerReply, employersForField, extractCareerProfile, recommendCareer } from '../services/careerAdvisor.js';
import LocalChat from './LocalChat.jsx';
import Icon from './Icon.jsx';

const external = { target: '_blank', rel: 'noreferrer noopener' };

function Chips({ values, tone = '' }) {
  if (!values?.length) return <span className="muted sm">None detected</span>;
  return <div className="chips">{values.map(v => <span className={`chip ${tone}`} key={v}>{v}</span>)}</div>;
}

export default function CareerAdvisor({ resumeText }) {
  const profile = useMemo(() => extractCareerProfile(resumeText), [resumeText]);
  const recommendations = useMemo(() => recommendCareer(profile), [profile]);
  const top = recommendations.fields[0];
  const [selectedFieldId, setSelectedFieldId] = useState('');
  useEffect(() => { setSelectedFieldId(top?.id || ''); }, [top?.id]);
  const selectedField = recommendations.fields.find(f => f.id === selectedFieldId) || top;
  const selectedRoles = recommendations.roles.filter(r => !selectedField || r.field === selectedField.name);
  const selectedCompanies = selectedField ? employersForField(selectedField.name) : recommendations.companies;
  const respond = (q, history) => {
    const mentioned = recommendations.fields.find(f => q.toLowerCase().includes(f.name.toLowerCase()));
    const field = mentioned || selectedField;
    if (mentioned) setSelectedFieldId(mentioned.id);
    const roles = recommendations.roles.filter(r => !field || r.field === field.name);
    const companies = field ? employersForField(field.name) : recommendations.companies;
    return careerReply(q, profile, recommendations, history, field ? { ...field, roles, companies } : null);
  };
  const welcome = profile.hasResume
    ? `Hello! I reviewed the skills, education, projects, and experience detected in your resume. I can suggest career directions, entry-level roles, employers to research, and places to search for jobs. These are profile-based recommendations, not live vacancies or employment guarantees.`
    : 'Hello! I can recommend career directions from your resume. Add a resume in Documents and I will base suggestions on the information the existing extractor finds.';

  return (
    <>
      <div className="sechead"><h2>AI Career Advisor</h2><p>Explore fields and entry-level roles that align with skills actually detected in your resume.</p></div>
      {!profile.hasResume && <div className="card advisor-empty"><span className="ichip soft"><Icon name="file" /></span><div><h3>Add your resume to personalize recommendations</h3><p>The advisor reuses the app's resume extraction engine. It does not ask you to upload the document again.</p><a className="btn primary sm" href="#documents">Open Documents</a></div></div>}
      {profile.hasResume && <div className="card profile-strip">
        <div><span className="eyebrow">RESUME PROFILE DETECTED</span><h3>{profile.skills.length} recognized skills{profile.degree ? ` · ${profile.degree.name}` : ''}{profile.experience.years ? ` · about ${profile.experience.years} yrs dated experience` : ''}</h3></div>
        <Chips values={profile.skills.slice(0, 12)} />
        {(profile.projectLines.length > 0 || profile.certLines.length > 0 || profile.experience.ranges.length > 0) && <div className="profile-evidence">
          {profile.experience.ranges.slice(0, 2).map(range => <p className="muted sm" key={range.text}><b>Experience evidence:</b> {range.text}</p>)}
          {profile.projectLines.slice(0, 3).map(line => <p className="muted sm" key={line}><b>Project evidence:</b> {line}</p>)}
          {profile.certLines.slice(0, 2).map(line => <p className="muted sm" key={line}><b>Course / certification text:</b> {line}</p>)}
        </div>}
      </div>}

      <div className="career-chat-layout">
        <LocalChat title="Career conversation" subtitle="Ask follow-up questions about your career direction." welcome={welcome}
          suggestions={['Which technology field fits my resume?', 'Which job roles can I apply for?', 'Which companies should I target?', 'Where can I apply for internships?', 'What skills should I learn next?']}
          reply={respond} />
        <aside className="card career-snapshot">
          <span className="eyebrow">TOP PROFILE MATCH</span>
          {top ? <><h3>{top.name}</h3><div className="suitability"><b>{top.score}</b><span>/100 estimated suitability</span></div><p>{top.why}</p><p className="muted sm">Other directions: {recommendations.fields.slice(1, 4).map(f => f.name).join(' · ') || 'No other strong overlap detected.'}</p></>
            : <><h3>Waiting for resume data</h3><p className="muted">Add a resume to see skill-based field recommendations.</p></>}
          <p className="tiny-note"><Icon name="info" size={14} />Suitability is an estimate from skill overlap and resume sections, not an employment probability.</p>
        </aside>
      </div>

      <section className="advisor-section">
        <div className="sechead"><h3>Recommended technology fields</h3><p>Fields without a recognized skill match are left out.</p></div>
        {recommendations.fields.length ? <div className="advisor-grid">{recommendations.fields.map(field => <article className={`card rec-card${selectedField?.id === field.id ? ' selected' : ''}`} key={field.id}>
          <div className="rec-card-head"><div><h3>{field.name}</h3><p>{field.industries.slice(0, 3).join(' · ')}</p></div><span className="rec-score">{field.score}<small>/100</small></span></div>
          <p>{field.why}</p>
          <h4>Skills found in resume</h4><Chips values={field.matchedSkills} tone="okc" />
          <h4>Skills to build next</h4><Chips values={field.missingSkills.slice(0, 4)} />
          <p className="role-next"><b>Possible first roles:</b> {field.roles.join(' · ')}</p>
          <p className="role-next"><b>Next step:</b> {field.projects[0]}</p>
          <button type="button" className={`btn sm${selectedField?.id === field.id ? ' primary' : ''}`} aria-pressed={selectedField?.id === field.id} onClick={() => setSelectedFieldId(field.id)}>{selectedField?.id === field.id ? 'Selected direction' : 'Explore this field'}</button>
        </article>)}</div> : <p className="card emptyrow">No career field has enough skill overlap yet. Check the extracted resume text in Documents → Highlighted or Edit.</p>}
      </section>

      <section className="advisor-section">
        <div className="sechead"><h3>{selectedField ? `Entry-level roles for ${selectedField.name}` : 'Entry-level role ideas'}</h3><p>Preparation estimates use overlap with each role's listed skills. Confirm requirements on the employer's current posting.</p></div>
        {selectedRoles.length ? <div className="advisor-grid roles-grid">{selectedRoles.map(role => <article className="card role-card" key={role.title}>
          <div className="role-title"><span className="ichip soft"><Icon name="briefcase" size={16} /></span><div><h4>{role.title}</h4><span className="muted sm">{role.field} · {role.score}% skill overlap estimate</span></div></div>
          <p><b>Relevant evidence:</b> {role.relevantSkills.join(', ')}</p>
          <p><b>Additional skills:</b> {role.missingSkills.join(', ') || 'No role-specific skills missing from this small profile.'}</p>
          <p className="muted sm">{role.preparation}</p>
        </article>)}</div> : <p className="card emptyrow">Add more project and skill details to your resume to get role suggestions.</p>}
      </section>

      <section className="advisor-section">
        <div className="sechead"><h3>{selectedField ? `Employers for ${selectedField.name}` : 'Suggested employers and job platforms'}</h3><p>Employer links are official career pages. These suggestions do not mean a vacancy is currently open.</p></div>
        <div className="advisor-grid employer-grid">{selectedCompanies.map(c => <article className="card employer-card" key={c.name}>
          <h4>{c.name}</h4><p>{c.domain}</p><p className="muted sm">Relevant role areas: {c.roles.join(', ')}</p>
          <a href={c.href} {...external}>Visit official careers page <Icon name="arrowUp" size={13} /></a>
        </article>)}</div>
        <div className="platform-grid">{recommendations.platforms.map(p => <a className="card platform-card" href={p.href} {...external} key={p.name}><span><b>{p.name}</b><small>{p.use}</small></span><Icon name="arrowUp" size={14} /></a>)}</div>
      </section>
    </>
  );
}
