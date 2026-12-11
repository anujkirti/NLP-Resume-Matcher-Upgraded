import { analyze } from '../nlp/analyze.js';
import { computeSemantic } from '../hooks/useSemantic.js';

const LEARNING = {
  Python: ['https://docs.python.org/3/tutorial/', 'Official Python tutorial'],
  Java: ['https://dev.java/learn/', 'Dev.java learning resources'],
  'C++': ['https://www.learncpp.com/', 'LearnCpp lessons'],
  R: ['https://www.r-project.org/other-docs.html', 'R manuals and documentation'],
  Bash: ['https://mywiki.wooledge.org/BashGuide', 'Bash Guide'],
  SQL: ['https://sqlbolt.com/', 'SQLBolt interactive lessons'],
  JavaScript: ['https://developer.mozilla.org/en-US/docs/Learn_web_development', 'MDN web development learning path'],
  TypeScript: ['https://www.typescriptlang.org/docs/', 'TypeScript handbook'],
  React: ['https://react.dev/learn', 'React official tutorial'],
  'Machine Learning': ['https://scikit-learn.org/stable/getting_started.html', 'scikit-learn getting started'],
  'scikit-learn': ['https://scikit-learn.org/stable/getting_started.html', 'scikit-learn getting started'],
  Pandas: ['https://pandas.pydata.org/docs/getting_started/intro_tutorials/', 'Pandas tutorials'],
  NumPy: ['https://numpy.org/learn/', 'NumPy learning resources'],
  'Deep Learning': ['https://pytorch.org/tutorials/beginner/basics/intro.html', 'PyTorch beginner tutorials'],
  PyTorch: ['https://pytorch.org/tutorials/beginner/basics/intro.html', 'PyTorch beginner tutorials'],
  TensorFlow: ['https://www.tensorflow.org/tutorials', 'TensorFlow tutorials'],
  NLP: ['https://huggingface.co/learn/nlp-course/', 'Hugging Face NLP course'],
  LLMs: ['https://huggingface.co/learn/llm-course/', 'Hugging Face LLM course'],
  'Generative AI': ['https://huggingface.co/learn/llm-course/', 'Hugging Face LLM course'],
  RAG: ['https://huggingface.co/learn/llm-course/', 'Hugging Face LLM course'],
  Excel: ['https://support.microsoft.com/excel', 'Microsoft Excel help and learning'],
  'Power BI': ['https://learn.microsoft.com/training/powerplatform/power-bi/', 'Microsoft Learn: Power BI'],
  Tableau: ['https://www.tableau.com/learn/training', 'Tableau training'],
  Docker: ['https://docs.docker.com/get-started/', 'Docker getting started'],
  AWS: ['https://skillbuilder.aws/', 'AWS Skill Builder'],
  Azure: ['https://learn.microsoft.com/training/azure/', 'Microsoft Learn: Azure'],
  Git: ['https://git-scm.com/doc', 'Pro Git book and documentation'],
  'REST APIs': ['https://developer.mozilla.org/en-US/docs/Web/HTTP', 'MDN HTTP guides'],
  Statistics: ['https://www.khanacademy.org/math/statistics-probability', 'Khan Academy statistics and probability'],
  'Data Structures & Algorithms': ['https://www.geeksforgeeks.org/data-structures/', 'Data structures practice guide'],
  OOP: ['https://docs.python.org/3/tutorial/classes.html', 'Python classes and object-oriented programming'],
  'Unit Testing': ['https://docs.pytest.org/en/stable/getting-started.html', 'pytest getting started'],
  'System Design': ['https://roadmap.sh/system-design', 'System design learning roadmap'],
  Agile: ['https://www.atlassian.com/agile', 'Atlassian Agile guide'],
  Communication: ['https://www.coursera.org/learn/wharton-communication-skills', 'Communication skills course'],
  Teamwork: ['https://www.atlassian.com/team-playbook', 'Atlassian Team Playbook'],
  Leadership: ['https://www.ccl.org/articles/leading-effectively-articles/what-is-leadership/', 'Center for Creative Leadership: leadership basics'],
  'Problem Solving': ['https://www.khanacademy.org/math', 'Khan Academy practice library'],
  'Data Analysis': ['https://www.kaggle.com/learn', 'Kaggle Learn data courses'],
  'Data Visualization': ['https://www.kaggle.com/learn/data-visualization', 'Kaggle data visualization course'],
  PostgreSQL: ['https://www.postgresql.org/docs/current/tutorial.html', 'PostgreSQL tutorial'],
  MongoDB: ['https://learn.mongodb.com/', 'MongoDB University learning'],
};

