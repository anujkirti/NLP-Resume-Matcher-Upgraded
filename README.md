# SkillMatch — Resume ↔ Job Description Matcher (NLP project)

A React app that parses a resume and a job description (JD), extracts skills, experience and education with a
classic NLP pipeline, matches every JD requirement to resume evidence with **TF-IDF or MiniLM sentence embeddings**,
and computes an **explainable match score** that lists the missing skills and how many points each is worth.
It also ranks many candidates against one job and **evaluates itself** against a hand-labelled dataset.

Everything runs in the browser — no server and no API keys. The MiniLM model (≈23 MB) downloads from the
Hugging Face Hub the first time you switch to it, then the browser caches it.

## Run it

```bash
npm install
npm run dev        # open the URL Vite prints (usually http://localhost:5173)
npm test           # unit tests for the NLP code (Vitest)
npm run build      # production build in dist/
```

Requires Node.js 18 or newer.

## Design

One page per sidebar item (the URL hash keeps your place), a plum sidebar and score card, a highlighter-yellow
accent, and green / amber / red for matched / partial / missing. Figtree and Bricolage Grotesque are bundled, so no
font server is needed. Light and dark themes (button in the top bar), responsive down to 360px.

Upload PDF, DOCX or TXT files, or paste text. Image-only PDFs (scans, design exports) are read with OCR
(Tesseract, in the browser; the engine and English data are served by the app). Copy or download the match report, and export the candidate ranking as CSV.
Resume text, job text, and the selected theme are saved in browser local storage. The first MiniLM use downloads its model from Hugging Face; the model is cached by the browser.

## UI guide: what each control and screen does

The app is organized as linked sections. Use the desktop sidebar or the horizontal section bar on smaller screens.
The current section is stored in the URL hash, so refresh and browser Back keep the selected view. The in-app
**Project guide** explains the workflow, controls, scoring weights, and limitations.

### Start here

1. Open **Documents** and upload or paste a resume and job description. The built-in sample is available from
   **Load sample** in the top bar.
2. Review **Overview** for the score and score breakdown.
3. Open **Requirements**, **Evidence**, and **Skill gaps** to inspect the lines and skills behind the result.
4. Use **NLP pipeline**, **Extraction**, and **Evaluation** to demonstrate how the system works.
5. Open **AI Career Advisor** for resume-based career suggestions or **Score Improvement Assistant** for a job-specific roadmap and score simulation.

### Top bar and document controls

| Control | Function |
|---|---|
| Theme button | Switch between light and dark appearance; saved in this browser. |
| Load sample | Load the invented sample resume and job description. If this replaces non-empty text, an Undo action is offered briefly. |
| Download | Download a plain-text report for the current analysis. Disabled until both documents can be analyzed. |
| Copy report | Copy the same report to the clipboard. |
| Matching engine | The sidebar switch or Requirements switch selects TF-IDF or MiniLM. TF-IDF is local and immediate. MiniLM downloads on first use and reports progress; when unavailable, the app uses TF-IDF. |
| Browse / drag and drop | Read PDF, DOCX, or TXT into the relevant document panel. Image-only PDFs use OCR. Check the extracted text before relying on it. |
| Highlighted / Edit | Inspect extracted entities in context, or edit/paste the document text. Analysis updates as text changes. |
| Clear document | Remove that document's text. An Undo action is offered when existing content was replaced. |

### Screens in the sidebar

