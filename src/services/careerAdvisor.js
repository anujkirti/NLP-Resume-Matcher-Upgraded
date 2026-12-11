import { SKILL_BY_NAME } from '../nlp/skills.js';
import { extractDegree, extractExperience, extractSkills, resumeSections } from '../nlp/extract.js';
import { segmentLines } from '../nlp/preprocess.js';

const FIELDS = [
  { id: 'machine-learning', name: 'Machine Learning & AI', skills: ['Python','Machine Learning','scikit-learn','Pandas','NumPy','Deep Learning','PyTorch','TensorFlow','Statistics'], projectTerms: ['model','machine learning','classification','prediction','training'], industries: ['AI products','FinTech','HealthTech','Enterprise software'], roles: ['Machine Learning Intern','Junior Machine Learning Engineer','AI Engineer Trainee'], roleSkills: [['Python','Machine Learning','scikit-learn'],['Python','Machine Learning','PyTorch','TensorFlow'],['Python','Machine Learning','Deep Learning']], projects: ['Build and evaluate a model on a public dataset; document the baseline and measured results.'] },
  { id: 'data-science', name: 'Data Science & Analytics', skills: ['Python','SQL','Data Analysis','Statistics','Pandas','NumPy','Data Visualization','scikit-learn','Excel','Power BI','Tableau'], projectTerms: ['dashboard','analysis','dataset','report','sql','retail','chart'], industries: ['Retail','FinTech','Healthcare','Market research'], roles: ['Data Analyst Intern','Junior Data Scientist','Business Intelligence Trainee'], roleSkills: [['SQL','Excel','Data Visualization'],['Python','Statistics','Pandas','scikit-learn'],['SQL','Data Visualization','Power BI','Tableau']], projects: ['Analyze a public dataset, explain the cleaning steps, and publish a clear dashboard or notebook.'] },
  { id: 'nlp-genai', name: 'NLP & Generative AI', skills: ['Python','NLP','Hugging Face','LLMs','Generative AI','RAG','LangChain','Prompt Engineering','Machine Learning'], projectTerms: ['text','language','nlp','transformer','chatbot','resume','prompt'], industries: ['AI products','Education technology','Customer support software','Document automation'], roles: ['NLP Intern','Generative AI Intern','AI Application Developer Trainee'], roleSkills: [['Python','NLP','Hugging Face'],['Python','LLMs','RAG'],['Python','Generative AI','Prompt Engineering']], projects: ['Build a small document search or text classification demo and evaluate it on examples not used during development.'] },
  { id: 'full-stack', name: 'Full-Stack Development', skills: ['JavaScript','TypeScript','React','Node.js','Express','HTML','CSS','SQL','MongoDB','REST APIs'], projectTerms: ['web','react','frontend','interface','api','application','website'], industries: ['SaaS','E-commerce','Education technology','Digital services'], roles: ['Frontend Developer Intern','Full-Stack Developer Intern','Junior Web Developer'], roleSkills: [['JavaScript','React','HTML','CSS'],['JavaScript','React','Node.js','REST APIs'],['JavaScript','Node.js','SQL','REST APIs']], projects: ['Build and deploy a small full-stack app with validation, a documented API, and a usable interface.'] },
  { id: 'software', name: 'Software Engineering', skills: ['Python','Java','JavaScript','C++','Data Structures & Algorithms','OOP','Git','Unit Testing','REST APIs','SQL'], projectTerms: ['software','application','api','test','system','built','developed'], industries: ['Product engineering','FinTech','Enterprise software','Developer tools'], roles: ['Software Developer Intern','Graduate Software Engineer','Application Developer Trainee'], roleSkills: [['Java','OOP','Data Structures & Algorithms'],['Python','Git','Unit Testing'],['JavaScript','REST APIs','SQL']], projects: ['Build a maintainable application, add automated tests, and explain key design decisions in the README.'] },
  { id: 'cloud-devops', name: 'Cloud & DevOps', skills: ['AWS','Azure','GCP','Docker','Kubernetes','CI/CD','Linux','Terraform','GitHub Actions'], projectTerms: ['docker','cloud','deploy','aws','pipeline','server','container'], industries: ['Cloud platforms','SaaS','IT services','Enterprise infrastructure'], roles: ['Cloud Support Intern','DevOps Trainee','Cloud Engineering Intern'], roleSkills: [['Linux','AWS','Git'],['Docker','CI/CD','Linux'],['AWS','Docker','Terraform']], projects: ['Containerize a small app and automate its test-and-deploy workflow in a personal sandbox account.'] },
  { id: 'data-engineering', name: 'Data Engineering', skills: ['Python','SQL','ETL','Airflow','Spark','Hadoop','AWS','Docker','PostgreSQL'], projectTerms: ['pipeline','etl','database','airflow','spark','sql','data'], industries: ['FinTech','Retail analytics','Cloud data platforms','Logistics'], roles: ['Data Engineering Intern','Junior Data Engineer','Analytics Engineering Trainee'], roleSkills: [['Python','SQL','ETL'],['Python','SQL','Airflow'],['SQL','Python','Spark']], projects: ['Create a documented pipeline that loads public data, validates it, and produces queryable tables.'] },
];