const defaultLearning = ['https://www.freecodecamp.org/learn/', 'freeCodeCamp free curriculum'];
const projectIdeas = {
  Python: 'Write a small command-line or data-processing tool and include tests and a usage guide.',
  SQL: 'Use a public dataset to build and explain queries with joins, aggregations, and data checks.',
  'Machine Learning': 'Train a baseline model on a public dataset, compare it with one alternative, and report a held-out metric.',
  'Data Analysis': 'Explore a public dataset, document cleaning decisions, and summarize three evidence-based findings.',
  'Data Visualization': 'Build a dashboard from public data and write a short explanation of the intended audience and key insight.',
  NLP: 'Create a small text classification or search demo and evaluate it on examples that were not used to build it.',
  LLMs: 'Build a constrained question-answering demo and show example failures and safeguards alongside successful cases.',
  React: 'Build a responsive interface that consumes an API and handles loading, empty, and error states.',
  Docker: 'Containerize a small app and document how to build and run it from a clean checkout.',
  AWS: 'Deploy a small demo in a free-tier-aware sandbox; document costs, access controls, and cleanup steps.',
};

const durationFor = n => n <= 1 ? '1–2 weeks' : n <= 3 ? '2–4 weeks' : '3–6 weeks';

export function getImprovementPlan(result) {
  const gaps = (result?.items || []).filter(x => ['missing','related','semantic'].includes(x.kind))
    .sort((a, b) => (a.need === 'pref') - (b.need === 'pref') || b.gain - a.gain);
  const priority = gaps.map((item, i) => {
    const [url, label] = LEARNING[item.name] || defaultLearning;
    return { ...item, rank: i + 1, priority: item.need === 'req' && i < 3 ? 'High' : item.need === 'req' ? 'Medium' : 'Optional',
      importance: item.need === 'req' ? 'Required by this job description' : 'Listed as preferred by this job description',
      evidence: item.evidence?.text || null, resource: { url, label }, project: projectIdeas[item.name] || `Build a small, documented project that uses ${item.name} to solve a clearly stated problem.` };
  });
  const top = priority.filter(x => x.need === 'req').slice(0, 3);
  const secondary = priority.filter(x => !top.includes(x)).slice(0, 3);
  const roadmap = [
    { phase: '1', title: 'Strengthen the foundations', duration: '1–2 weeks (estimate)', skills: top.slice(0, 1), assignment: 'Work through the linked fundamentals resource and reproduce one small example without copying the solution.', project: top[0]?.project || 'Review the strongest project already in your resume and make its setup and results reproducible.' },
    { phase: '2', title: 'Build job-specific skills', duration: durationFor(top.length) + ' (estimate)', skills: top.slice(1, 3), assignment: 'Practice the highest-priority required skills using a small dataset or feature relevant to the target role.', project: top[1]?.project || top[0]?.project || 'Extend a relevant project with one testable feature.' },
    { phase: '3', title: 'Demonstrate the skills', duration: '2–4 weeks (estimate)', skills: secondary.slice(0, 2), assignment: 'Complete one end-to-end project; add a README, tests or evaluation, and explain your own contribution.', project: secondary[0]?.project || top[0]?.project || 'Publish a polished project with reproducible steps and honest results.' },
    { phase: '4', title: 'Update the resume accurately', duration: '1–2 days (estimate)', skills: priority.slice(0, 1), assignment: 'Review the linked resource and compare its concepts with work you actually completed. Add only skills you can demonstrate; rewrite relevant bullets using action, method, and measured outcome when you have a real measurement.', project: 'Link the completed work and be ready to explain design choices, limitations, and your contribution.' },
  ];
  return { gaps: priority, roadmap, currentScore: result?.score ?? null, components: result?.components || [], required: result?.required || [], preferred: result?.preferred || [], requirements: result?.requirements || [] };
}