| Screen | What it shows or does |
|---|---|
| **Project guide** | Guided workflow, top-bar controls, all screen descriptions, score weights and evidence-credit rules, and limitations. |
| **Overview** | Match score out of 100, verdict, required and preferred skill counts, experience, TF-IDF text similarity, missing-skill count, and weighted component breakdown. Three shortcuts open requirements, gaps, and pipeline. |
| **Documents** | Resume and job text editors, PDF/DOCX/TXT upload, OCR status/errors, entity highlighting, and counts of lines and skill mentions. |
| **Requirements** | For each extracted job requirement, the closest resume line, similarity, strong/partial/weak status, and engine selector. |
| **Skill gaps** | Missing or partial skills sorted by potential points, plus suggestions based on missing evidence, experience dates, education, and job-post terms. Suggestions do not edit the resume. |
| **Evidence** | Every job skill with required/preferred status, match classification, credit, explanatory reason, and supporting resume text. Filter by status or search by skill. |
| **Candidates** | Rank built-in and uploaded resumes against the active job. Choose one of the sample job posts, add several resumes, open one in the main analysis, export a CSV, or remove added resumes. Ranking uses TF-IDF for speed. |
| **Career Recommendations** | Reuses extracted resume skills, dates, education, projects, and certification/course mentions to rank relevant fields and entry-level roles. Select a field to filter role and employer suggestions. Official career links are provided, but current vacancies are not checked. |
| **Score Improvement Assistant** | Explains the current score components and evidence; prioritizes actual missing or partial skills from the selected job; suggests learning resources, projects, and an estimated roadmap. The “What If” simulator temporarily adds selected skills as hypothetical project evidence and re-runs the existing analyzer. It never edits the saved resume. |
| **NLP pipeline** | Live counts for segmentation, tokenization, stopword removal, stemming, entity extraction, and TF-IDF, plus examples of stemmed terms. |
| **Extraction** | Structured skills, role date ranges and inferred experience, degrees, job requirements, and high-weight non-skill TF-IDF terms. |
| **Evaluation** | Skill-extraction precision/recall/F1, ranking correlation/top-pick agreement, evidence accuracy, and examples of errors against the bundled hand-labelled demo data. The optional MiniLM run compares retrieval and ranking engines. |

### Reading the score

The default score weights are **45** required skills, **20** experience, **15** requirement matching, **10** preferred
skills, **5** keyword coverage, and **5** education. When the job post does not state a component, it is excluded and
the remaining weights are scaled to 100. Evidence affects skill credit: experience/project use earns 100%, other
mentions 90%, a skills-list-only mention 85%, an implied skill 80%, semantic description without the skill name 60%
(MiniLM), a related alternative 30–60%, and no evidence 0%. Soft skills count half.

The score measures evidence found in the submitted text. It does not assess a person or make a hiring decision.
Extraction depends on a maintained skill dictionary and patterns, OCR can make mistakes, and the evaluation dataset
is tiny and invented. Verify the highlighted text and evidence, and do not add skills unless they are accurate.

### Career assistant implementation

The career and score assistants run locally in the browser. They use the existing extraction functions, skill catalog,
and current `analyze()` result to produce profile-grounded recommendations. They do not call an external LLM, send
resume text to an AI API, or check live job vacancies. Chat messages are conversational interfaces around the local
recommendation services, not generative model output. No new runtime dependencies or API keys are required.

The score simulator appends the selected missing/partial skills to a temporary “hypothetical project evidence” line,
then calls the existing analyzer (and MiniLM semantic pass when MiniLM is the active engine). It displays the new
score and remaining skill gaps without changing the real resume or persisted analysis. The scenario assumes the
candidate genuinely completes and can document that work; it is not an assessment of current qualifications.

## Project structure

```
src/
  nlp/                 ← all the NLP logic, plain JavaScript (no React), easy to test
    preprocess.js      tokenization, stopwords, Porter-style stemmer
    skills.js          skill gazetteer (~110 skills, aliases, implications, related groups)
    extract.js         section segmentation, skill NER, date ranges → years, degree detection
    similarity.js      TF-IDF vectors and cosine similarity (document level, keyword coverage)
    semantic.js        requirement ↔ resume-line matching: TF-IDF engine and MiniLM embedding engine
    analyze.js         runs the pipeline and computes the score
    evaluate.js        P/R/F1, Spearman ρ, accuracy@1 against the labelled dataset
    analyze.test.js    unit tests
  hooks/useSemantic.js loads MiniLM on demand and recomputes embeddings as you type
  services/
    careerAdvisor.js       profile-grounded field, role, employer and platform recommendations
    improvementAdvisor.js  score explanations, learning roadmap and hypothetical score simulation
  components/
    Icon.jsx           one consistent 24px stroke icon set
    EngineSwitch.jsx   TF-IDF ↔ MiniLM switch with download progress
    Requirements.jsx   each JD requirement with its closest resume line and similarity
    Candidates.jsx     rank many resumes against one job (upload several at once)
    Evaluation.jsx     metrics, error analysis and the TF-IDF vs MiniLM comparison
    CareerAdvisor.jsx  career recommendation view and local conversational interface
    ScoreAssistant.jsx score advice, learning plan, skill selector and What If simulation
    LocalChat.jsx      reusable accessible local chat interface
    ScoreOverview.jsx  score gauge, KPI cards and score breakdown
    DocPanel.jsx       resume / JD cards: highlighted entity view, editor, file drop zone
    Gaps.jsx           ranked skill gaps with points, plus recommendations
    EvidenceTable.jsx  filterable, searchable table of every JD skill and its resume evidence
    Pipeline.jsx       the six NLP steps as a stepper with live numbers
    Extracted.jsx      structured profile pulled from both documents
  utils/readFile.js    PDF (pdf.js) and DOCX (mammoth) → text, with file checks
  utils/ocr.js         Tesseract OCR for PDF pages without a text layer
  utils/download.js    report / CSV download and clipboard copy
  data/samples.js      invented sample resume and JD
  data/dataset.js      8 invented resumes, 3 jobs, gold skills, human ratings, gold evidence lines
```

