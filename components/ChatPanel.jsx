'use client';

import { useEffect, useMemo, useRef, useState } from 'react';
import { getAsciiAvatar } from '@/utils/avatar';

const FALLBACK_ERROR = 'The stage could not be prepared. Please try again.';

const MOOD_LABELS = {
  neutral: 'Composed',
  proud: 'Proud',
  wink: 'Playful',
  grumpy: 'Boundary set',
  curious: 'Curious',
};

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
  icebreakers = [],
  avatarConfig = null,
  mood = 'neutral',
  onMoodChange,
}) {
  const [messages, setMessages] = useState([]);
  const [input, setInput] = useState('');
  const [isSending, setIsSending] = useState(false);
  const [error, setError] = useState(null);
  const listRef = useRef(null);
  const moodLabel = MOOD_LABELS[mood] ?? mood;

  const asciiAvatar = useMemo(
    () => getAsciiAvatar(avatarConfig, mood),
    [avatarConfig, mood],
  );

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

      if (typeof data?.reply !== 'string' || data.reply.trim() === '') {
        throw new Error(FALLBACK_ERROR);
      }

      if (typeof data.mood === 'string') {
        onMoodChange?.(data.mood);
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
    <section className="chat-panel card">
      <div className="card-body">
        <div className="chat-panel__header">
          <div>
            <h2 className="chat-panel__title">Speak with {mascotName}</h2>
            <p className="chat-panel__tagline">
              {brandName} · live conversation
            </p>
          </div>
        </div>

        {asciiAvatar ? (
          <pre
            key={mood}
            className="mascot-stage__ascii"
            aria-label={`${mascotName} ${moodLabel} ASCII avatar`}
          >
            {asciiAvatar}
          </pre>
        ) : null}

        <div className="mascot-stage__badges">
          <span
            key={mood}
            className={`mood-badge mood-badge--${mood}`}
            aria-live="polite"
            aria-label={`Mood: ${mood}. ${moodLabel}`}
          >
            [{moodLabel}]
          </span>
        </div>

        {suggestions.length > 0 && (
          <div className="chat-panel__icebreakers">
            <p className="chat-panel__label">Start with an icebreaker</p>
            <div className="icebreakers">
              {suggestions.map((suggestion, index) => (
                <button
                  key={`${suggestion}-${index}`}
                  type="button"
                  className="icebreaker"
                  onClick={() => sendMessage(suggestion)}
                  disabled={isSending}
                >
                  {suggestion}
                </button>
              ))}
            </div>
          </div>
        )}

        <div
          ref={listRef}
          className="chat-log"
          role="log"
          aria-live="polite"
          aria-label="Chat history"
        >
          {messages.length === 0 && !error && (
            <p className="text-body-secondary mb-0">
              Ask anything, or tap an icebreaker above to begin.
            </p>
          )}

          {messages.map((message, index) => {
            const isUser = message.role === 'user';

            return (
              <div
                key={`${message.role}-${index}`}
                className={`chat-message ${
                  isUser ? 'chat-message--user' : 'chat-message--assistant'
                }`}
              >
                <div className="small text-body-secondary">
                  {isUser ? 'You' : mascotName}
                </div>
                <div
                  className={`chat-bubble ${
                    isUser ? 'chat-bubble--user' : 'chat-bubble--assistant'
                  }`}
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

        <form className="chat-panel__form" onSubmit={handleSubmit}>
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
            className="btn btn-brand"
            disabled={isSending || input.trim() === ''}
          >
            {isSending ? 'Sending…' : 'Send'}
          </button>
        </form>
      </div>
    </section>
  );
}
