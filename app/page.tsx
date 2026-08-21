const TwitchIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
    <path d="M5.25 3.5h15.25v10.25L16.25 18h-3.5l-2.25 2.25V18H6.75L3.5 14.75v-9.5L5.25 3.5Z" fill="currentColor" />
    <path d="M9 7.25v6M15 7.25v6" stroke="#201b19" strokeWidth="1.8" />
  </svg>
);

const ArrowIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 20 20" fill="none">
    <path d="M4 10h11M11 6l4 4-4 4" stroke="currentColor" strokeWidth="1.7" />
  </svg>
);

const SparkIcon = () => (
  <svg aria-hidden="true" viewBox="0 0 24 24" fill="none">
    <path d="M12 2.75c.55 5.6 3.55 8.6 9.25 9.25-5.7.65-8.7 3.65-9.25 9.25C11.45 15.65 8.45 12.65 2.75 12 8.45 11.35 11.45 8.35 12 2.75Z" fill="currentColor" />
  </svg>
);

export default function Home() {
  return (
    <main>
      <div className="ambient ambient-one" />
      <div className="ambient ambient-two" />

      <header className="site-header shell">
        <a className="wordmark" href="#top" aria-label="cozy coder, back to top">
          <span className="wordmark-mark" aria-hidden="true">c_</span>
          <span>cozy__coder</span>
        </a>
        <nav aria-label="Primary navigation">
          <a href="#about">about</a>
          <a href="#now">right now</a>
          <a href="/chat-interface">chat</a>
          <a className="nav-twitch" href="https://www.twitch.tv/cozy__coder" target="_blank" rel="noreferrer">twitch</a>
        </nav>
      </header>

      <section className="hero shell" id="top">
        <div className="hero-copy">
          <div className="eyebrow"><span className="status-dot" />building things after dark</div>
          <h1>Code should feel<span className="highlight"> a little cozier.</span></h1>
          <p className="hero-lede">
            Hey, I’m <strong>cozy__coder</strong> — making small things for the web,
            learning in public, and hanging out where the good chats are.
          </p>
          <div className="hero-actions">
            <a className="button button-primary" href="https://www.twitch.tv/cozy__coder" target="_blank" rel="noreferrer">
              <TwitchIcon />Find me on Twitch<ArrowIcon />
            </a>
            <a className="text-link" href="#about">Take a look around<span aria-hidden="true">↓</span></a>
          </div>
        </div>

        <div className="desk-scene" aria-label="A cozy illustrated code editor">
          <div className="editor-glow" />
          <div className="editor-window">
            <div className="editor-bar">
              <div className="window-dots" aria-hidden="true"><span /><span /><span /></div>
              <span>cozy.ts</span><span className="editor-plus">+</span>
            </div>
            <div className="editor-body" aria-hidden="true">
              <div className="line-number">01</div><div><span className="code-purple">const</span>{" "}<span className="code-cream">vibe</span>{" "}<span className="code-muted">=</span>{" "}<span className="code-green">&quot;cozy&quot;</span>;</div>
              <div className="line-number">02</div><div><span className="code-purple">const</span>{" "}<span className="code-cream">coffee</span>{" "}<span className="code-muted">=</span>{" "}<span className="code-orange">true</span>;</div>
              <div className="line-number">03</div><div />
              <div className="line-number">04</div><div><span className="code-purple">while</span> (curious) {"{"}</div>
              <div className="line-number">05</div><div className="indent"><span className="code-cream">build</span><span className="code-muted">()</span>;</div>
              <div className="line-number">06</div><div className="indent"><span className="code-cream">learn</span><span className="code-muted">()</span>;</div>
              <div className="line-number">07</div><div>{"}"}</div>
              <div className="line-number">08</div><div className="code-comment">{"// good vibes only_"}</div>
            </div>
            <div className="editor-status"><span>main*</span><span>UTF-8 &nbsp; TypeScript</span></div>
          </div>
          <div className="mug" aria-hidden="true">
            <span className="steam steam-one" /><span className="steam steam-two" />
            <span className="mug-handle" /><span className="mug-face">:)</span>
          </div>
          <div className="desk-line" />
          <span className="spark spark-one"><SparkIcon /></span>
          <span className="spark spark-two"><SparkIcon /></span>
        </div>
      </section>

      <section className="intro shell" id="about">
        <p className="section-kicker">01 / hello, world</p>
        <div className="intro-grid">
          <h2>A quiet corner for curious people.</h2>
          <div className="intro-copy">
            <p>This is my little home on the internet — part dev log, part playground, and part excuse to make something nice just because.</p>
            <p>If I’m not tinkering with code, I’m probably on Twitch enjoying a stream, meeting good people, or collecting ideas for the next build.</p>
          </div>
        </div>
      </section>

      <section className="now shell" id="now">
        <div className="now-heading"><p className="section-kicker">02 / currently</p><h2>What’s on the desk</h2></div>
        <div className="now-grid">
          <article className="now-card"><span className="card-number">01</span><div className="card-icon">⌁</div><h3>Building</h3><p>Small web experiments, useful tools, and whatever idea refuses to leave me alone.</p></article>
          <article className="now-card"><span className="card-number">02</span><div className="card-icon">↗</div><h3>Learning</h3><p>Following curiosity, breaking things gently, and leaving the code better than I found it.</p></article>
          <article className="now-card"><span className="card-number">03</span><div className="card-icon">◉</div><h3>Lurking</h3><p>Catching streams, joining the conversation, and soaking up the good corner of the internet.</p></article>
        </div>
      </section>

      <section className="twitch-callout shell">
        <div><p className="section-kicker light-kicker">03 / say hey</p><h2>See you in chat?</h2><p>Come find cozy__coder over on Twitch.</p></div>
        <a className="button button-light" href="https://www.twitch.tv/cozy__coder" target="_blank" rel="noreferrer"><TwitchIcon />twitch.tv/cozy__coder<ArrowIcon /></a>
      </section>

      <footer className="site-footer shell">
        <a className="wordmark" href="#top"><span className="wordmark-mark" aria-hidden="true">c_</span><span>cozy__coder</span></a>
        <p>Made with care, caffeine, and a suspicious number of tabs.</p>
        <p>© {new Date().getFullYear()}</p>
      </footer>
    </main>
  );
}
