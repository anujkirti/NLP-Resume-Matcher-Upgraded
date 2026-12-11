import { describe, expect, it } from 'vitest';
import { SAMPLE_RESUME, SAMPLE_JD } from '../data/samples.js';
import { analyze } from '../nlp/analyze.js';
import { careerReply, employersForField, extractCareerProfile, recommendCareer } from './careerAdvisor.js';
import { getImprovementPlan, improvementReply, simulateEvidence } from './improvementAdvisor.js';

describe('career recommendations', () => {
  it('uses extracted resume skills to rank only fields with skill overlap', () => {
    const profile = extractCareerProfile(SAMPLE_RESUME);
    const recommendations = recommendCareer(profile);
    expect(profile.skills).toContain('Python');
    expect(profile.projectLines.length).toBeGreaterThan(0);
    expect(recommendations.fields[0].matchedSkills).toContain('Python');
    expect(recommendations.fields.some(f => f.name === 'Cybersecurity')).toBe(false);
  });

  it('offers profile-grounded roles, careers links and application platforms', () => {
    const recommendations = recommendCareer(extractCareerProfile(SAMPLE_RESUME));
    expect(recommendations.roles.length).toBeGreaterThan(0);
    expect(recommendations.companies.every(c => /^https:\/\//.test(c.href))).toBe(true);
    expect(recommendations.platforms.map(p => p.name)).toContain('Internshala');
    const answer = careerReply('Which field fits?', extractCareerProfile(SAMPLE_RESUME), recommendations);
    expect(answer).toContain(recommendations.fields[0].name);
    expect(answer).toContain('not an employment probability');
  });

  it('asks for resume information when none is available', () => {
    const profile = extractCareerProfile('');
    expect(recommendCareer(profile).fields).toEqual([]);
    expect(careerReply('What job?', profile, recommendCareer(profile))).toContain('Add a resume');
  });

  it('keeps role and internship-platform intents separate and filters employers by field', () => {
    const profile = extractCareerProfile(SAMPLE_RESUME);
    const recommendations = recommendCareer(profile);
    const roleAnswer = careerReply('Which job roles can I apply for?', profile, recommendations);
    const platformAnswer = careerReply('Where can I apply for internships?', profile, recommendations);
    expect(roleAnswer).toContain('role ideas');
    expect(platformAnswer).toContain('Internshala');
    expect(employersForField('NLP & Generative AI').every(c => c.fields.includes('NLP & Generative AI'))).toBe(true);
  });
});

describe('score improvement advice', () => {
  const result = analyze(SAMPLE_RESUME, SAMPLE_JD, new Date('2026-11-26'));

  it('builds priority cards and a roadmap from the current scored gaps', () => {
    const plan = getImprovementPlan(result);
    expect(plan.currentScore).toBe(result.score);
    expect(plan.gaps[0].gain).toBeGreaterThanOrEqual(plan.gaps.at(-1).gain);
    expect(plan.gaps[0].resource.url).toMatch(/^https:\/\//);
    expect(plan.roadmap).toHaveLength(4);
  });

  it('simulates evidence with the existing analyzer without changing the real score', async () => {
    const baseline = analyze(SAMPLE_RESUME, SAMPLE_JD);
    const sim = await simulateEvidence({ resumeText: SAMPLE_RESUME, jdText: SAMPLE_JD, skills: ['AWS'], currentScore: baseline.score });
    expect(sim.hypothetical).toBe(true);
    expect(sim.originalScore).toBe(baseline.score);
    expect(sim.items.find(x => x.name === 'AWS').kind).toBe('direct');
    expect(analyze(SAMPLE_RESUME, SAMPLE_JD).score).toBe(baseline.score);
  });

  it('calculates score changes for score questions through the supplied simulation', async () => {
    const plan = getImprovementPlan(result);
    const answer = await improvementReply('How can I improve my score?', plan, result,
      async () => ({ score: result.score + 6, selected: ['AWS'] }));
    expect(answer).toContain(`${result.score}/100`);
    expect(answer).toContain(`${result.score + 6}/100`);
    expect(answer).toContain('Learning alone does not change the real score');
  });

  it('answers technology comparisons from the selected job rather than a generic list', async () => {
    const answer = await improvementReply('Should I learn Python or Java?', getImprovementPlan(result), result, async () => result);
    expect(answer).toContain('Python is required');
    expect(answer).toContain('already has resume evidence');
  });
});
