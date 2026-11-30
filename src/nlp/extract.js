// Information extraction: section segmentation, skill entities, dates and degrees.
import { SKILLS } from './skills.js';

// ---------- Section segmentation ----------
const RESUME_HEADINGS = [
  [/^((work|professional|relevant|internship|industry) )?(experience|employment( history)?|internships?|work history)\b/i, 'exp'],
  [/^((academic|personal|key|selected|major|relevant) )?projects?\b/i, 'proj'],
  [/^((technical|key|core|professional) )?(skills|skill ?set|competencies|technologies|tech stack|toolkit|proficienc(y|ies))\b/i, 'skills'],
  [/^((educational|academic) (qualifications?|background|details)|education(al)?|academics?|qualifications?)\b/i, 'edu'],
  [/^((professional |career )?(summary|profile|objective)|certifications?|certificates|courses|coursework|training|achievements|awards|about( me)?|interests|hobbies|publications|extra[- ]?curriculars?( activities)?|activities|positions? of responsibility|languages known|declaration|references)\b/i, 'other'],
];
// Words that may follow a heading keyword ("Skills & Tools"). Anything else means it is a sentence, not a heading.
const HEADING_TAIL = new Set(`and & / | , details detail history summary experience skills tools technologies qualifications qualification
certifications certificates achievements awards work projects courses training background profile interests activities highlights`.split(/\s+/));
const isHeadingTail = tail => tail.toLowerCase().split(/\s+|(?=[&/|,])|(?<=[&/|,])/).every(w => !w.trim() || HEADING_TAIL.has(w.trim()));

/** Label every resume line with the section it belongs to ('head' for heading lines). */
export function resumeSections(lines) {
  let cur = 'top';
  return lines.map(line => {
    const c = line.indexOf(':');
    const rest = c > 0 ? line.slice(c + 1).trim() : '';
    const head = (c > 0 ? line.slice(0, c) : line).trim().replace(/[-–—]+$/, '').trim();
    if (head && head.length <= 40 && head.split(/\s+/).length <= 5)
      for (const [re, key] of RESUME_HEADINGS) {
        const m = head.match(re);
        if (m && isHeadingTail(head.slice(m[0].length))) { cur = key; return rest ? key : 'head'; } // "Skills: Python, SQL" keeps its content
      }
    return cur;
  });
}