const COMPANIES = [
  { name: 'Google', href: 'https://www.google.com/about/careers/applications/jobs/results/', fields: ['Machine Learning & AI','NLP & Generative AI','Data Science & Analytics','Software Engineering'], domain: 'AI, cloud, software and data', roles: ['Software Engineer','Data Scientist','AI / ML roles'] },
  { name: 'Microsoft', href: 'https://careers.microsoft.com/', fields: ['Machine Learning & AI','NLP & Generative AI','Cloud & DevOps','Software Engineering'], domain: 'Cloud, AI and developer platforms', roles: ['Software Engineer','Cloud Engineer','Applied Scientist'] },
  { name: 'Amazon', href: 'https://www.amazon.jobs/', fields: ['Machine Learning & AI','Data Science & Analytics','Cloud & DevOps','Data Engineering'], domain: 'Cloud, e-commerce and applied ML', roles: ['Software Development Engineer','Data Engineer','Applied Scientist'] },
  { name: 'NVIDIA', href: 'https://jobs.nvidia.com/', fields: ['Machine Learning & AI','NLP & Generative AI','Software Engineering'], domain: 'AI computing, deep learning and software', roles: ['AI Software Intern','Deep Learning Engineer'] },
  { name: 'IBM', href: 'https://www.ibm.com/careers', fields: ['Machine Learning & AI','NLP & Generative AI','Cloud & DevOps','Data Engineering'], domain: 'Enterprise AI, cloud and data', roles: ['Associate Developer','AI / Data roles'] },
  { name: 'TCS', href: 'https://www.tcs.com/careers', fields: ['Software Engineering','Data Science & Analytics','Cloud & DevOps','Data Engineering'], domain: 'IT services, enterprise software and data', roles: ['Assistant System Engineer','Data / Cloud roles'] },
  { name: 'Infosys', href: 'https://www.infosys.com/careers/apply/', fields: ['Software Engineering','Data Science & Analytics','Cloud & DevOps'], domain: 'IT services, cloud and enterprise platforms', roles: ['Systems Engineer','Digital Specialist Engineer'] },
  { name: 'Wipro', href: 'https://careers.wipro.com/', fields: ['Software Engineering','Data Science & Analytics','Cloud & DevOps'], domain: 'IT services, cloud and analytics', roles: ['Project Engineer','Cloud / Data roles'] },
  { name: 'Accenture', href: 'https://www.accenture.com/in-en/careers', fields: ['Software Engineering','Data Science & Analytics','Cloud & DevOps','NLP & Generative AI'], domain: 'Technology consulting, cloud and AI', roles: ['Application Development Associate','AI / Data roles'] },
  { name: 'Deloitte', href: 'https://www.deloitte.com/global/en/careers.html', fields: ['Data Science & Analytics','Cloud & DevOps','Machine Learning & AI'], domain: 'Technology consulting, analytics and AI', roles: ['Analyst','Technology / Data roles'] },
  { name: 'Wellfound startups', href: 'https://wellfound.com/jobs', fields: ['Machine Learning & AI','NLP & Generative AI','Full-Stack Development','Data Engineering'], domain: 'Early-stage product teams', roles: ['Founding Engineer Intern','Product / AI Engineer Intern'] },
];