## The NLP pipeline

| # | Step | How | Why it matters |
|---|------|-----|----------------|
| 1 | Segmentation | Split into lines; a heading like “EXPERIENCE” or “Nice to have:” labels the lines after it. Company boilerplate (“What we offer”, “About us”) is ignored | Lets us tell *where* a skill was mentioned and separate required from preferred skills |
| 2 | Tokenization | Regex that keeps `c++`, `c#`, `node.js`, `scikit-learn` as single tokens | Ordinary word tokenizers break tech names |
| 3 | Stopword removal | Standard English list plus JD filler (“strong”, “experience”, “required”) | Keeps only content words for TF-IDF |
| 4 | Stemming | Porter steps 1a–1c plus common suffixes (`building → build`, `models → model`) | Matches word variants |
| 5 | Entity extraction | Gazetteer + regex NER: each skill has aliases (`sklearn`, `scikit learn`); one-letter names like C and R only match inside lists; dates like `Jun 2024 – Present`; degrees like `B.Tech` | Skills, experience and education are the entities we score |
| 6 | TF-IDF + cosine | Each line is a document; `idf = ln((N+1)/(df+1)) + 1` (same smoothing as scikit-learn) | Finds the JD's most important non-skill words and measures overall text similarity |
| 7 | Semantic matching | Every JD requirement bullet is compared with every resume line; the closest line is its evidence. Two engines: TF-IDF cosine (word overlap) or **all-MiniLM-L6-v2** sentence embeddings (mean pooling, L2-normalised, cosine) | Embeddings match by meaning: “presented results to the team” ≈ “clear communication” |

### Why sentence embeddings

TF-IDF only sees shared words, so “Clear written and verbal communication” scores 0 against “presented results to
leadership”. A sentence-embedding model maps each sentence to a 384-dimensional vector so that sentences with similar
meaning point in similar directions; cosine similarity then measures meaning, not spelling. MiniLM is a small
distilled Sentence-BERT model that runs in the browser through transformers.js (ONNX Runtime Web).

Raw cosine values are mapped to credit linearly between two calibration points
(TF-IDF 0.05 → 0.40, MiniLM 0.25 → 0.62). A requirement is *strong* at ≥ 75% credit, *partial* at ≥ 35%.
With MiniLM on, a skill that is missing by exact match but whose short description is close (cosine ≥ 0.5) to a resume
line gets 60% credit as “described without being named”. These thresholds were set by eye and are worth tuning on
real data.

## The score (out of 100)

| Part | Weight | How it's computed |
|------|-------:|-------------------|
| Required skills | 45 | weighted average credit over required JD skills |
| Experience | 20 | `min(1, years found / years asked)`; overlapping roles merged; education dates ignored |
| Requirement match | 15 | average requirement credit from the semantic engine (nice-to-have requirements count half) |
| Preferred skills | 10 | same as required, for “nice to have” skills |
| Keyword coverage | 5 | share of the JD's top-15 TF-IDF terms (non-skill) found in the resume |
| Education | 5 | 1 if degree ≥ asked, 0.5 if one level below |

If the JD doesn't mention a part (e.g. no degree), that part is dropped and the others are rescaled to 100.

**Skill credit** — this is what makes the score explainable:

