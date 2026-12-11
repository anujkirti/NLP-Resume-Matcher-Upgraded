import { useEffect, useRef, useState } from 'react';
import Icon from './Icon.jsx';

export default function LocalChat({ title, subtitle, welcome, suggestions, reply, clearLabel = 'Clear chat' }) {
  const [messages, setMessages] = useState(() => [{ role: 'assistant', text: welcome }]);
  const [draft, setDraft] = useState('');
  const [typing, setTyping] = useState(false);
  const [error, setError] = useState('');
  const listRef = useRef(null);
  const requestId = useRef(0);
  const replyRef = useRef(reply);
  replyRef.current = reply;

  useEffect(() => { listRef.current?.scrollTo({ top: listRef.current.scrollHeight, behavior: 'smooth' }); }, [messages, typing]);

  async function send(raw) {
    const text = raw.trim();
    if (!text || typing) return;
    const next = [...messages, { role: 'user', text }];
    const id = ++requestId.current;
    setMessages(next);
    setDraft('');
    setError('');
    setTyping(true);
    try {
      await new Promise(resolve => setTimeout(resolve, 360));
      const answer = await replyRef.current(text, next);
      if (requestId.current === id) setMessages([...next, { role: 'assistant', text: answer }]);
    } catch (err) {
      if (requestId.current === id) setError(err?.message || 'I could not prepare a response. Please try again.');
    } finally { if (requestId.current === id) setTyping(false); }
  }

  function clear() {
    requestId.current += 1;
    setMessages([{ role: 'assistant', text: welcome }]);
    setDraft(''); setError(''); setTyping(false);
  }

  return (
    <section className="card local-chat" aria-label={title}>
      <header className="local-chat-head">
        <span className="ichip soft"><Icon name="sparkle" size={17} /></span>
        <div><h3>{title}</h3><p>{subtitle}</p></div>
        <button type="button" className="btn sm chat-clear" onClick={clear}><Icon name="trash" size={14} />{clearLabel}</button>
      </header>
      <div className="chat-thread" ref={listRef} role="log" aria-live="polite" aria-relevant="additions text">
        {messages.map((m, i) => <div className={`chat-row ${m.role}`} key={`${i}-${m.role}`}>
          <span className="chat-avatar" aria-hidden="true">{m.role === 'assistant' ? <Icon name="sparkle" size={14} /> : <Icon name="user" size={14} />}</span>
          <p className="chat-bubble">{m.text}</p>
        </div>)}
        {typing && <div className="chat-row assistant"><span className="chat-avatar"><Icon name="sparkle" size={14} /></span><p className="chat-bubble typing" aria-label="Assistant is preparing a response"><i /><i /><i /></p></div>}
      </div>
      <div className="chat-suggestions" aria-label="Suggested questions">
        {suggestions.map(s => <button key={s} type="button" className="chip" disabled={typing} onClick={() => send(s)}>{s}</button>)}
      </div>
      {error && <p className="chat-error" role="alert">{error}</p>}
      <form className="chat-compose" onSubmit={e => { e.preventDefault(); send(draft); }}>
        <label className="sr-only" htmlFor={`${title.replace(/\W+/g, '-').toLowerCase()}-input`}>Ask a follow-up question</label>
        <input id={`${title.replace(/\W+/g, '-').toLowerCase()}-input`} value={draft} onChange={e => setDraft(e.target.value)} placeholder="Ask a follow-up…" disabled={typing} />
        <button type="submit" className="btn primary icon-only" aria-label="Send message" disabled={typing || !draft.trim()}><Icon name="arrowUp" size={17} /></button>
      </form>
      <p className="local-chat-note">Local recommendation engine · responses use the current extracted profile and do not call an LLM or verify live vacancies.</p>
    </section>
  );
}