export const JOB_PLATFORMS = [
  { name: 'LinkedIn Jobs', href: 'https://www.linkedin.com/jobs/', use: 'Broad search, networking, and saved alerts for internships and entry-level roles.' },
  { name: 'Internshala', href: 'https://internshala.com/', use: 'India-focused internships and fresher opportunities.' },
  { name: 'Wellfound', href: 'https://wellfound.com/jobs', use: 'Startup roles, including early-career product and engineering openings.' },
  { name: 'Naukri', href: 'https://www.naukri.com/', use: 'Large India-focused job search; filter carefully for fresher and trainee roles.' },
  { name: 'Indeed', href: 'https://www.indeed.com/', use: 'Broad job search across employers and locations.' },
  { name: 'Google Jobs', href: 'https://www.google.com/search?q=jobs+near+me', use: 'Searches job listings across sources; follow through to the employer for details.' },
  { name: 'Cutshort', href: 'https://cutshort.io/jobs', use: 'Technology roles and startup hiring, particularly in India.' },
];

export function extractCareerProfile(resumeText) {
  const lines = segmentLines(resumeText || '');
  const sections = resumeSections(lines);
  const found = extractSkills(lines, sections);
  const skills = [...found.keys()];
  const experience = extractExperience(lines, sections);
  const eduLines = lines.filter((_, i) => sections[i] === 'edu');
  const projectLines = lines.filter((_, i) => sections[i] === 'proj' && lines[i].trim());
  const certLines = lines.filter((line, i) => sections[i] !== 'head' && /certif|credential|course completion|trained in/i.test(line));
  const degree = extractDegree(eduLines.length ? eduLines.join('\n') : resumeText || '', 'max');
  return { skills, categories: [...new Set(skills.map(s => SKILL_BY_NAME.get(s)?.cat).filter(Boolean))], experience, degree, projectLines, certLines, hasResume: Boolean(resumeText?.trim()) };
}

export function recommendCareer(profile) {
  if (!profile?.hasResume) return { fields: [], roles: [], companies: [], platforms: JOB_PLATFORMS };
  const skills = new Set(profile.skills);
  const fields = FIELDS.map(field => {
    const matchedSkills = field.skills.filter(s => skills.has(s));
    if (!matchedSkills.length) return null;
    const matched = matchedSkills.length;
    const projectEvidence = profile.projectLines.filter(line => field.projectTerms.some(term => line.toLowerCase().includes(term))).slice(0, 2);
    const projectBonus = projectEvidence.length;
    const score = Math.min(96, Math.round((matched / field.skills.length) * 75 + Math.min(10, matched * 2) + projectBonus * 3));
    const missingSkills = field.skills.filter(s => !skills.has(s)).slice(0, 5);
    return { ...field, score, matchedSkills, missingSkills, projectEvidence, why: `Your resume names ${matchedSkills.slice(0, 5).join(', ')}${matchedSkills.length > 5 ? ' and other related skills' : ''}${projectEvidence.length ? `; project evidence includes “${projectEvidence[0].slice(0, 90)}${projectEvidence[0].length > 90 ? '…' : ''}”` : ''}.` };
  }).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 5);
  const roles = fields.flatMap(field => field.roles.map((title, i) => {
    const relevantSkills = field.roleSkills[i].filter(s => skills.has(s));
    if (!relevantSkills.length) return null;
    const missingSkills = field.roleSkills[i].filter(s => !skills.has(s));
    return { title, field: field.name, score: Math.round((relevantSkills.length / field.roleSkills[i].length) * 100), relevantSkills, missingSkills,
      preparation: missingSkills.length ? 'Build a focused project and practice the missing fundamentals.' : 'Your listed skills align; prepare project walkthroughs and interview fundamentals.' };
  })).filter(Boolean).sort((a, b) => b.score - a.score).slice(0, 6);
  const topFields = new Set(fields.slice(0, 4).map(f => f.name));
  const companies = COMPANIES.filter(c => c.fields.some(f => topFields.has(f))).slice(0, 8);
  return { fields, roles, companies, platforms: JOB_PLATFORMS };
}

