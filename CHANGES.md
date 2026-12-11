# Changes

## UI
- One page per sidebar item instead of one very long page (Back and refresh keep your place).
- New look: plum sidebar and score card, highlighter-yellow accent, six-colour score breakdown, new fonts
  (bundled with the app, so no Google Fonts request).
- Light / dark theme button, score badge in the top bar, taller document editors.
- Download report, Export CSV (candidate ranking) and Undo after clearing or replacing a document.
- Added Career Recommendations and Score Improvement Assistant pages with local conversational responses, profile-based fields and roles, field-filtered employer links, targeted learning resources, and an evidence-based learning roadmap.
- Added a What If simulator that runs hypothetical project evidence through the existing analyzer without changing the saved resume. No external LLM or API key is used.

## Fixes
| Problem | Fix | File |
|---|---|---|
| Typing a new job description could blank the whole app, even after reload | Handle "nothing to score" | ScoreOverview.jsx, analyze.js |
| Text box switched away after the first letter | Stay in Edit while typing | DocPanel.jsx |
| Images, .doc, empty and scanned files showed as "Loaded" | Validate files and explain the error | readFile.js |
| DOCX upload lost list bullets | Convert lists to bullets | readFile.js |
| Failed candidate uploads were silent | List each failure | Candidates.jsx |
| Your own pasted resume was missing from the ranking | Always include it | Candidates.jsx |
| Choosing TF-IDF during the model download was overridden | Keep the latest choice | useSemantic.js |
| A MiniLM error left "updating…" forever | Show the error, fall back to TF-IDF | useSemantic.js |
| "Scrum Master" counted as a Master's degree; "BE Computer Science" missed | Better degree patterns | extract.js |
| "Minimum 3 years…", "5 yrs exp", "two years" missed | Broader years pattern | extract.js |
| "Jun '23" and "May–July 2024" dates ignored | Parse both | extract.js |
| "Experience with Python" read as a section heading | Stricter heading rule | extract.js |
| "What we offer" text counted as requirements | Ignore company boilerplate | extract.js |
| Resume without headings got no requirement evidence | Use its content lines | semantic.js |
| "CI / CD" not recognised | Added alias | skills.js |
| Image-only PDFs could not be read | Text recognition (OCR) with Tesseract.js | ocr.js, readFile.js |

Ten earlier tests were added (26 at that point). The advisor upgrade adds six service tests; the current suite has 32 tests.
