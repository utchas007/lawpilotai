import React, { useEffect, useState } from "react";
import LawPilotWorkspace from "./LawPilotWorkspace";
import LawPilotLogo from "./LawPilotLogo";
import "./MarketingSite.css";

export default function App() {
  const [view, setView] = useState("marketing");
  const [theme, setTheme] = useState("light");
  const [workspaceInitialPage, setWorkspaceInitialPage] = useState("dashboard");
  const [accountEmail, setAccountEmail] = useState("alex.parker@lawpilot.ai");
  const [supportOpen, setSupportOpen] = useState(false);
  const [supportInput, setSupportInput] = useState("");
  const [supportMessages, setSupportMessages] = useState([
    { role: "assistant", text: "Hi, I’m Ask Me. I can help with pricing, demo, login, or setup." },
  ]);

  const toggleTheme = () => setTheme((t) => (t === "light" ? "dark" : "light"));

  useEffect(() => {
    document.documentElement.setAttribute("data-theme", theme);
  }, [theme]);

  useEffect(() => {
    document.body.setAttribute("data-view", view);
    return () => document.body.removeAttribute("data-view");
  }, [view]);

  const supportReply = (text) => {
    const q = text.toLowerCase();
    if (q.includes("price") || q.includes("pricing") || q.includes("pro")) {
      return "Our Pro plan is £10/month. You can find full details in the Pricing section.";
    }
    if (q.includes("demo")) {
      return "You can click Request Demo on the homepage, or I can guide you through the workflow here.";
    }
    if (q.includes("login") || q.includes("sign in")) {
      return "Use the Login button on the top-right. If access fails, I can help troubleshoot quickly.";
    }
    if (q.includes("upload") || q.includes("file")) {
      return "Inside Weekly Study you can upload lecture slides, reading materials, and seminar notes.";
    }
    return "Thanks. A support specialist can follow up at support@lawpilot.ai. I can also help with pricing, login, demo, and setup.";
  };

  const sendSupport = () => {
    const text = supportInput.trim();
    if (!text) return;
    setSupportMessages((prev) => [...prev, { role: "user", text }]);
    setSupportInput("");
    const reply = supportReply(text);
    setTimeout(() => {
      setSupportMessages((prev) => [...prev, { role: "assistant", text: reply }]);
    }, 250);
  };

  if (view === "workspace") {
    return (
      <LawPilotWorkspace
        theme={theme}
        onToggleTheme={toggleTheme}
        onBack={() => setView("marketing")}
        onLogout={() => setView("marketing")}
        initialPage={workspaceInitialPage}
        accountName={accountEmail}
      />
    );
  }

  if (view === "login") {
    return (
      <div className="auth-page">
        <div className="auth-card">
          <div className="auth-brand"><LawPilotLogo variant="full" /></div>
          <h2>Welcome back</h2>
          <p>Login to continue to your legal AI workspace.</p>
          <button className="cta cta-light auth-btn" onClick={toggleTheme}>Switch to {theme === "light" ? "Dark" : "Light"} Mode</button>
          <label className="field"><span>Email</span><input type="email" placeholder="you@example.com" value={accountEmail} onChange={(e) => setAccountEmail(e.target.value)} /></label>
          <label className="field"><span>Password</span><input type="password" placeholder="Enter password" /></label>
          <button className="cta cta-dark auth-btn" onClick={() => { setWorkspaceInitialPage("dashboard"); setView("workspace"); }}>Login</button>
          <button className="cta cta-light auth-btn" onClick={() => setView("marketing")}>Back to website</button>
        </div>
      </div>
    );
  }

  return (
    <div className="site">
      <header className="site-header">
        <div className="site-wrap nav-row">
          <div className="brand-wrap"><LawPilotLogo variant="full" /></div>
          <nav className="nav-links">
            <a href="#home">Home</a>
            <a href="#features">Product</a>
            <a href="#pricing">Pricing</a>
            <a href="#faq">FAQ</a>
          </nav>
          <div className="nav-actions">
            <button
              className={`theme-switch ${theme === "dark" ? "is-dark" : ""}`}
              onClick={toggleTheme}
              aria-label="Toggle theme"
              title="Toggle theme"
            >
              <span className="switch-track" />
              <span className="switch-thumb">{theme === "dark" ? "" : ""}</span>
            </button>
            <button className="cta cta-ghost" onClick={() => setView("login")}>Login</button>
            <button className="cta cta-dark" onClick={() => setView("workspace")}>Start Free</button>
          </div>
        </div>
      </header>

      <section id="home" className="hero-sec">
        <div className="site-wrap hero-grid">
          <div>
            <p className="kicker">Built for law professionals and students</p>
            <h1>Legal Law AI company for analysis, drafting, and study execution.</h1>
            <p className="hero-copy">
              Convert statutes, case notes, lecture decks, and reading packs into structured intelligence:
              grounded summaries, authority extraction, editable drafts, and revision assets in one secure workflow.
            </p>
            <div className="hero-actions">
              <button className="cta cta-dark" onClick={() => setView("workspace")}>Start Free</button>
              <button className="cta cta-light" onClick={() => setView("login")}>Request Demo</button>
            </div>
            <div className="hero-metrics">
              <div><strong>10x</strong><span>faster legal prep</span></div>
              <div><strong>1</strong><span>unified workspace</span></div>
              <div><strong>24/7</strong><span>AI copilot support</span></div>
            </div>
          </div>

          <div className="hero-right">
            <div className="hero-right-logo">
              <LawPilotLogo variant="mark" />
            </div>
            <div className="hero-card">
              <p className="small-label">Live AI workspace snapshot</p>
              <h3>Contract Law / Week 4</h3>
              <ul>
                <li>Topic overview with key principles</li>
                <li>Case table with ratio + exam use</li>
                <li>Mini IRAC problem set generated</li>
                <li>Notes + flashcards saved to library</li>
              </ul>
              <button className="cta cta-dark" onClick={() => setView("workspace")}>Open Workspace</button>
            </div>
          </div>
        </div>
      </section>

      <section className="trust-strip">
        <div className="site-wrap trust-row">
          <span>Trusted by law students, paralegals, and legal teams adopting AI workflows</span>
          <div className="trust-tags"><b>Source-grounded AI</b><b>Private by design</b><b>Built for UK legal workflow</b></div>
        </div>
      </section>

      <section id="features" className="site-wrap section">
        <h2>AI product features built for legal throughput</h2>
        <div className="cards three">
          <article className="cardx"><h3>AI document ingestion</h3><p>Upload weekly materials and map them to your module, matter, or topic workspace.</p></article>
          <article className="cardx"><h3>Authority extraction engine</h3><p>Extract cases, statutes, principles, and key lines with structured context and traceability.</p></article>
          <article className="cardx"><h3>Agentic editable outputs</h3><p>Generate notes and draft-ready summaries you can refine, reuse, and export.</p></article>
        </div>
      </section>

      <section className="section alt">
        <div className="site-wrap">
          <h2>AI use cases</h2>
          <div className="cards three">
            <article className="cardx"><h3>Students</h3><p>Generate weekly study packs, revision libraries, and exam practice prompts from course uploads.</p></article>
            <article className="cardx"><h3>Professionals</h3><p>Synthesize bundles, prepare client-ready notes, and organize authorities with AI assistance.</p></article>
            <article className="cardx"><h3>Tutors and teams</h3><p>Run standardized AI workflows for repeatable legal analysis and collaborative output quality.</p></article>
          </div>
        </div>
      </section>

      <section id="pricing" className="site-wrap section">
        <h2>Simple SaaS pricing</h2>
        <div className="cards three pricing-grid">
          <article className="cardx pricing-card">
            <h3>Starter</h3><p className="price">$0<span>/mo</span></p><p>For trying LawPilot</p>
            <ul><li>1 workspace</li><li>Weekly uploads</li><li>Basic study packs</li></ul>
            <button className="cta cta-light" onClick={() => setView("workspace")}>Start Free</button>
          </article>
          <article className="cardx pricing-card featured">
            <h3>Pro</h3><p className="price">£10<span>/mo</span></p><p>For serious learners and legal operators</p>
            <ul><li>Unlimited workspaces</li><li>Advanced case extraction</li><li>Revision library + exports</li></ul>
            <button className="cta cta-dark" onClick={() => setView("workspace")}>Choose Pro</button>
          </article>
          <article className="cardx pricing-card">
            <h3>Team</h3><p className="price">$99<span>/mo</span></p><p>For firms, tutors, and cohorts</p>
            <ul><li>Multi-user access</li><li>Shared libraries</li><li>Priority support</li></ul>
            <button className="cta cta-light" onClick={() => setView("login")}>Contact Sales</button>
          </article>
        </div>
      </section>

      <section id="faq" className="site-wrap section">
        <h2>FAQ</h2>
        <div className="cards two">
          <article className="cardx"><h3>Is LawPilot legal advice?</h3><p>No. It is a productivity and study assistant for your uploaded materials.</p></article>
          <article className="cardx"><h3>Do you support document upload?</h3><p>Yes. Upload slides, readings, seminar notes, and legal documents in workflow slots.</p></article>
        </div>
      </section>

      <footer className="site-footer">
        <div className="site-wrap foot-row">
          <p>LawPilot SaaS Platform</p>
          <button className="cta cta-dark" onClick={() => setView("workspace")}>Open App</button>
        </div>
      </footer>

      <div className="support-fab-wrap">
        {supportOpen && (
          <div className="support-panel">
            <div className="support-head">
              <strong>Ask Me</strong>
              <button onClick={() => setSupportOpen(false)} aria-label="Close support">×</button>
            </div>
            <div className="support-list">
              {supportMessages.map((m, i) => (
                <div key={`${m.role}-${i}`} className={`support-msg ${m.role}`}>
                  {m.text}
                </div>
              ))}
            </div>
            <div className="support-quick">
              <button onClick={() => setSupportInput("How much is Pro?")}>Pricing</button>
              <button onClick={() => setSupportInput("I need a demo")}>Demo</button>
              <button onClick={() => setSupportInput("I can't login")}>Login help</button>
            </div>
            <div className="support-input">
              <input
                value={supportInput}
                onChange={(e) => setSupportInput(e.target.value)}
                onKeyDown={(e) => {
                  if (e.key === "Enter") sendSupport();
                }}
                placeholder="Ask about plans, login, or setup..."
              />
              <button className="cta cta-dark" onClick={sendSupport}>Send</button>
            </div>
          </div>
        )}
        <button className="support-fab" onClick={() => setSupportOpen((v) => !v)}>
          {supportOpen ? "Close" : "Ask Me"}
        </button>
      </div>
    </div>
  );
}