export function careerReply(question, profile, recommendations, history = [], selectedField = null) {
  if (!profile?.hasResume) return 'Add a resume in Documents first. I can then base career suggestions on the skills, education, projects, and experience the extractor finds.';
  const q = question.toLowerCase();
  const top = recommendations.fields[0];
  const namedField = recommendations.fields.find(field => q.includes(field.name.toLowerCase()));
  const activeField = namedField || selectedField || top;
  const lastAssistant = [...history].reverse().find(m => m.role === 'assistant')?.text || '';
  if (/platform|where.*(apply|intern)|internship|job board|application site/.test(q)) return `For internships and fresher roles, start with Internshala and LinkedIn Jobs. For startup openings, try Wellfound and Cutshort; Naukri, Indeed, and Google Jobs broaden the search. Choose a location and experience filter, and verify each opening on the employer's own site. Links are listed below.`;
  if (namedField && !/company|companies|employer|target|role|position|job title/.test(q)) return `${namedField.name} is a ${namedField.score}/100 profile suitability estimate from ${namedField.matchedSkills.join(', ')}${namedField.projectEvidence.length ? ` and project evidence such as “${namedField.projectEvidence[0]}”` : ''}. Relevant industries to explore include ${namedField.industries.join(', ')}. Skills to build next include ${namedField.missingSkills.slice(0, 4).join(', ') || 'deeper project evidence for the skills already detected'}.`;
  if (/role|position|job title|apply for/.test(q)) {
    const selectedRoles = activeField ? recommendations.roles.filter(r => r.field === activeField.name) : recommendations.roles;
    const roles = (selectedRoles.length ? selectedRoles : activeField?.roles || recommendations.roles).slice(0, 5).map(r => typeof r === 'string' ? r : `${r.title} (${r.relevantSkills.slice(0, 3).join(', ')})`).join('; ');
    return `For ${activeField?.name || 'your strongest resume matches'}, consider ${roles || 'entry-level roles related to the detected skills'}. These are role ideas, not verified openings. Compare each real job's requirements with the evidence in your resume.`;
  }
  if (/company|companies|employer|target/.test(q)) {
    const companies = activeField ? employersForField(activeField.name) : recommendations.companies;
    const matches = companies.slice(0, 5).map(c => `${c.name} (${c.domain})`).join('; ');
    return `Based on your resume${activeField ? ` and selected direction ${activeField.name}` : ''}, these employers may be relevant: ${matches || 'use the platform links below to explore employers in your field'}. These are suggestions only. I have not checked current vacancies; use each official careers link to verify openings.`;
  }
  if (/skill|learn|next step|prepare|roadmap/.test(q)) return `Your resume currently shows ${profile.skills.slice(0, 8).join(', ') || 'few recognized technical skills'}${profile.skills.length > 8 ? ' and more' : ''}. ${top ? `${top.name} is the strongest field match (${top.score}/100 estimate).` : ''} Start with a project that demonstrates a skill you already list, then learn the top missing skills shown on the field cards. Only add a skill to your resume after you can support it with genuine work.`;
  if (/field|industry|best|suitable|career/.test(q) || !lastAssistant) {
    if (!top) return `I found ${profile.skills.length} known skills, but not enough overlap with my career-field profiles to rank a direction confidently. Your extracted skills are ${profile.skills.join(', ') || 'not recognized yet'}. Check Documents → Highlighted and try editing text or adding project details.`;
    return `Your strongest current match is ${top.name} (${top.score}/100 suitability estimate), based on ${top.matchedSkills.slice(0, 6).join(', ')}. ${top.why} Related industries to explore include ${top.industries.join(', ')}. ${recommendations.fields[1] ? `A second direction is ${recommendations.fields[1].name}.` : ''} This is a profile fit estimate, not an employment probability.`;
  }
  return `I’m using your extracted resume profile (${profile.skills.slice(0, 8).join(', ') || 'no recognized skills yet'}) and our previous discussion to guide this answer. ${top ? `The strongest suggested direction remains ${top.name}.` : ''} You can ask about fields, role options, employers, application platforms, or skills to prepare.`;
}

export { FIELDS as CAREER_FIELDS };

export function employersForField(fieldName) {
  return COMPANIES.filter(company => company.fields.includes(fieldName)).slice(0, 6);
}
