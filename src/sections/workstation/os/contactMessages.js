const CONTACT_EMAIL = 'sandhyarj777@gmail.com';
const AVATAR_SRC = '/public/assets/head/contact-avatar-256.png';
const MIN_MESSAGE_LENGTH = 10;
const MAX_MESSAGE_LENGTH = 2000;
const MAX_INVALID_ATTEMPTS = 3;

const EMAIL_SYNTAX_REGEX =
  /^[a-zA-Z0-9.!#$%&'*+/=?^_`{|}~-]+@[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?(?:\.[a-zA-Z0-9](?:[a-zA-Z0-9-]{0,61}[a-zA-Z0-9])?)+$/;

const ROBLOX_REGEX = /\b(roblox|sandythebrat)\b/i;

const STATES = {
  AWAITING_EMAIL: 'AWAITING_EMAIL',
  AWAITING_MESSAGE: 'AWAITING_MESSAGE',
  SENT: 'SENT',
  PAUSED: 'PAUSED',
};

const PLACEHOLDERS = {
  [STATES.AWAITING_EMAIL]: 'Enter your email...',
  [STATES.AWAITING_MESSAGE]: 'Write your message...',
  [STATES.SENT]: 'Message sent',
  [STATES.PAUSED]: 'Chat paused',
};

const STARTER_MESSAGES = [
  'Hey there!',
  "Drop your email first, then send a note and it'll land straight in my inbox.",
  "Unless you're here for Roblox. Then just add @sandythebrat.",
];

const UP_ARROW_SVG = `
  <svg viewBox="0 0 20 20" width="15" height="15" fill="none" stroke="currentColor" stroke-width="2.2" stroke-linecap="round" stroke-linejoin="round" aria-hidden="true">
    <path d="M10 15.5V4.5"></path>
    <path d="M5.5 9 10 4.5 14.5 9"></path>
  </svg>
`;

function formatTodayTimestamp(date = new Date()) {
  const timeStr = date.toLocaleTimeString([], {
    hour: 'numeric',
    minute: '2-digit',
  });
  return `Today at ${timeStr}`;
}

function isValidEmailSyntax(value) {
  const trimmed = String(value || '').trim();
  if (trimmed.length < 5 || trimmed.length > 254) return false;
  return EMAIL_SYNTAX_REGEX.test(trimmed);
}

function createEmailLinkFragment(prefix, email, suffix) {
  const frag = document.createDocumentFragment();
  if (prefix) frag.appendChild(document.createTextNode(prefix));
  const link = document.createElement('a');
  link.className = 'msg-inline-link';
  link.href = `mailto:${email}`;
  link.textContent = email;
  frag.appendChild(link);
  if (suffix) frag.appendChild(document.createTextNode(suffix));
  return frag;
}

export function buildContactMessages(body) {
  let state = STATES.AWAITING_EMAIL;
  let verifiedEmail = '';
  let invalidCount = 0;
  let robloxTriggered = false;
  let inFlight = false;
  const pendingTimers = new Set();

  body.innerHTML = `
    <div class="msg-shell">
      <div class="msg-heading">
        <h2 class="msg-heading__title">Get in touch!</h2>
        <p class="msg-heading__sub">Open to SWE and AI roles.</p>
      </div>

      <div class="msg-card">
        <header class="msg-card__head">
          <div class="msg-card__avatar-ring" data-no-drag>
            <img
              class="msg-card__avatar"
              src="${AVATAR_SRC}"
              alt="Sandhya RJ"
              width="48"
              height="48"
              decoding="async"
              draggable="false"
            />
          </div>
          <div class="msg-card__recipient">
            <span class="msg-card__name">Sandhya</span>
            <span class="msg-card__chev" aria-hidden="true">&rsaquo;</span>
          </div>
        </header>

        <div class="msg-card__thread" data-mthread role="log" aria-live="polite" aria-relevant="additions">
          <div class="msg-card__timestamp" data-mtime>${formatTodayTimestamp()}</div>
        </div>

        <form class="msg-card__composer" data-mform novalidate>
          <input
            type="text"
            name="company_website"
            class="msg-card__honeypot"
            tabindex="-1"
            autocomplete="off"
            aria-hidden="true"
            data-mhp
          />
          <input
            class="msg-card__input"
            type="text"
            placeholder="${PLACEHOLDERS[STATES.AWAITING_EMAIL]}"
            autocomplete="off"
            spellcheck="true"
            aria-label="Message input"
            data-minput
          />
          <button
            class="msg-card__send"
            type="submit"
            aria-label="Send message"
            data-msend
          >${UP_ARROW_SVG}</button>
        </form>
      </div>
    </div>
  `;

  const thread = body.querySelector('[data-mthread]');
  const head = body.querySelector('.msg-card__head');
  const form = body.querySelector('[data-mform]');
  const input = body.querySelector('[data-minput]');
  const sendBtn = body.querySelector('[data-msend]');
  const honeypot = body.querySelector('[data-mhp]');

  head?.addEventListener('contextmenu', (e) => e.preventDefault());
  head?.addEventListener('dragstart', (e) => e.preventDefault());

  let typingEl = null;

  function schedule(fn, delayMs) {
    const id = setTimeout(() => {
      pendingTimers.delete(id);
      if (!body.isConnected) return;
      fn();
    }, delayMs);
    pendingTimers.add(id);
    return id;
  }

  function scrollToBottom() {
    if (!thread) return;
    thread.scrollTo({
      top: thread.scrollHeight,
      behavior: 'smooth',
    });
  }

  function refreshIncomingTails() {
    const bubbles = Array.from(thread.querySelectorAll('.msg-b'));
    for (let i = 0; i < bubbles.length; i++) {
      const el = bubbles[i];
      if (!el.classList.contains('msg-b--in')) continue;
      const next = bubbles[i + 1];
      const isLastInRun = !next || !next.classList.contains('msg-b--in');
      el.classList.toggle('msg-b--tail', isLastInRun);
    }
  }

  function showTyping() {
    if (typingEl && typingEl.isConnected) {
      thread.appendChild(typingEl);
      scrollToBottom();
      return;
    }
    typingEl = document.createElement('div');
    typingEl.className = 'msg-typing';
    typingEl.setAttribute('aria-label', 'Sandhya is typing');
    typingEl.innerHTML = '<span></span><span></span><span></span>';
    thread.appendChild(typingEl);
    scrollToBottom();
  }

  function hideTyping() {
    if (typingEl && typingEl.parentNode) {
      typingEl.parentNode.removeChild(typingEl);
    }
  }

  function appendIncoming(content) {
    hideTyping();
    const bubble = document.createElement('div');
    bubble.className = 'msg-b msg-b--in';
    if (typeof content === 'string') {
      bubble.textContent = content;
    } else if (content instanceof Node) {
      bubble.appendChild(content);
    }
    thread.appendChild(bubble);
    refreshIncomingTails();
    scrollToBottom();
    return bubble;
  }

  function appendOutgoing(text) {
    hideTyping();
    const bubble = document.createElement('div');
    bubble.className = 'msg-b msg-b--out msg-b--tail';
    bubble.textContent = text;
    thread.appendChild(bubble);
    refreshIncomingTails();
    scrollToBottom();
    return bubble;
  }

  function appendReceipt(afterBubble, statusText, isError = false) {
    const receipt = document.createElement('div');
    receipt.className = isError ? 'msg-receipt msg-receipt--error' : 'msg-receipt';
    receipt.textContent = statusText;
    if (afterBubble && afterBubble.parentNode === thread) {
      afterBubble.insertAdjacentElement('afterend', receipt);
    } else {
      thread.appendChild(receipt);
    }
    scrollToBottom();
    return receipt;
  }

  function syncComposerState() {
    const isTerminal = state === STATES.SENT || state === STATES.PAUSED;
    input.placeholder = PLACEHOLDERS[state];
    input.disabled = isTerminal || inFlight;
    const hasValue = input.value.trim().length > 0;
    sendBtn.disabled = isTerminal || inFlight || !hasValue;
    form.classList.toggle('is-disabled', isTerminal);
  }

  function transitionTo(nextState) {
    state = nextState;
    syncComposerState();
  }

  function triggerPausedGuard() {
    transitionTo(STATES.PAUSED);
    appendIncoming(
      createEmailLinkFragment(
        'Okay, pausing the chat here. You can always email me directly at ',
        CONTACT_EMAIL,
        '.'
      )
    );
  }

  function handleInvalidAttempt(replyText) {
    invalidCount += 1;
    if (invalidCount >= MAX_INVALID_ATTEMPTS) {
      triggerPausedGuard();
      return;
    }
    appendIncoming(replyText);
  }

  function handleRobloxEasterEgg() {
    if (!robloxTriggered) {
      robloxTriggered = true;
      if (state === STATES.AWAITING_EMAIL) {
        appendIncoming('Respect. You actually read the page.');
        showTyping();
        schedule(() => {
          appendIncoming(
            'Add @sandythebrat and send a game invite. (Or drop your email below if this is actually about work.)'
          );
        }, 420);
      } else {
        appendIncoming(
          'Respect. Add @sandythebrat for a match. If you still want to send me a real note, type it below!'
        );
      }
    } else {
      appendIncoming('Still only one game in my catalogue. @sandythebrat.');
    }
  }

  async function callContactApi(payload) {
    let res;
    try {
      res = await fetch('/api/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(payload),
      });
    } catch (err) {
      console.error('[contact] /api/contact network error:', err && err.message ? err.message : err);
      throw err;
    }

    let data = {};
    try {
      data = await res.json();
    } catch {}

    if (!res.ok) {
      const code = (data && data.code) || 'UNKNOWN_ERROR';
      console.error(`[contact] /api/contact ${payload.action} failed: HTTP ${res.status} (${code})`);
    }
    return { status: res.status, ok: res.ok, data };
  }

  async function handleSubmit(e) {
    e.preventDefault();
    if (inFlight || state === STATES.SENT || state === STATES.PAUSED) return;

    const text = input.value.trim();
    if (!text) return;

    input.value = '';
    syncComposerState();

    const outBubble = appendOutgoing(text);

    // Roblox Easter Egg: check BEFORE validation, strictly local, never increments invalidCount, never changes step
    if (ROBLOX_REGEX.test(text) && text.length < 30) {
      handleRobloxEasterEgg();
      input.focus();
      return;
    }

    const honeypotValue = honeypot ? honeypot.value : '';

    if (state === STATES.AWAITING_EMAIL) {
      if (!isValidEmailSyntax(text)) {
        handleInvalidAttempt(
          "That doesn't look like an email. Drop a real one first so I know where to reply."
        );
        if (state !== STATES.PAUSED) input.focus();
        return;
      }

      inFlight = true;
      syncComposerState();
      showTyping();

      try {
        const result = await callContactApi({
          action: 'verify_email',
          email: text,
          company_website: honeypotValue,
        });

        inFlight = false;

        if (result.ok && result.data && result.data.ok) {
          verifiedEmail = text;
          invalidCount = 0;
          transitionTo(STATES.AWAITING_MESSAGE);
          appendIncoming("Got it! What's on your mind?");
          input.focus();
          return;
        }

        const code = result.data && result.data.code;
        if (code === 'DISPOSABLE_EMAIL') {
          handleInvalidAttempt(
            'Nice try with the burner email. Drop a real one so I can actually reply.'
          );
        } else if (code === 'INVALID_MX') {
          handleInvalidAttempt(
            "Hmm, that domain doesn't seem to receive email. Double-check for a typo?"
          );
        } else if (code === 'INVALID_EMAIL') {
          handleInvalidAttempt(
            "That doesn't look like an email. Drop a real one first so I know where to reply."
          );
        } else {
          appendIncoming(
            createEmailLinkFragment(
              "Hmm, that didn't go through. You can email me directly at ",
              CONTACT_EMAIL,
              '.'
            )
          );
        }
      } catch {
        inFlight = false;
        appendIncoming(
          createEmailLinkFragment(
            "Hmm, that didn't go through. You can email me directly at ",
            CONTACT_EMAIL,
            '.'
          )
        );
      }

      syncComposerState();
      if (state !== STATES.PAUSED) input.focus();
      return;
    }

    if (state === STATES.AWAITING_MESSAGE) {
      if (text.length < MIN_MESSAGE_LENGTH) {
        handleInvalidAttempt('Give me a little more context before I send this to my inbox.');
        if (state !== STATES.PAUSED) input.focus();
        return;
      }

      if (text.length > MAX_MESSAGE_LENGTH) {
        handleInvalidAttempt(
          'That message is a bit long — try keeping it under 2,000 characters.'
        );
        if (state !== STATES.PAUSED) input.focus();
        return;
      }

      inFlight = true;
      syncComposerState();
      showTyping();

      try {
        const result = await callContactApi({
          action: 'send',
          email: verifiedEmail,
          message: text,
          company_website: honeypotValue,
        });

        inFlight = false;

        if (result.ok && result.data && result.data.ok) {
          appendReceipt(outBubble, 'Delivered', false);
          transitionTo(STATES.SENT);
          appendIncoming("Sent! I'll get back to you soon.");
          return;
        }

        appendReceipt(outBubble, 'Not Delivered', true);

        if (result.status === 429) {
          appendIncoming(
            createEmailLinkFragment(
              "You've sent a few messages already! Follow up directly at ",
              CONTACT_EMAIL,
              ' if you want to add more.'
            )
          );
        } else {
          appendIncoming(
            createEmailLinkFragment(
              "Hmm, that didn't go through. You can email me directly at ",
              CONTACT_EMAIL,
              '.'
            )
          );
        }
      } catch {
        inFlight = false;
        appendReceipt(outBubble, 'Not Delivered', true);
        appendIncoming(
          createEmailLinkFragment(
            "Hmm, that didn't go through. You can email me directly at ",
            CONTACT_EMAIL,
            '.'
          )
        );
      }

      syncComposerState();
      if (state !== STATES.SENT && state !== STATES.PAUSED) input.focus();
    }
  }

  input.addEventListener('input', syncComposerState);

  form.addEventListener('click', (e) => {
    if (!e.target.closest('button') && !input.disabled) {
      input.focus();
    }
  });

  form.addEventListener('submit', handleSubmit);

  // Mount staggered starter bubbles: 0ms, 450ms, 900ms with brief typing indicator between them
  syncComposerState();
  appendIncoming(STARTER_MESSAGES[0]);
  showTyping();

  schedule(() => {
    appendIncoming(STARTER_MESSAGES[1]);
    showTyping();
  }, 450);

  schedule(() => {
    appendIncoming(STARTER_MESSAGES[2]);
  }, 900);
}
