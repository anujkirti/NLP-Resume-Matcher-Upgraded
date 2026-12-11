import Icon from './Icon.jsx';

const views = [
  ['overview', 'Overview', 'A live match score, verdict, key indicators, and weighted score breakdown. Use the three shortcuts here to jump to evidence, skill gaps, or the NLP pipeline.'],
  ['documents', 'Documents', 'Upload or paste a resume and job description. Use Highlighted to inspect detected skills, dates, and degrees; use Edit to correct extracted text or paste content. PDF, DOCX, and TXT are supported. Scanned PDFs use browser OCR.'],
  ['requirements', 'Requirements', 'Compares each job requirement against every resume line and shows the closest line, similarity, and strong, partial, or weak status. Switch between TF-IDF and MiniLM here.'],
  ['gaps', 'Skill gaps', 'Ranks missing or partly covered skills by estimated points gained if supported by genuine resume evidence. Recommendations suggest useful edits; they do not change the score automatically.'],
  ['evidence', 'Evidence', 'Shows each requested skill, its match status, credit, and the resume text supporting that match. Filter by matched, partial, or missing and search for a skill.'],
  ['candidates', 'Candidates', 'Ranks the built-in sample resumes and any uploaded resumes against the active job. Select a sample job, add multiple resumes, open a candidate in the main analysis, or export rankings as CSV. Uses TF-IDF for fast ranking.'],
  ['career', 'Career Recommendations', 'Uses detected resume skills, education, experience, certifications, and project sections to rank technology fields and entry-level roles. Choose a field to filter role and employer suggestions; employer links are official career pages, not verified vacancies.'],
  ['improve', 'Score Improvement Assistant', 'Uses the current SkillMatch score and evidence to explain priorities, resources, and a learning roadmap. “What If” adds selected skills only to a temporary hypothetical project and runs the existing analyzer; the saved resume is unchanged.'],
  ['pipeline', 'NLP pipeline', 'Shows live resume and job counts through segmentation, tokenization, stopword removal, stemming, entity extraction, and TF-IDF. Example stem transformations make normalization visible.'],
  ['extraction', 'Extraction', 'Displays the structured profile detected in each document: skills, dated roles and estimated experience, education, job requirements, and important non-skill terms.'],
  ['evaluation', 'Evaluation', 'Measures extraction, candidate ranking, and evidence retrieval against the included hand-labelled demo dataset. Run MiniLM to compare engines. Demo labels are invented and are not a real-world benchmark.'],
];

function Feature({ icon, title, children }) {
  return <article className="card guide-feature"><span className="ichip soft"><Icon name={icon} size={17} /></span><div><h3>{title}</h3><p>{children}</p></div></article>;
}

export default function Guide() {
  return (
    <>
      <div className="guide-hero">
        <span className="badge brand"><Icon name="sparkle" size={13} />Interactive project guide</span>
        <h1>Explore SkillMatch</h1>
        <p>SkillMatch is an explainable resume-to-job matcher. It extracts information from both documents, finds evidence for job requirements, and shows how each part contributes to the match score.</p>
        <a className="btn primary" href="#documents"><Icon name="upload" />Start with documents</a>
      </div>

      <section className="guide-section" aria-labelledby="guide-flow">
        <div className="sechead"><h2 id="guide-flow">A simple workflow</h2><p>Start with text, inspect the evidence, then explore the system's decisions.</p></div>
        <div className="guide-flow">
          {[
            ['01', 'Add both documents', 'Upload PDF, DOCX or TXT, or paste text. Check OCR output in Edit.'],
            ['02', 'Review the match', 'Overview updates as you type. Read the score breakdown and open each evidence row.'],
            ['03', 'Explain and export', 'Inspect gaps, extraction and evaluation; copy or download a report.'],
          ].map(([n, title, body]) => <article className="card guide-step" key={n}><span>{n}</span><h3>{title}</h3><p>{body}</p></article>)}
        </div>
      </section>

      <section className="guide-section" aria-labelledby="guide-controls">
        <div className="sechead"><h2 id="guide-controls">Top bar controls</h2><p>These controls remain available as you move between sections.</p></div>
        <div className="guide-grid">
          <Feature icon="sun" title="Theme">Switch between light and dark appearance. Your choice is saved in this browser.</Feature>
          <Feature icon="sparkle" title="Load sample">Restore the invented resume and job description so the demo can be explored again. If current text is replaced, Undo appears briefly.</Feature>
          <Feature icon="download" title="Download">Save a plain-text match report with the score and supporting analysis.</Feature>
          <Feature icon="copy" title="Copy report">Copy the same report to the clipboard for use in a project presentation or notes.</Feature>
          <Feature icon="target" title="Matching engine">TF-IDF compares word overlap. MiniLM compares sentence meaning and downloads its model on first use; it can fall back to TF-IDF if unavailable. Resume and job text are saved in this browser's local storage for convenience.</Feature>
          <Feature icon="list" title="Navigation">Use the sidebar or the horizontal section bar. The selected section is stored in the URL hash, so refresh and browser Back work.</Feature>
        </div>
      </section>

      <section className="guide-section" aria-labelledby="guide-views">
        <div className="sechead"><h2 id="guide-views">Every screen</h2><p>Use a section link to open the feature directly.</p></div>
        <div className="guide-view-list">
          {views.map(([id, title, description]) => <a className="card guide-view" href={`#${id}`} key={id}>
            <span><b>{title}</b><small>{description}</small></span><Icon name="arrowUp" size={16} />
          </a>)}
        </div>
      </section>

      <section className="guide-section" aria-labelledby="guide-score">
        <div className="sechead"><h2 id="guide-score">How the score is calculated</h2><p>The result is a weighted text match, not a hiring decision or a measure of a person's ability.</p></div>
        <div className="card guide-score">
          <div className="guide-score-intro"><b>Up to 100 points</b><span>Parts with no requirement in the job description are removed, and the remaining weights are rescaled.</span></div>
          <div className="guide-weights">{[
            ['45', 'Required skills'], ['20', 'Experience'], ['15', 'Requirement match'], ['10', 'Preferred skills'], ['5', 'Keyword coverage'], ['5', 'Education'],
          ].map(([n, label]) => <div key={label}><b>{n}<small> pts</small></b><span>{label}</span></div>)}</div>
          <div className="guide-credit"><h3>Skill evidence credit</h3><p>Direct use in experience or projects: 100%. Mention elsewhere: 90%. Skills-list-only mention: 85%. Implied by a more specific skill: 80%. Described without naming it (MiniLM): 60%. Close alternative: 30–60%. Missing: 0%. Soft skills receive half weight.</p></div>
          <p className="guide-note"><Icon name="info" size={16} />Scores depend on the text and the built-in skill dictionary. The demo dataset is small and invented. Check extracted text and evidence, especially for OCR, dates, negation, or skills outside the dictionary.</p>
        </div>
      </section>
      <p className="guide-note"><Icon name="info" size={16} />The assistants use local, profile-grounded recommendation logic. There is no external LLM or vacancy API configured; chat answers are not generated by ChatGPT, and job links must be checked for current openings.</p>
    </>
  );
}