| Evidence | Credit |
|----------|-------:|
| Used in an Experience or Projects line | 100% |
| Mentioned elsewhere (e.g. summary) | 90% |
| Only in the Skills list | 85% |
| Implied by a more specific skill (PostgreSQL → SQL, PyTorch → Deep Learning) | 80% |
| Described without being named (MiniLM only) | 60% |
| A close alternative (PyTorch for TensorFlow, Azure for AWS) | 30–60% |
| Not found | 0% |

Soft skills count half. For every missing or partial skill the app shows the exact points it would add:
`gain = part max points × skill weight × (1 − credit) / total skill weight`.

## Worked example (the built-in sample, TF-IDF engine)

| Part | Points | Why |
|------|-------:|-----|
| Required skills | 41.1 / 45 | 11 of 12 matched; TensorFlow partial via PyTorch (50%); NumPy and Git only in the skills list (85%) |
| Experience | 20.0 / 20 | 0.8 years from dated internships, but the resume states “1+ years” → 1 ≥ 1 |
| Requirement match | 8.1 / 15 | 4 of 12 requirements strongly matched by word overlap |
| Preferred skills | 3.2 / 10 | AWS, SageMaker, LLMs, MLOps missing; MLflow and Kubernetes partial |
| Keyword coverage | 3.0 / 5 | 3 of 5 top job-post terms present |
| Education | 5.0 / 5 | Bachelor's vs Bachelor's asked |
| **Total** | **80 / 100** | |

## Evaluation

`src/nlp/evaluate.js` scores the system against `src/data/dataset.js` (8 resumes × 3 jobs, all invented and
hand-labelled). The Evaluation section of the app shows the same numbers live, with error analysis.

| Metric | What it measures | TF-IDF engine |
|--------|------------------|--------------:|
| Skill extraction precision / recall / F1 | gazetteer NER vs gold skills (89 gold labels) | 0.975 / 0.865 / **0.917** |
| Spearman ρ (24 pairs) | app score vs human 1–5 fit rating | **0.69** |
| Top-1 agreement | app's best candidate = human's best, per job | **3 / 3** |
| Evidence accuracy@1 | engine picks a human-accepted resume line for each requirement (34 links) | **73.5%** |

Press **Run with MiniLM** on the Evaluation section to fill in the MiniLM column on your machine. Every remaining
TF-IDF retrieval error is a paraphrase (“communication” ↔ “presented results”, “Bachelor's” ↔ “B.Sc.”), which is
exactly what embeddings are meant to fix. Most extraction misses are also paraphrases (Meera's resume describes
skills without naming them), so recall is the weak spot of a pure gazetteer.

**Caveat:** the dataset is tiny and invented, so treat these numbers as a demonstration of the method. For a
report, label 30+ real resumes (ideally two annotators, then measure their agreement) and re-run.

### Annotation guideline (used for the gold labels)

- **Gold skills:** tag a skill if the text states it or clearly describes it (“made charts in spreadsheets” → Excel,
  Data Visualization). Use the dictionary's canonical names only. Don't tag skills implied by a job title alone.
- **Human ratings:** 5 = would interview immediately, 4 = strong, 3 = plausible with gaps, 2 = weak, 1 = wrong field.
- **Gold evidence:** for each requirement, every resume line that on its own would convince a recruiter; `null` if none.

## Candidate ranking

The Candidates section ranks every resume (8 samples plus any you upload, several at once) against the current
job, with required-skill coverage and missing required skills per candidate. *Open* loads a candidate into the full analysis.

## Adding a skill

Add one line to `TAX` in `src/nlp/skills.js`:

```
Name|Category|alias one;alias two|Skill it implies
```

Categories: L languages, W web, D data & AI, B databases, O cloud/DevOps, T tools, P practices, S soft skills.

## Limitations and future work

- The gazetteer only finds skills it knows; a new framework must be added by hand.
- Skill extraction is still a gazetteer; MiniLM only rescues skills that are in the dictionary. A trained NER
  model (spaCy, BERT-CRF) or POS-based noun-phrase extraction could find skills it has never seen.
- Calibration thresholds for both engines were set by eye on the sample set.
- Candidate ranking uses the TF-IDF engine for speed.
- No handling of negation or proficiency (“basic knowledge of Java” counts like “expert in Java”).
- OCR for image-only PDFs reads English only, up to 6 pages per file, and can misread symbols or small text.
  Check the extracted text in Edit.
