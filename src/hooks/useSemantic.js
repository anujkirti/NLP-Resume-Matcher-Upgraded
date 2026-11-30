import { useEffect, useRef, useState } from 'react';
import { analyze, semanticInputs } from '../nlp/analyze.js';
import { loadEmbedder, embeddingSimilarity, skillQuery, SKILL_RESCUE } from '../nlp/semantic.js';

/**
 * Everything MiniLM contributes to one resume × JD pair:
 *   sim       — requirement × resume-line cosine matrix
 *   skillHits — skills missing by exact match whose description is close to some resume line
 */
export async function computeSemantic(resumeText, jdText, extractor, base = analyze(resumeText, jdText)) {
  const { reqs, units } = semanticInputs(resumeText, jdText);
  const sim = reqs.length && units.length ? await embeddingSimilarity(reqs, units, extractor) : reqs.map(() => []);
  const missing = base.items.filter(x => x.kind === 'missing').map(x => x.name);
  const skillHits = {};
  if (missing.length && units.length) {
    const qs = await embeddingSimilarity(missing.map(skillQuery), units, extractor);
    missing.forEach((name, k) => {
      const row = qs[k], best = row.indexOf(Math.max(...row));
      if (row[best] >= SKILL_RESCUE.threshold) skillHits[name] = { unit: best, sim: row[best] };
    });
  }
  return { engine: 'minilm', sim, skillHits };
}

/** Loads the MiniLM model on request and reports progress. */
export function useEmbeddingModel() {
  const [state, setState] = useState({ status: 'off', progress: 0, error: '' });
  const extractor = useRef(null);
  const wanted = useRef(false); // the user's latest choice, which may change while the model downloads
  const settle = () => setState({ status: wanted.current ? 'ready' : 'paused', progress: 100, error: '' });
  const enable = async () => {
    wanted.current = true;
    if (extractor.current) { settle(); return; }
    setState({ status: 'loading', progress: 0, error: '' });
    try {
      extractor.current = await loadEmbedder(p => {
        if (p?.status === 'progress' && /\.onnx$/.test(p.file || '')) setState(s => ({ ...s, progress: Math.round(p.progress || 0) }));
      });
      settle();
    } catch (err) {
      console.error(err);
      setState({ status: 'error', progress: 0, error: err?.message || String(err) });
    }
  };
  const disable = () => { wanted.current = false; setState({ status: extractor.current ? 'paused' : 'off', progress: 0, error: '' }); };
  return { state, extractor, enable, disable, active: state.status === 'ready' };
}

/** Recomputes MiniLM results (debounced) whenever the texts change while the engine is active. */
export function useSemantic(resume, jd, model, base) {
  const [out, setOut] = useState({ key: '', value: null, error: '' });
  const key = `${resume}\u0000${jd}`;
  const baseRef = useRef(base);
  baseRef.current = base;
  useEffect(() => {
    if (!model.active || !base) return;
    let cancelled = false;
    const t = setTimeout(async () => {
      try {
        const value = await computeSemantic(resume, jd, model.extractor.current, baseRef.current);
        if (!cancelled) setOut({ key, value, error: '' });
      } catch (err) {
        console.error(err);
        if (!cancelled) setOut({ key, value: null, error: err?.message || String(err) });
      }
    }, 350);
    return () => { cancelled = true; clearTimeout(t); };
  }, [key, model.active]); // eslint-disable-line react-hooks/exhaustive-deps
  const current = model.active && out.key === key;
  return {
    semantic: current ? out.value : null,
    error: current ? out.error : '',
    busy: model.active && !!base && out.key !== key,
  };
}