export async function simulateEvidence({ resumeText, jdText, skills, engine = 'tfidf', extractor = null, currentScore = null }) {
  const selected = [...new Set(skills || [])];
  if (!resumeText?.trim() || !jdText?.trim()) throw new Error('Add both a resume and job description before simulating.');
  if (!selected.length) throw new Error('Select at least one missing or partially matched skill.');
  const hypotheticalResume = `${resumeText.trim()}\n\nPROJECTS\nHypothetical practice evidence — ${selected.join(', ')}`;
  let base = analyze(hypotheticalResume, jdText);
  if (engine === 'minilm' && extractor) {
    const semantic = await computeSemantic(hypotheticalResume, jdText, extractor, base);
    base = analyze(hypotheticalResume, jdText, undefined, { semantic });
  }
  return { ...base, selected, originalScore: currentScore ?? analyze(resumeText, jdText).score, hypothetical: true };
}

export async function improvementReply(question, plan, currentResult, simulate, history = []) {
  const q = question.toLowerCase();
  const gaps = plan.gaps;
  if (!currentResult?.scorable) return 'Add both a resume and a job description with at least one recognizable requirement. I can then use the existing SkillMatch score breakdown and evidence to make a specific plan.';
  if (/score|80\+|increase|improv|how much|reach/.test(q)) {
    const named = gaps.filter(x => q.includes(x.name.toLowerCase()));
    const priorityGaps = gaps.filter(x => x.need === 'req');
    const chosen = (named.length ? named : (priorityGaps.length ? priorityGaps : gaps).slice(0, 3)).slice(0, 4);
    if (!chosen.length) return `Your current score is ${currentResult.score}/100 and no missing or partial skills were found in the extracted skill list. Check the requirement evidence and text similarity; a wording or evidence gap may still exist.`;
    const simulated = await simulate(chosen.map(x => x.name));
    return `Your current score is ${currentResult.score}/100. The highest-impact ${chosen.length} ${chosen.length === 1 ? 'skill is' : 'required skills are'} ${chosen.map(x => `${x.name} (+${x.gain.toFixed(1)} estimated points if genuinely demonstrated)`).join(', ')}. In a hypothetical project-evidence simulation, adding evidence for ${chosen.map(x => x.name).join(', ')} produces ${simulated.score}/100 (${simulated.score >= currentResult.score ? '+' : ''}${simulated.score - currentResult.score}). This is calculated with the existing matcher; it is not a prediction. Learning alone does not change the real score: complete the work and update your resume accurately.`;
  }
  if (/why|low|breakdown|component/.test(q)) {
    const weakest = [...plan.components].filter(c => c.on).sort((a, b) => a.score - b.score).slice(0, 2);
    const gapsText = gaps.slice(0, 4).map(x => `${x.name} (${x.need === 'req' ? 'required' : 'preferred'}, ${x.kind}, ${x.gain.toFixed(1)} potential points)`).join('; ');
    return `Your current match score is ${currentResult.score}/100. The weakest scored areas are ${weakest.map(c => `${c.label} at ${Math.round(c.score * 100)}% (${c.detail})`).join(' and ') || 'not enough information to compare'}. Highest-priority skill gaps: ${gapsText || 'none detected'}. The Evidence screen shows the exact resume lines used.`;
  }
  if (/project|portfolio|build/.test(q)) {
    return gaps.slice(0, 3).length ? `For the top gaps, use projects to prove real ability: ${gaps.slice(0, 3).map(x => `${x.name}: ${x.project}`).join(' ')}. Start with the required skill that has the largest point gain. Only describe work you actually completed.` : 'Your extracted job skills are covered. Strengthen a relevant project already in the resume and make its contribution, tools, and measured outcome clear and verifiable.';
  }
  if (/language|python|java|which.*learn|technolog/.test(q)) {
    const mentioned = currentResult.items.filter(item => q.includes(item.name.toLowerCase()));
    if (mentioned.length) {
      const ranked = [...mentioned].sort((a, b) => (a.need === 'req' ? 0 : 1) - (b.need === 'req' ? 0 : 1) || b.gain - a.gain);
      const best = ranked.find(x => ['missing','related','semantic'].includes(x.kind)) || ranked[0];
      if (['direct','implied'].includes(best.kind)) return `${best.name} is ${best.need === 'req' ? 'required' : 'preferred'} and already has resume evidence${best.evidence ? ` (“${best.evidence.text}”)` : ''}. It has no additional skill-credit opportunity in the current score. ${mentioned.length > 1 ? `Of the options you asked about, ${mentioned.find(x => ['missing','related','semantic'].includes(x.kind))?.name || best.name} deserves more attention only if its evidence is weaker or you want to build deeper experience.` : 'Strengthen it with a relevant project if you want to deepen your experience.'}`;
      return `${best.name} is ${best.need === 'req' ? 'required' : 'preferred'} in this job description and is ${best.kind === 'missing' ? 'not currently evidenced' : 'only partly evidenced'} in your resume, with an estimated ${best.gain.toFixed(1)} point opportunity if you genuinely demonstrate it. ${mentioned.length > 1 ? `Among the options you asked about, ${best.name} is the higher priority for this job.` : ''} Learn it only if it matches your goals, then build evidence before updating your resume.`;
    }
    const top = gaps.filter(x => x.need === 'req').slice(0, 4);
    return top.length ? `Based on this job description, prioritize ${top.map(x => `${x.name} (${x.gain.toFixed(1)} potential points)`).join(', ')}. These are actual missing or partial job skills from the current analysis, not a generic technology list. ${top[0].name} is the best first choice by estimated scoring impact.` : 'The job description has no missing required skills in the current extraction. Review Requirements and Evidence for context before choosing another technology to learn.';
  }
  if (/resource|course|learn|roadmap|30.day|plan/.test(q)) {
    const top = gaps.slice(0, 4).map(x => `${x.name}: ${x.resource.label} (${x.resource.url}); practice with: ${x.project}`).join('\n');
    return `A practical sequence is: fundamentals, the top required skills, one demonstrable project, then an accurate resume update. Suggested resources and projects for your current gaps:\n${top || 'No skill gaps were extracted. Use the job requirements to choose a project that demonstrates the strongest evidence.'}\nDurations on the roadmap are rough planning estimates, not guarantees.`;
  }
  if (/^(why|why that|why this|explain|what about it|tell me more)[?.! ]*$/.test(q.trim())) {
    const prior = [...history].reverse().find(m => m.role === 'user' && m.text !== question)?.text?.toLowerCase() || '';
    const focus = gaps.find(x => prior.includes(x.name.toLowerCase())) || gaps[0];
    if (focus) return `${focus.name} is ${focus.need === 'req' ? 'required' : 'preferred'} in this selected job description. The analyzer found ${focus.evidence ? `this related evidence: “${focus.evidence}”` : 'no direct supporting line in your resume'}. Showing genuine use in a project or experience section is more convincing than adding it to a skills list. Its current estimated score opportunity is ${focus.gain.toFixed(1)} points.`;
  }
  const strongestGap = gaps[0];
  return `Your current score is ${currentResult.score}/100. I’m using the selected job's actual score components and skill evidence. ${strongestGap ? `The first gap to review is ${strongestGap.name} (${strongestGap.need === 'req' ? 'required' : 'preferred'}, estimated ${strongestGap.gain.toFixed(1)} points if supported with genuine evidence).` : 'No skill gaps were detected.'} Ask about the score, priorities, learning resources, or project ideas.`;
}

export function resourceForSkill(name) { return LEARNING[name] || defaultLearning; }

