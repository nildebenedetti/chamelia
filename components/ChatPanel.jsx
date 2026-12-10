'use client';

import { useEffect, useMemo, useRef, useState } from 'react';

const FALLBACK_ERROR = 'The stage could not be prepared. Please try again.';

function toHistory(messages) {
  return messages
    .filter(
      (message) =>
        message &&
        (message.role === 'user' || message.role === 'assistant') &&
        typeof message.content === 'string',
    )
    .map(({ role, content }) => ({ role, content }));
}

export default function ChatPanel({
  slug = null,
  brandName = 'Chamelia',
  mascotName = 'Chamelia',
  tagline = '',
  icebreakers = [],
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);
  const listRef = useRef(null);

  // Memoized so re-renders (typing, pending state, errors) do not rebuild the
  // history array that is resent to the API on every turn.
  const chatHistory = useMemo(() => toHistory(messages), [messages]);

  const suggestions = useMemo(
    () => (Array.isArray(icebreakers) ? icebreakers : []),
    [icebreakers],
  );

  useEffect(() => {
    if (!listRef.current) return;
    listRef.current.scrollTop = listRef.current.scrollHeight;
  }, [messages, isSending]);

  async function sendMessage(rawText) {
    const content = typeof rawText === 'string' ? rawText.trim() : '';

    if (!content || isSending) return;

    const userMessage = { role: 'user', content };
    const nextMessages = [...chatHistory, userMessage];

    setMessages(nextMessages);
    setInput('');
    setError(null);
    setIsSending(true);

    try {
      const response = await fetch('/api/chat', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          ...(slug ? { slug } : {}),
          messages: nextMessages,
        }),
      });

      const data = await response.json().catch(() => null);

      if (!response.ok) {
        throw new Error(data?.error ?? FALLBACK_ERROR);
      }

      setMessages([
        ...nextMessages,
        { role: 'assistant', content: data.reply },
      ]);
    } catch (err) {
      setError(err instanceof Error ? err.message : FALLBACK_ERROR);
    } finally {
      setIsSending(false);
    }
  }

  function handleSubmit(event) {
    event.preventDefault();
    sendMessage(input);
  }

  return (
    <section className="card" style={{ marginBottom: '2rem' }}>
      <div className="card-body">
        <h2 className="card-title h4">
          {mascotName}
          {brandName && brandName !== mascotName ? ` · ${brandName}` : ''}
        </h2>
        {tagline && <p className="text-body-secondary">{tagline}</p>}

        <div
          ref={listRef}
          role="log"
          aria-live="polite"
          aria-label="Chat history"
          style={{
            maxHeight: '24rem',
            minHeight: '8rem',
            overflowY: 'auto',
            border: '1px solid var(--bs-border-color)',
            borderRadius: '0.5rem',
            padding: '1rem',
            marginBottom: '1rem',
          }}
        >
          {messages.length === 0 && !error && (
            <p className="text-body-secondary mb-0">
              Start the scene with a question, or pick an icebreaker below.
            </p>
          )}

          {messages.map((message, index) => {
            const isUser = message.role === 'user';

            return (
              <div
                key={`${message.role}-${index}`}
                style={{
                  marginBottom: '0.75rem',
                  textAlign: isUser ? 'right' : 'left',
                }}
              >
                <div className="small text-body-secondary">
                  {isUser ? 'You' : mascotName}
                </div>
                <div
                  style={{
                    display: 'inline-block',
                    maxWidth: '85%',
                    whiteSpace: 'pre-wrap',
                    textAlign: 'left',
                    padding: '0.5rem 0.75rem',
                    borderRadius: '0.5rem',
                    background: isUser
                      ? 'var(--bs-primary-bg-subtle)'
                      : 'var(--bs-secondary-bg)',
                  }}
                >
                  {message.content}
                </div>
              </div>
            );
          })}

          {isSending && (
            <p className="text-body-secondary fst-italic mb-0">
              {mascotName} is considering the scene…
            </p>
          )}
        </div>

        {error && (
          <div className="alert alert-danger py-2" role="alert">
            {error}
          </div>
        )}

        {suggestions.length > 0 && (
          <div className="d-flex flex-wrap gap-2 mb-3">
            {suggestions.map((suggestion) => (
              <button
                key={suggestion}
                type="button"
                className="btn btn-outline-secondary btn-sm"
                onClick={() => sendMessage(suggestion)}
                disabled={isSending}
              >
                {suggestion}
              </button>
            ))}
          </div>
        )}

        <form className="d-flex gap-2" onSubmit={handleSubmit}>
          <label className="visually-hidden" htmlFor="chat-input">
            Message {mascotName}
          </label>
          <input
            id="chat-input"
            className="form-control"
            value={input}
            onChange={(event) => setInput(event.target.value)}
            placeholder={`Ask ${mascotName} something…`}
            autoComplete="off"
            disabled={isSending}
          />
          <button
            type="submit"
            className="btn btn-dark"
            disabled={isSending || input.trim() === ''}
          >
            {isSending ? 'Sending…' : 'Send'}
          </button>
        </form>
      </div>
    </section>
  );
}