const PREF = /(preferred|nice[ -]to[ -]have|bonus|good[ -]to[ -]have|desirable|advantage(ous)?|a plus|plus points?|not required)/i;
const REQ_HEAD = /^((key |job |minimum |basic |technical |your )?(requirements?|responsibilities|qualifications?|skills)|required|must[ -]haves?|eligibility|what (you('ll| will)?|we('re| are)) (need|bring|looking for|do)|you (have|bring)|who you are|about the role|the role)\b/i;
// Company boilerplate: nothing under these headings is something the candidate is asked for.
const INFO_HEAD = /^(what we offer|we offer|what('s| is) in it for you|(our )?(benefits|perks)|compensation|salary|why (join|work)|about (us|the company)|who we are|our culture|equal opportunity|how to apply)\b/i;

/** Label every JD line as required ('req'), preferred ('pref'), company info ('info') or a heading. */
export function jdContext(lines) {
  let cur = 'req';
  return lines.map(line => {
    const t = line.trim();
    const hasInline = /:\s*\S/.test(t);
    const short = t.length <= 60 && t.split(/\s+/).length <= 7 && !/^[•\-*·]/.test(t) && !/\.$/.test(t);
    if (short && !hasInline && INFO_HEAD.test(t)) { cur = 'info'; return 'head'; }
    if (hasInline && /^[^:]{1,40}:/.test(t) && PREF.test(t.split(':')[0])) { cur = 'pref'; return 'pref'; }
    if (short && !hasInline && PREF.test(t)) { cur = 'pref'; return 'head'; }
    if (short && !hasInline && (/:$/.test(t) || REQ_HEAD.test(t))) { cur = 'req'; return 'head'; }
    if (cur !== 'info' && PREF.test(t)) return 'pref';
    return cur;
  });
}

// ---------- Skill entity extraction (gazetteer + regex) ----------
/** Returns Map(skillName -> [{ line, section, start, length }]) */
export function extractSkills(lines, labels) {
  const found = new Map();
  for (const skill of SKILLS)
    for (const re of skill.patterns)
      lines.forEach((text, i) => {
        if (labels[i] === 'head' || labels[i] === 'info') return;
        re.lastIndex = 0;
        const m = re.exec(text);
        if (!m) return;
        const lead = m[0].length - m[0].trimStart().length;
        if (!found.has(skill.name)) found.set(skill.name, []);
        found.get(skill.name).push({ line: i, section: labels[i], start: m.index + lead, length: m[0].trim().length });
      });
  return found;
}

// ---------- Date-range extraction → years of experience ----------
const MON = '(jan|feb|mar|apr|may|jun|jul|aug|sep|oct|nov|dec)[a-z]*\\.?';
// A year is 4 digits, or 2 digits when a month name precedes it ("Jun '23").
const TOK = `(?:${MON}\\s*[,'’]?\\s*|(\\d{1,2})[/.])?((?:19|20)\\d{2}|(?<=['’]\\s?)\\d{2}(?!\\d))`;
const RANGE = new RegExp(`${TOK}\\s*(?:-|–|—|to|until)\\s*(?:${TOK}|(present|current|now|ongoing|till date|date))`, 'gi');
const monthIndex = s => 'janfebmaraprmayjunjulaugsepoctnovdec'.indexOf(s.slice(0, 3).toLowerCase()) / 3;
const fullYear = s => (s.length === 2 ? 2000 + +s : +s);
// "May – Jul 2024": two months sharing one year.
const SHARED_YEAR = new RegExp(`\\b${MON}\\s*(?:-|–|—|to)\\s*${MON}\\s*,?\\s*((?:19|20)\\d{2})`, 'gi');

export function extractExperience(lines, sections, now = new Date()) {
  const nowI = now.getFullYear() * 12 + now.getMonth();
  const hasExp = sections.includes('exp');
  const ranges = [];
  lines.forEach((text, i) => {
    const s = sections[i];
    if (hasExp ? s !== 'exp' : (s === 'edu' || s === 'proj')) return; // never count study dates
    const add = (start, end, at, length) => {
      end = Math.min(end, nowI);
      if (end >= start && end - start < 600)
        ranges.push({ start, end, months: end - start + 1, text: text.trim(), line: i, at, length });
    };
    // Handle shared-year ranges first and blank them out so RANGE can't read them twice.
    const rest = text.replace(SHARED_YEAR, (whole, a, b, y, at) => {
      add(+y * 12 + monthIndex(a), +y * 12 + monthIndex(b), at, whole.length);
      return ' '.repeat(whole.length);
    });
    RANGE.lastIndex = 0;
    let m;
    while ((m = RANGE.exec(rest))) {
      const sy = fullYear(m[3]), sm = m[1] ? monthIndex(m[1]) : m[2] ? +m[2] - 1 : 0;
      let end;
      if (m[7]) end = nowI;
      else { const ey = fullYear(m[6]); end = ey * 12 + (m[4] ? monthIndex(m[4]) : m[5] ? +m[5] - 1 : (ey === sy ? 11 : 0)); }
      add(sy * 12 + sm, end, m.index, m[0].length);
    }
  });
  // merge overlapping roles so parallel jobs aren't double-counted
  ranges.sort((a, b) => a.start - b.start);
  let months = 0, coveredTo = -1;
  for (const r of ranges) {
    const s = Math.max(r.start, coveredTo + 1);
    if (r.end >= s) months += r.end - s + 1;
    coveredTo = Math.max(coveredTo, r.end);
  }
  const claim = lines.join('\n').match(/(\d+(?:\.\d+)?)\s*\+?\s*(?:years?|yrs?)\b[^.\n]{0,40}?\bexperience/i);
  return { years: Math.round(months / 12 * 10) / 10, ranges, claimed: claim ? +claim[1] : null, claimText: claim ? claim[0] : '' };
}

const NUMBER_WORDS = { one: 1, two: 2, three: 3, four: 4, five: 5, six: 6, seven: 7, eight: 8, nine: 9, ten: 10 };
const NUM = `(\\d+(?:\\.\\d+)?|${Object.keys(NUMBER_WORDS).join('|')})`;
const YEARS = new RegExp(`\\b${NUM}\\s*\\+?\\s*(?:(?:-|–|to)\\s*${NUM}\\s*\\+?\\s*)?(?:years?|yrs?)\\b`, 'i');

export function requiredYears(lines, context) {
  let hit = null;
  lines.forEach((text, i) => {
    if (context[i] === 'info') return;
    const m = text.match(YEARS);
    if (!m) return;
    // The line must be about work experience, not "18 years of age" or "founded 10 years ago".
    if (/\b(of age|years? old|ago|founded|established)\b/i.test(text)) return;
    if (!/experience|\bexp\b|minimum|at least|\d\s*\+|(years?|yrs?)\s+(of\s+\w+|in\b|working)/i.test(text)) return;
    const years = NUMBER_WORDS[m[1].toLowerCase()] ?? +m[1];
    if (!hit || (hit.context !== 'req' && context[i] === 'req')) hit = { years, text: text.trim(), context: context[i] };
  });
  if (!hit && lines.some(l => /\b(fresher|entry[- ]level|new grad|graduate role)\b/i.test(l))) hit = { years: 0, text: 'Entry-level role' };
  return hit;
}

// ---------- Degree extraction ----------
const DEGREES = [
  [4, 'PhD', 'ph\\.?\\s?d|doctorate|doctoral'],
  // A bare "master" is not a degree ("Scrum Master", "master data").
  [3, "Master's", "master(?:['’]s|s)|master (?:of|in|degree)|m\\.?\\s?tech|m\\.s\\.|ms in|m\\.?sc|mba|m\\.e\\.|mca"],
  [2, "Bachelor's", "bachelor(?:['’]?s)?|b\\.?\\s?tech|b\\.e\\.?|b\\.s\\.|bs in|b\\.?sc|bca|bba|b\\.com|bcom|b\\.a\\.|b\\.?\\s?eng|undergraduate degree"],
  [1, 'Diploma', "diploma|associate'?s? degree"],
].map(([level, name, p]) => ({ level, name, re: new RegExp(`\\b(?:${p})(?![a-z])`, 'i') }));
// "BE" without dots only counts in capitals and next to a branch name, so the verb "be" never matches.
const BE_DEGREE = /\bBE\b(?=\s*(?:[(,\-–]|[Ii]n\b)?\s*(?:Computer|COMPUTER|CSE|ECE|EEE|IT\b|Electr|Mech|Civil|Information))/;
const matchDegree = (d, text) => text.match(d.re) || (d.level === 2 ? text.match(BE_DEGREE) : null);

/** pick='max' for a resume (highest degree held), 'min' for a JD (lowest acceptable). */
export function extractDegree(text, pick) {
  let best = null;
  for (const d of DEGREES) if (matchDegree(d, text))
    if (!best || (pick === 'min' ? d.level < best.level : d.level > best.level)) best = d;
  return best && { level: best.level, name: best.name };
}

/** Positions of degree mentions, for the entity view. */
export function degreeSpans(lines) {
  const spans = [];
  lines.forEach((text, i) => {
    for (const d of DEGREES) {
      const m = matchDegree(d, text);
      if (m) { spans.push({ line: i, start: m.index, length: m[0].length, label: 'DEGREE', name: d.name }); break; }
    }
  });
  return spans;
}
