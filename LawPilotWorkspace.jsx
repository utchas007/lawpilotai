import React, { useEffect, useMemo, useState } from "react";
import "./LawPilotWorkspace.css";
import LawPilotLogo from "./LawPilotLogo";

const initialModules = [
  {
    id: "contract-law",
    name: "Contract Law",
    university: "Birmingham Law School",
    assessment: "Open-book exam: problem questions + essays",
    weeksTotal: 12,
    weeksCompleted: 3,
    topics: [
      "Offer and acceptance",
      "Consideration",
      "Promissory estoppel",
      "Duress",
      "Misrepresentation",
    ],
    cases: 18,
    statutes: 5,
    flashcards: 42,
    notes: 9,
  },
  {
    id: "public-law",
    name: "Public Law",
    university: "Birmingham Law School",
    assessment: "Problem question + essay exam",
    weeksTotal: 12,
    weeksCompleted: 2,
    topics: ["Judicial review", "Wednesbury", "Proportionality", "Article 10", "HRA 1998"],
    cases: 14,
    statutes: 7,
    flashcards: 31,
    notes: 6,
  },
];

const weeks = [
  { week: 1, title: "Contract formation", status: "Complete", topic: "Offer, acceptance, intention" },
  { week: 2, title: "Consideration", status: "Complete", topic: "Benefit, detriment, past consideration" },
  { week: 3, title: "Promissory estoppel", status: "Complete", topic: "Reliance, equity, part payment" },
  { week: 4, title: "Duress", status: "In progress", topic: "Pressure, legitimacy, causation" },
  { week: 5, title: "Misrepresentation", status: "Not started", topic: "False statements, remedies" },
  { week: 6, title: "Terms", status: "Not started", topic: "Express and implied terms" },
];

const assets = [
  {
    type: "Case",
    title: "Hughes v Metropolitan Railway",
    detail: "Foundation for suspension of strict legal rights during negotiations.",
  },
  {
    type: "Case",
    title: "Central London Property Trust v High Trees House",
    detail: "Modern statement of promissory estoppel in contract law.",
  },
  {
    type: "Case",
    title: "D & C Builders v Rees",
    detail: "Shows estoppel may fail where the promisee acts inequitably.",
  },
  { type: "Note", title: "Promissory Estoppel Weekly Notes", detail: "Editable notes from Week 4 study pack." },
  { type: "Practice", title: "Promissory Estoppel Mini IRAC", detail: "Landlord rent reduction problem question." },
  { type: "Flashcards", title: "Promissory Estoppel Flashcards", detail: "4 active recall prompts generated from Week 4." },
];

function Info({ title, text, highlight = false }) {
  return (
    <div className={`info ${highlight ? "highlight" : ""}`}>
      <h4>{title}</h4>
      <p>{text}</p>
    </div>
  );
}

function UploadField({ label, onChange, accept, file, status }) {
  return (
    <label>
      <span className="label">{label}</span>
      <div className="upload-wrap">
        <input className="file-input" type="file" accept={accept} onChange={onChange} />
        <div className="upload-icon" aria-hidden="true">
          <svg viewBox="0 0 24 24" fill="none">
            <path d="M12 15V5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
            <path d="M8.5 8.5L12 5l3.5 3.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" />
            <path d="M5 15.5V18a1 1 0 0 0 1 1h12a1 1 0 0 0 1-1v-2.5" stroke="currentColor" strokeWidth="2" strokeLinecap="round" />
          </svg>
        </div>
        <p className="upload-title">{file ? "File selected" : "Click to upload"}</p>
        <p className={`upload-meta ${status?.kind || ""}`}>
          {status?.text || (file ? file.name : "PDF, DOCX, PPTX, TXT")}
        </p>
      </div>
    </label>
  );
}


const CHAT_STORAGE_KEY = "lawpilot_chat_history_v1";
const defaultAssistantMessage = {
  role: "assistant",
  text: "Hi, I am your LawPilot AI assistant. Ask me about cases, module topics, or weekly revision.",
};

function createChat(title = "New chat") {
  return {
    id: `${Date.now()}-${Math.random().toString(16).slice(2, 8)}`,
    title,
    updatedAt: Date.now(),
    messages: [defaultAssistantMessage],
  };
}

const API_BASE = (import.meta.env.VITE_API_BASE_URL || "http://localhost:8000").replace(/\/$/, "");

export default function LawPilotWorkspace({
  theme = "light",
  onToggleTheme,
  onBack,
  onLogout,
  initialPage = "dashboard",
  accountName = "account@lawpilot.ai",
}) {
  const [page, setPage] = useState(initialPage);
  const [accountMenuOpen, setAccountMenuOpen] = useState(false);
  const [modules, setModules] = useState(initialModules);
  const [activeModule, setActiveModule] = useState(initialModules[0]);
  const [activeWeek, setActiveWeek] = useState(4);
  const [packGenerated, setPackGenerated] = useState(false);
  const [activeTab, setActiveTab] = useState("overview");
  const [search, setSearch] = useState("");
  const [chatInput, setChatInput] = useState("");
  const [voiceMode, setVoiceMode] = useState(false);
  const [isListening, setIsListening] = useState(false);
  const [voiceSupported, setVoiceSupported] = useState(true);
  const [isSending, setIsSending] = useState(false);
  const [chatError, setChatError] = useState("");
  const [chatSessions, setChatSessions] = useState([]);
  const [activeChatId, setActiveChatId] = useState("");
  const [weekUploads, setWeekUploads] = useState({
    slides: null,
    reading: null,
    seminar: null,
  });
  const [uploadStatus, setUploadStatus] = useState({
    slides: { kind: "", text: "" },
    reading: { kind: "", text: "" },
    seminar: { kind: "", text: "" },
  });
  const [isUploading, setIsUploading] = useState(false);

  const [newModule, setNewModule] = useState({
    name: "",
    university: "",
    assessment: "",
    weeks: 12,
    topics: "",
    spec: "",
  });

  const [moduleMap, setModuleMap] = useState(null);

  const weekData = useMemo(() => weeks.find((w) => w.week === activeWeek) || weeks[0], [activeWeek]);

  const filteredAssets = useMemo(() => {
    const q = search.toLowerCase();
    return assets.filter((a) => (a.type + " " + a.title + " " + a.detail).toLowerCase().includes(q));
  }, [search]);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/modules`);
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data) && data.length) {
          const normalized = data.map((m) => ({
            id: String(m.id),
            name: m.name,
            university: m.university || "",
            assessment: m.assessment || "",
            weeksTotal: m.weeks_total ?? 12,
            weeksCompleted: m.weeks_completed ?? 0,
            topics: m.topics || [],
            cases: 0,
            statutes: 0,
            flashcards: 0,
            notes: 0,
          }));
          setModules(normalized);
          setActiveModule(normalized[0]);
        }
      } catch {
        // Keep local defaults if backend is unavailable.
      }
    })();
  }, []);

  useEffect(() => {
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/chat/sessions`);
        if (!res.ok) return;
        const data = await res.json();
        if (Array.isArray(data) && data.length) {
          setChatSessions(data.map((s) => ({ ...s, messages: [] })));
          setActiveChatId(String(data[0].id));
          return;
        }
        const created = await fetch(`${API_BASE}/chat/sessions`, {
          method: "POST",
          headers: { "Content-Type": "application/json" },
          body: JSON.stringify({ title: "New chat" }),
        });
        if (created.ok) {
          const s = await created.json();
          setChatSessions([{ ...s, messages: [] }]);
          setActiveChatId(String(s.id));
        }
      } catch {
        // Backend may be down; keep empty state.
      }
    })();
  }, []);

  useEffect(() => {
    if (!activeChatId) return;
    (async () => {
      try {
        const res = await fetch(`${API_BASE}/chat/sessions/${activeChatId}/messages`);
        if (!res.ok) return;
        const data = await res.json();
        const messages = (data.messages || []).map((m) => ({ role: m.role, text: m.content }));
        setChatSessions((prev) =>
          prev.map((s) => (String(s.id) === String(activeChatId) ? { ...s, messages } : s))
        );
      } catch {
        // no-op
      }
    })();
  }, [activeChatId]);

  const activeChat = useMemo(
    () => chatSessions.find((c) => String(c.id) === String(activeChatId)) || chatSessions[0],
    [chatSessions, activeChatId]
  );

  const navItems = [
    { id: "dashboard", label: "Dashboard" },
    { id: "create", label: "Create Module" },
    { id: "module", label: "Module Workspace" },
    { id: "week", label: "Weekly Study" },
    { id: "library", label: "Revision Library" },
    { id: "case", label: "Case Explainer" },
    { id: "chat", label: "AI Chat" },
  ];

  const sendChat = () => {
    const text = chatInput.trim();
    if (!text || !activeChat || isSending) return;
    const nextTitle =
      activeChat.title === "New chat" || activeChat.title === "Welcome chat"
        ? text.slice(0, 38)
        : activeChat.title;

    setChatSessions((prev) =>
      prev.map((chat) =>
        String(chat.id) === String(activeChat.id)
          ? {
              ...chat,
              title: nextTitle,
              updated_at: new Date().toISOString(),
              messages: [...(chat.messages || []), { role: "user", text }],
            }
          : chat
      )
    );
    setChatInput("");
    setChatError("");

    setIsSending(true);

    fetch(`${API_BASE}/chat/sessions/${activeChat.id}/messages`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ content: text }),
    })
      .then(async (res) => {
        if (!res.ok) throw new Error(`HTTP ${res.status}`);
        const data = await res.json();
        const reply = data.reply || "No response received.";
        if (voiceMode && typeof window !== "undefined" && "speechSynthesis" in window) {
          window.speechSynthesis.cancel();
          const utterance = new SpeechSynthesisUtterance(reply);
          utterance.rate = 1;
          utterance.pitch = 1;
          window.speechSynthesis.speak(utterance);
        }
        setChatSessions((prev) =>
          prev.map((chat) =>
            String(chat.id) === String(activeChat.id)
              ? {
                  ...chat,
                  updated_at: new Date().toISOString(),
                  messages: [...(chat.messages || []), { role: "assistant", text: reply }],
                }
              : chat
          )
        );
      })
      .catch(() => {
        const fallback = "I could not reach the AI service right now. Check backend/OpenRouter setup and try again.";
        setChatError(fallback);
        setChatSessions((prev) =>
          prev.map((chat) =>
            String(chat.id) === String(activeChat.id)
              ? {
                  ...chat,
                  updated_at: new Date().toISOString(),
                  messages: [...(chat.messages || []), { role: "assistant", text: fallback }],
                }
              : chat
          )
        );
      })
      .finally(() => setIsSending(false));
  };

  const startNewChat = () => {
    fetch(`${API_BASE}/chat/sessions`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ title: "New chat" }),
    })
      .then((r) => r.json())
      .then((chat) => {
        const row = { ...chat, messages: [] };
        setChatSessions((prev) => [row, ...prev]);
        setActiveChatId(String(row.id));
      })
      .catch(() => {});
  };

  const deleteChat = (id) => {
    setChatSessions((prev) => {
      const next = prev.filter((c) => String(c.id) !== String(id));
      if (!next.length) {
        setActiveChatId("");
        return [];
      }
      if (String(activeChatId) === String(id)) setActiveChatId(String(next[0].id));
      return next;
    });
    fetch(`${API_BASE}/chat/sessions/${id}`, { method: "DELETE" }).catch(() => {});
  };

  const toggleVoiceInput = () => {
    if (typeof window === "undefined") return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) {
      setVoiceSupported(false);
      setChatError("Voice input is not supported in this browser.");
      return;
    }

    if (isListening) {
      setIsListening(false);
      return;
    }

    const recognition = new SpeechRecognition();
    recognition.lang = "en-US";
    recognition.interimResults = false;
    recognition.maxAlternatives = 1;
    setIsListening(true);
    recognition.onresult = (event) => {
      const transcript = event?.results?.[0]?.[0]?.transcript || "";
      if (transcript) {
        setChatInput((prev) => (prev ? `${prev} ${transcript}` : transcript));
      }
    };
    recognition.onerror = () => {
      setChatError("Could not capture voice input. Please try again.");
      setIsListening(false);
    };
    recognition.onend = () => setIsListening(false);
    recognition.start();
  };

  useEffect(() => {
    if (typeof window === "undefined") return;
    const SpeechRecognition = window.SpeechRecognition || window.webkitSpeechRecognition;
    if (!SpeechRecognition) setVoiceSupported(false);
  }, []);

  const openWeek = (weekNum) => {
    setActiveWeek(weekNum);
    setPage("week");
  };

  const [settingsState, setSettingsState] = useState({
    displayName: accountName.split("@")[0] || "LawPilot User",
    email: accountName,
    aiModel: "openai/gpt-4o-mini",
    conciseMode: false,
    notifications: true,
    paymentProvider: "stripe",
    paymentMode: "sandbox",
    billingCountry: "GB",
    billingCurrency: "GBP",
    proAmount: 10,
  });
  const [accountSection, setAccountSection] = useState("settings");
  const [billingLoading, setBillingLoading] = useState(false);
  const [billingMessage, setBillingMessage] = useState("");

  const uploadSingleFile = async (file) => {
    const formData = new FormData();
    formData.append("file", file);
    const res = await fetch(`${API_BASE}/uploads`, {
      method: "POST",
      body: formData,
    });
    if (!res.ok) throw new Error(`Upload failed: ${res.status}`);
    return res.json();
  };

  const handleGeneratePack = async () => {
    setIsUploading(true);
    const keys = ["slides", "reading", "seminar"];

    for (const key of keys) {
      const file = weekUploads[key];
      if (!file) {
        setUploadStatus((prev) => ({
          ...prev,
          [key]: { kind: "warn", text: "No file selected" },
        }));
        continue;
      }

      try {
        setUploadStatus((prev) => ({
          ...prev,
          [key]: { kind: "pending", text: "Uploading..." },
        }));
        const result = await uploadSingleFile(file);
        setUploadStatus((prev) => ({
          ...prev,
          [key]: { kind: "ok", text: `Uploaded: ${result.filename}` },
        }));
      } catch {
        setUploadStatus((prev) => ({
          ...prev,
          [key]: { kind: "error", text: "Upload failed. Check backend and retry." },
        }));
      }
    }

    setPackGenerated(true);
    setActiveTab("overview");
    setIsUploading(false);
  };

  const mapModule = () => {
    const parsedTopics = (newModule.topics || "Topic extraction will appear here, Cases, Statutes, Exam skills")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean)
      .filter((x) => !/^\d+$/.test(x));

    const topics = parsedTopics.length ? parsedTopics : ["No valid topics detected yet"];

    setModuleMap({
      name: newModule.name || "Untitled Module",
      assessment: newModule.assessment || "Assessment not specified",
      topics,
    });
  };

  const createModule = () => {
    const topics = (newModule.topics || "Topic map pending")
      .split(",")
      .map((x) => x.trim())
      .filter(Boolean);

    const created = {
      id: `${Date.now()}`,
      name: newModule.name || "Untitled Law Module",
      university: newModule.university || "Institution not specified",
      assessment: newModule.assessment || "Assessment not specified",
      weeksTotal: Number(newModule.weeks) || 12,
      weeksCompleted: 0,
      topics,
      cases: 0,
      statutes: 0,
      flashcards: 0,
      notes: 0,
    };

    fetch(`${API_BASE}/modules`, {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({
        name: created.name,
        university: created.university,
        assessment: created.assessment,
        weeks_total: created.weeksTotal,
        weeks_completed: created.weeksCompleted,
        topics: created.topics,
      }),
    })
      .then((r) => r.json())
      .then((saved) => {
        const row = {
          id: String(saved.id),
          name: saved.name,
          university: saved.university || "",
          assessment: saved.assessment || "",
          weeksTotal: saved.weeks_total ?? 12,
          weeksCompleted: saved.weeks_completed ?? 0,
          topics: saved.topics || [],
          cases: 0,
          statutes: 0,
          flashcards: 0,
          notes: 0,
        };
        setModules((prev) => [row, ...prev]);
        setActiveModule(row);
        setPage("module");
      })
      .catch(() => {
        setModules((prev) => [created, ...prev]);
        setActiveModule(created);
        setPage("module");
      });
  };

  const startBillingCheckout = async () => {
    setBillingLoading(true);
    setBillingMessage("");
    try {
      const res = await fetch(`${API_BASE}/billing/checkout`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({
          provider: settingsState.paymentProvider,
          mode: settingsState.paymentMode,
          amount: Number(settingsState.proAmount),
          currency: settingsState.billingCurrency,
          country: settingsState.billingCountry,
          plan: "pro-monthly",
        }),
      });
      const data = await res.json().catch(() => ({}));
      if (!res.ok) {
        const reason = data?.detail || `HTTP ${res.status}`;
        throw new Error(String(reason));
      }
      if (data?.checkout_url) {
        setBillingMessage("Stripe checkout ready. Redirecting...");
        window.location.href = data.checkout_url;
        return;
      }
      setBillingMessage("Billing setup saved.");
    } catch (err) {
      const reason = err instanceof Error ? err.message : "Unknown error";
      setBillingMessage(`Stripe checkout failed: ${reason}`);
    } finally {
      setBillingLoading(false);
    }
  };

  const renderStudyOutput = () => {
    if (!packGenerated) {
      return (
        <div className="empty">
          <div className="empty-inner">
            <div className="empty-icon">Doc</div>
            <h3>No study pack yet</h3>
            <p>Upload this week&apos;s files and generate a guided study pack.</p>
          </div>
        </div>
      );
    }

    if (activeTab === "overview") {
      return (
        <>
          <Info
            title="Topic overview"
            text="This week focuses on how equity can prevent a party from insisting on strict legal rights where a clear promise has been relied upon and it would be inequitable to go back on that promise."
            highlight
          />
          <Info
            title="Key principles"
            text="Clear and unequivocal promise. Reliance or alteration of position. Inequitable to go back. Usually defensive."
          />
          <Info
            title="Confusing point"
            text="Students often confuse consideration with estoppel. Consideration is about enforceability at common law. Estoppel is an equitable restraint."
          />
        </>
      );
    }

    if (activeTab === "cases") {
      return (
        <>
          {assets
            .filter((a) => a.type === "Case")
            .map((a) => (
              <Info key={a.title} title={a.title} text={a.detail} />
            ))}
        </>
      );
    }

    if (activeTab === "apply") {
      return (
        <>
          <Info
            title="Problem question use"
            text="Identify the original legal right, the promise not to enforce it, reliance by the promisee, and whether it would be inequitable to resile."
            highlight
          />
          <Info title="Statutes or provisions" text="No central statutory provision identified in the uploaded material." />
        </>
      );
    }

    if (activeTab === "notes") {
      return (
        <>
          <Info
            title="Editable notes"
            text="These notes should be editable. This is the product's core long-term value."
            highlight
          />
          <textarea
            className="note-editor"
            defaultValue={`# Promissory Estoppel\n\n## Core idea\nPromissory estoppel prevents a party from going back on a clear promise where the other party has relied on it and it would be inequitable to resile.\n\n## Requirements\n- Clear and unequivocal promise\n- Reliance or alteration of position\n- Inequitable to go back\n- Usually defensive`}
          />
        </>
      );
    }

    return (
      <>
        <Info
          title="Mini IRAC question"
          text="A landlord agrees to reduce rent for six months due to the tenant's financial difficulties. After three months, the landlord demands the full arrears. Advise the tenant."
          highlight
        />
        <Info
          title="Active recall prompts"
          text="What is the difference between consideration and promissory estoppel? What are the requirements? Why did D and C Builders v Rees limit the doctrine? Is promissory estoppel a sword or shield?"
        />
      </>
    );
  };

  return (
    <div className="app-shell">
      <div className="mobile">
        <button className="logo" onClick={() => setPage("dashboard")}><LawPilotLogo variant="compact" /></button>
        <div className="workspace-actions">
          <button
            className={`theme-switch ${theme === "dark" ? "is-dark" : ""}`}
            title="Toggle theme"
            aria-label="Toggle theme"
            onClick={onToggleTheme}
          >
            <span className="switch-track" />
            <span className="switch-thumb" />
          </button>
          <button className="icon-btn" title="Open menu" aria-label="Open menu" onClick={() => setPage("dashboard")}>☰</button>
        </div>
      </div>

      <div className="app">
        <aside className="sidebar">
          <button className="logo" onClick={() => setPage("dashboard")}><LawPilotLogo variant="compact" /></button>

          <nav className="nav">
            {navItems.map((item) => (
              <button
                key={item.id}
                className={page === item.id ? "active" : ""}
                onClick={() => setPage(item.id)}
              >
                {item.label}
              </button>
            ))}
            <button className="disabled">Revision Mode <span className="pill">Soon</span></button>
          </nav>

          <div className="notice">
            <strong>Source-first system</strong>
            LawPilot should use uploaded materials first. Missing facts, quotes, or authorities should be marked clearly instead of invented.
          </div>

          <div className="sidebar-bottom-tools">
            <div className="account-menu">
              <button className="account-trigger" onClick={() => setAccountMenuOpen((v) => !v)}>
                <span>{accountName}</span>
                <span>{accountMenuOpen ? "⌃" : "⌄"}</span>
              </button>
              {accountMenuOpen && (
                <div className="account-panel">
                  <button className="account-item" onClick={() => { setAccountSection("profile"); setPage("settings"); setAccountMenuOpen(false); }}>Profile</button>
                  <button className="account-item" onClick={() => { setAccountSection("notification"); setPage("settings"); setAccountMenuOpen(false); }}>Notification</button>
                  <button className="account-item" onClick={() => { setAccountSection("settings"); setPage("settings"); setAccountMenuOpen(false); }}>Settings</button>
                  <button className="account-item" onClick={() => { setAccountSection("help"); setPage("settings"); setAccountMenuOpen(false); }}>Help</button>
                  <button className="account-item" onClick={() => { setAccountSection("billing"); setPage("settings"); setAccountMenuOpen(false); }}>Billing</button>
                  <div className="account-divider" />
                  <button className="account-item logout" onClick={onLogout || onBack}>Logout</button>
                </div>
              )}
            </div>
          </div>
        </aside>

        <main>
          <div className="main-top-tools">
            <button
              className={`theme-switch ${theme === "dark" ? "is-dark" : ""}`}
              title="Toggle theme"
              aria-label="Toggle theme"
              onClick={onToggleTheme}
            >
              <span className="switch-track" />
              <span className="switch-thumb" />
            </button>
          </div>
          {false && page === "landing" && (
            <section className="landing page active">
              <div className="wrap">
                <div className="top">
                  <button className="logo" onClick={() => setPage("dashboard")}><LawPilotLogo variant="compact" /></button>
                  <div className="actions" style={{ margin: 0 }}>
                    <button className="btn btn-secondary" onClick={() => setPage("dashboard")}>Open workspace</button>
                    <button className="btn btn-primary" onClick={() => setPage("create")}>Create module</button>
                  </div>
                </div>

                <div className="hero">
                  <div>
                    <div className="tag">AI-guided law study workspace</div>
                    <h1>Turn overwhelming law materials into weekly study progress.</h1>
                    <p>
                      LawPilot asks for your module specification first, then guides you through weekly lecture slides and
                      readings, creating editable notes, case libraries, flashcards, and exam-ready revision assets.
                    </p>
                    <div className="actions">
                      <button className="btn btn-primary" onClick={() => setPage("create")}>Set up first module</button>
                      <button className="btn btn-secondary" onClick={() => setPage("dashboard")}>View demo dashboard</button>
                    </div>
                  </div>
                  <div className="preview-card">
                    <div className="preview-inner">
                      <div style={{ display: "flex", justifyContent: "space-between", gap: 16, alignItems: "start" }}>
                        <div>
                          <div className="eyebrow">Contract Law</div>
                          <h2 style={{ margin: "6px 0 0" }}>Week 4 Study Pack</h2>
                        </div>
                        <span className="status">Generated</span>
                      </div>
                      <div className="block"><h4>Topic Overview</h4><p>Promissory estoppel, reliance, equity, and part payment of debt.</p></div>
                      <div className="block"><h4>Extracted Cases</h4><p>Hughes, High Trees, D and C Builders, Tool Metal.</p></div>
                      <div className="block"><h4>Editable Notes</h4><p>Structured notes saved into your module workspace for revision.</p></div>
                      <div className="block"><h4>Practice</h4><p>Mini IRAC question, flashcards, and essay-use prompts.</p></div>
                    </div>
                  </div>
                </div>

                <div className="feature-grid">
                  <div className="card"><div className="icon">01</div><h3>Start with the module</h3><p>Upload specification, assessment brief, outcomes, and reading list.</p></div>
                  <div className="card"><div className="icon">02</div><h3>Work week by week</h3><p>Process lecture slides and readings in manageable weekly sessions.</p></div>
                  <div className="card"><div className="icon">03</div><h3>Build a revision library</h3><p>Cases, statutes, notes, flashcards, and practice questions in one place.</p></div>
                </div>
              </div>
            </section>
          )}

          {page === "dashboard" && (
            <section className="page active">
              <div className="wrap">
                <div className="page-head">
                  <div>
                    <div className="eyebrow">Dashboard</div>
                    <h2 className="title">Your law modules</h2>
                    <p className="subtitle">Set up modules and work through materials one week at a time.</p>
                  </div>
                  <button className="btn btn-primary" onClick={() => setPage("create")}>Create module +</button>
                </div>

                <div className="module-grid">
                  {modules.map((m, i) => {
                    const progress = Math.round((m.weeksCompleted / m.weeksTotal) * 100);
                    return (
                      <button
                        key={m.id}
                        className="module-card"
                        onClick={() => {
                          setActiveModule(modules[i]);
                          setPage("module");
                        }}
                      >
                        <div style={{ display: "flex", justifyContent: "space-between" }}><div className="icon">M</div><span>&gt;</span></div>
                        <h3>{m.name}</h3>
                        <p>{m.assessment}</p>
                        <div className="progress"><div className="bar" style={{ width: `${progress}%` }} /></div>
                        <div className="mini-stats">
                          <div className="mini"><span>Weeks</span><strong>{m.weeksCompleted}/{m.weeksTotal}</strong></div>
                          <div className="mini"><span>Cases</span><strong>{m.cases}</strong></div>
                          <div className="mini"><span>Notes</span><strong>{m.notes}</strong></div>
                          <div className="mini"><span>Cards</span><strong>{m.flashcards}</strong></div>
                        </div>
                      </button>
                    );
                  })}
                </div>
              </div>
            </section>
          )}

          {page === "create" && (
            <section className="page active">
              <div className="wrap">
                <div className="page-head"><div><div className="eyebrow">Step 1</div><h2 className="title">Create your module</h2></div></div>
                <div className="split split-create">
                  <div className="card">
                    <h3>Module specification</h3>
                    <label><span className="label">Module name</span><input value={newModule.name} onChange={(e) => setNewModule({ ...newModule, name: e.target.value })} /></label>
                    <label><span className="label">University / institution</span><input value={newModule.university} onChange={(e) => setNewModule({ ...newModule, university: e.target.value })} /></label>
                    <label><span className="label">Assessment type</span><input value={newModule.assessment} onChange={(e) => setNewModule({ ...newModule, assessment: e.target.value })} /></label>
                    <div className="two">
                      <label><span className="label">Weeks</span><input type="number" value={newModule.weeks} onChange={(e) => setNewModule({ ...newModule, weeks: e.target.value })} /></label>
                      <label><span className="label">Known topics</span><input value={newModule.topics} onChange={(e) => setNewModule({ ...newModule, topics: e.target.value })} /></label>
                    </div>
                    <label><span className="label">Paste module specification</span><textarea value={newModule.spec} onChange={(e) => setNewModule({ ...newModule, spec: e.target.value })} /></label>
                    <button className="btn btn-primary" style={{ width: "100%", marginTop: 16 }} onClick={mapModule}>Map module with AI</button>
                  </div>

                  <div className="card">
                    <div style={{ display: "flex", justifyContent: "space-between" }}><h3>AI module map</h3></div>
                    {!moduleMap ? (
                      <div className="empty"><div className="empty-inner"><div className="empty-icon">Map</div><h3>No module map yet</h3></div></div>
                    ) : (
                      <>
                        <div className="block module-map-hero">
                          <div className="eyebrow">Module map</div>
                          <h2 style={{ margin: "8px 0 0" }}>{moduleMap.name}</h2>
                          <p>{moduleMap.assessment}</p>
                        </div>
                        <Info title="Assessment priorities" text="Application, case authority, statutory interpretation, and critical evaluation." highlight />
                        <div className="info">
                          <h4>Detected topics</h4>
                          <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 12 }}>
                            {moduleMap.topics.map((t) => <span key={t} className="module-topic-chip">{t}</span>)}
                          </div>
                        </div>
                        <button className="btn btn-green" style={{ width: "100%" }} onClick={createModule}>Create module workspace</button>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}

          {page === "module" && (
            <section className="page active">
              <div className="wrap">
                <div className="module-hero">
                  <div style={{ display: "flex", justifyContent: "space-between", gap: 20, alignItems: "end", flexWrap: "wrap" }}>
                    <div>
                      <div className="eyebrow" style={{ color: "#bfdbfe" }}>Module workspace</div>
                      <h2 className="title" style={{ color: "white" }}>{activeModule.name}</h2>
                      <p>{activeModule.assessment}</p>
                    </div>
                    <button className="btn btn-secondary" onClick={() => openWeek(4)}>Continue Week 4</button>
                  </div>
                </div>
                <div className="split">
                  <div className="card">
                    <h3>Weekly folders</h3>
                    <div className="week-grid">
                      {weeks.map((w) => (
                        <button key={w.week} className="week-card" onClick={() => openWeek(w.week)}>
                          <div style={{ display: "flex", justifyContent: "space-between" }}><span className="eyebrow">Week {w.week}</span><span className={`tag2 ${w.status === "Complete" ? "complete" : w.status === "In progress" ? "progressing" : "waiting"}`}>{w.status}</span></div>
                          <h3>{w.title}</h3>
                          <p>{w.topic}</p>
                        </button>
                      ))}
                    </div>
                  </div>

                  <div className="card">
                    <h3>Topic map</h3>
                    <div style={{ display: "flex", gap: 8, flexWrap: "wrap", marginTop: 16 }}>
                      {activeModule.topics.map((t) => <span key={t} className="pill">{t}</span>)}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {page === "week" && (
            <section className="page active">
              <div className="wrap">
                <div className="page-head"><div><div className="eyebrow">{activeModule.name} / Week {weekData.week}</div><h2 className="title">{weekData.title}</h2><p className="subtitle">{weekData.topic}</p></div></div>
                <div className="split">
                  <div className="card">
                    <h3>Weekly materials</h3>
                    <UploadField
                      label="Lecture slides"
                      accept=".pdf,.ppt,.pptx,.doc,.docx,.txt"
                      file={weekUploads.slides}
                      status={uploadStatus.slides}
                      onChange={(e) => setWeekUploads((prev) => ({ ...prev, slides: e.target.files?.[0] || null }))}
                    />
                    <UploadField
                      label="Reading materials"
                      accept=".pdf,.doc,.docx,.txt"
                      file={weekUploads.reading}
                      status={uploadStatus.reading}
                      onChange={(e) => setWeekUploads((prev) => ({ ...prev, reading: e.target.files?.[0] || null }))}
                    />
                    <UploadField
                      label="Seminar notes / questions"
                      accept=".pdf,.doc,.docx,.txt"
                      file={weekUploads.seminar}
                      status={uploadStatus.seminar}
                      onChange={(e) => setWeekUploads((prev) => ({ ...prev, seminar: e.target.files?.[0] || null }))}
                    />
                    <button className="btn btn-primary" style={{ width: "100%", marginTop: 16 }} onClick={handleGeneratePack} disabled={isUploading}>
                      {isUploading ? "Uploading files..." : "Generate weekly study pack"}
                    </button>
                  </div>

                  <div className="card">
                    <h3>Study pack</h3>
                    <div className="tabs">
                      {[
                        ["overview", "Overview"],
                        ["cases", "Cases"],
                        ["apply", "Apply"],
                        ["notes", "Editable Notes"],
                        ["practice", "Practice"],
                      ].map(([id, label]) => (
                        <button key={id} className={activeTab === id ? "active" : ""} onClick={() => setActiveTab(id)}>{label}</button>
                      ))}
                    </div>
                    <div className="output">{renderStudyOutput()}</div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {page === "library" && (
            <section className="page active">
              <div className="wrap">
                <div className="eyebrow">Revision library</div>
                <h2 className="title">{activeModule.name} library</h2>
                <div className="searchbar library-search">
                  <span className="search-icon">⌕</span>
                  <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search cases, notes, statutes, practice..." />
                </div>
                <div className="library-toolbar">
                  <span className="library-count">{filteredAssets.length} assets</span>
                  <div className="library-tags">
                    <span className="library-tag">Cases</span>
                    <span className="library-tag">Notes</span>
                    <span className="library-tag">Practice</span>
                    <span className="library-tag">Flashcards</span>
                  </div>
                </div>
                <div className="asset-grid library-grid">
                  {filteredAssets.map((a) => (
                    <div key={a.title} className={`card library-card type-${a.type.toLowerCase()}`}>
                      <div className="library-card-head"><div className="icon">{a.type[0]}</div><span className="pill library-pill">{a.type}</span></div>
                      <h3>{a.title}</h3>
                      <p>{a.detail}</p>
                    </div>
                  ))}
                </div>
              </div>
            </section>
          )}

          {page === "case" && (
            <section className="page active">
              <div className="wrap">
                <div className="eyebrow">Standalone tool</div>
                <h2 className="title">Case Explainer</h2>
                <div className="card"><div className="empty"><div className="empty-inner"><div className="empty-icon">Case</div><h3>Case explainer module</h3></div></div></div>
              </div>
            </section>
          )}

          {page === "chat" && (
            <section className="page active">
              <div className="wrap">
                <div className="page-head">
                  <div>
                    <div className="eyebrow">Assistant</div>
                    <h2 className="title">AI Chat</h2>
                    <p className="subtitle">Ask questions about your modules, cases, and weekly materials.</p>
                  </div>
                  <div className="chat-head-actions">
                    <button className={`btn btn-secondary voice-mode-btn ${voiceMode ? "active" : ""}`} onClick={() => setVoiceMode((v) => !v)}>
                      {voiceMode ? "Voice mode on" : "Voice mode"}
                    </button>
                  </div>
                </div>
                <div className="card chat-card">
                  <div className="chat-shell">
                    <aside className="chat-history">
                      <button className="btn btn-secondary chat-new-btn" onClick={startNewChat}>+ New chat</button>
                      <div className="chat-history-list">
                        {chatSessions.map((session) => (
                          <div key={session.id} className={`chat-history-item ${activeChat?.id === session.id ? "active" : ""}`}>
                            <button className="chat-history-main" onClick={() => setActiveChatId(session.id)}>
                              <strong>{session.title || "Untitled chat"}</strong>
                              <span>{new Date(session.updated_at || Date.now()).toLocaleDateString()}</span>
                            </button>
                            <button
                              className="chat-delete-btn"
                              title="Delete chat"
                              aria-label="Delete chat"
                              onClick={() => deleteChat(session.id)}
                            >
                              <svg viewBox="0 0 24 24" aria-hidden="true">
                                <path d="M9 3h6l1 2h4v2H4V5h4l1-2zM7 9h2v9H7V9zm4 0h2v9h-2V9zm4 0h2v9h-2V9z" />
                              </svg>
                            </button>
                          </div>
                        ))}
                      </div>
                    </aside>
                    <div className={`chat-main ${voiceMode ? "voice-ui" : ""}`}>
                      <div className="chat-list">
                        {voiceMode && (
                          <div className={`voice-status-bubble ${isListening ? "live" : ""}`}>
                            <div className="voice-orb" aria-hidden="true">
                              <span className="voice-orb-ring" />
                              <span className="voice-orb-stars" />
                            </div>
                            <strong>{isListening ? "Listening..." : "Voice mode ready"}</strong>
                          </div>
                        )}
                        {(activeChat?.messages || []).map((m, i) => (
                          <div
                            key={`${m.role}-${i}`}
                            className={`chat-msg ${m.role === "user" ? "user" : "assistant"} ${voiceMode ? "voice-bubble" : ""}`}
                          >
                            <p>{m.text}</p>
                          </div>
                        ))}
                      </div>
                      <div className="chat-input-row">
                        <input
                          value={chatInput}
                          onChange={(e) => setChatInput(e.target.value)}
                          onKeyDown={(e) => {
                            if (e.key === "Enter") sendChat();
                          }}
                          placeholder="Ask LawPilot AI..."
                          disabled={isSending}
                        />
                        {voiceMode && (
                          <button
                            className={`btn btn-secondary voice-mic-btn ${isListening ? "live" : ""}`}
                            onClick={toggleVoiceInput}
                            disabled={!voiceSupported}
                            title={voiceSupported ? "Use microphone" : "Voice unavailable"}
                          >
                            {isListening ? "Listening..." : "Mic"}
                          </button>
                        )}
                        <button className="btn btn-primary" onClick={sendChat} disabled={isSending}>
                          {isSending ? "Sending..." : "Send"}
                        </button>
                      </div>
                      {chatError ? <p className="chat-error">{chatError}</p> : null}
                    </div>
                  </div>
                </div>
              </div>
            </section>
          )}

          {page === "settings" && (
            <section className="page active">
              <div className="wrap">
                <div className="page-head">
                  <div>
                    <div className="eyebrow">Workspace</div>
                    <h2 className="title">Settings</h2>
                    <p className="subtitle">Manage account, appearance, and AI behavior.</p>
                  </div>
                </div>

                <div className="tabs settings-tabs">
                  <button className={accountSection === "profile" ? "active" : ""} onClick={() => setAccountSection("profile")}>Profile</button>
                  <button className={accountSection === "notification" ? "active" : ""} onClick={() => setAccountSection("notification")}>Notification</button>
                  <button className={accountSection === "settings" ? "active" : ""} onClick={() => setAccountSection("settings")}>Settings</button>
                  <button className={accountSection === "help" ? "active" : ""} onClick={() => setAccountSection("help")}>Help</button>
                  <button className={accountSection === "billing" ? "active" : ""} onClick={() => setAccountSection("billing")}>Billing</button>
                </div>

                <div className="split">
                  <div className="card">
                    {accountSection === "profile" && (
                      <>
                        <h3>Profile</h3>
                        <label>
                          <span className="label">Display name</span>
                          <input
                            value={settingsState.displayName}
                            onChange={(e) => setSettingsState((s) => ({ ...s, displayName: e.target.value }))}
                          />
                        </label>
                        <label>
                          <span className="label">Email</span>
                          <input
                            type="email"
                            value={settingsState.email}
                            onChange={(e) => setSettingsState((s) => ({ ...s, email: e.target.value }))}
                          />
                        </label>
                      </>
                    )}

                    {accountSection === "notification" && (
                      <>
                        <h3>Notifications</h3>
                        <p className="subtitle">Control what updates you receive.</p>
                        <div className="settings-toggles">
                          <button
                            className={`settings-toggle ${settingsState.notifications ? "on" : ""}`}
                            onClick={() => setSettingsState((s) => ({ ...s, notifications: !s.notifications }))}
                          >
                            <span>Product updates</span>
                            <span>{settingsState.notifications ? "On" : "Off"}</span>
                          </button>
                          <button className="settings-toggle on">
                            <span>Weekly progress summary</span>
                            <span>On</span>
                          </button>
                        </div>
                      </>
                    )}

                    {accountSection === "help" && (
                      <>
                        <h3>Help</h3>
                        <p className="subtitle">Need support? Reach the team quickly.</p>
                        <div className="settings-toggles">
                          <button className="settings-toggle"><span>Email support</span><span>support@lawpilot.ai</span></button>
                          <button className="settings-toggle"><span>Knowledge base</span><span>Open</span></button>
                          <button className="settings-toggle"><span>Report bug</span><span>Submit</span></button>
                        </div>
                      </>
                    )}

                    {accountSection === "settings" && (
                      <>
                        <h3>Workspace settings</h3>
                        <p className="subtitle">Control core app behavior and your default experience.</p>
                        <div className="settings-toggles">
                          <button className="settings-toggle" onClick={onToggleTheme}>
                            <span>Theme</span>
                            <span>{theme === "dark" ? "Dark" : "Light"}</span>
                          </button>
                          <button
                            className={`settings-toggle ${settingsState.conciseMode ? "on" : ""}`}
                            onClick={() => setSettingsState((s) => ({ ...s, conciseMode: !s.conciseMode }))}
                          >
                            <span>Concise response mode</span>
                            <span>{settingsState.conciseMode ? "On" : "Off"}</span>
                          </button>
                          <button className="settings-toggle on">
                            <span>Autosave notes</span>
                            <span>On</span>
                          </button>
                        </div>
                      </>
                    )}

                    {accountSection === "billing" && (
                      <>
                        <h3>Billing and payments</h3>
                        <p className="subtitle">International payments setup for your Pro plan.</p>
                        <label>
                          <span className="label">Payment provider</span>
                          <select
                            value={settingsState.paymentProvider}
                            onChange={(e) => setSettingsState((s) => ({ ...s, paymentProvider: e.target.value }))}
                          >
                            <option value="stripe">Stripe (Recommended)</option>
                          </select>
                        </label>
                        <label>
                          <span className="label">Mode</span>
                          <select
                            value={settingsState.paymentMode}
                            onChange={(e) => setSettingsState((s) => ({ ...s, paymentMode: e.target.value }))}
                          >
                            <option value="sandbox">Sandbox / Test (Recommended)</option>
                            <option value="live">Live</option>
                          </select>
                        </label>
                        <div className="two">
                          <label>
                            <span className="label">Billing country</span>
                            <select
                              value={settingsState.billingCountry}
                              onChange={(e) => setSettingsState((s) => ({ ...s, billingCountry: e.target.value }))}
                            >
                              <option value="GB">United Kingdom</option>
                              <option value="US">United States</option>
                              <option value="CA">Canada</option>
                              <option value="AU">Australia</option>
                              <option value="AE">UAE</option>
                            </select>
                          </label>
                          <label>
                            <span className="label">Currency</span>
                            <select
                              value={settingsState.billingCurrency}
                              onChange={(e) => setSettingsState((s) => ({ ...s, billingCurrency: e.target.value }))}
                            >
                              <option value="GBP">GBP (£)</option>
                              <option value="USD">USD ($)</option>
                              <option value="EUR">EUR (€)</option>
                            </select>
                          </label>
                        </div>
                        <label>
                          <span className="label">Pro price (monthly)</span>
                          <input
                            type="number"
                            min="1"
                            value={settingsState.proAmount}
                            onChange={(e) => setSettingsState((s) => ({ ...s, proAmount: Number(e.target.value || 10) }))}
                          />
                        </label>
                        <div className="actions" style={{ marginTop: 16 }}>
                          <button className="btn btn-primary" onClick={startBillingCheckout} disabled={billingLoading}>
                            {billingLoading ? "Creating checkout..." : "Start international checkout"}
                          </button>
                        </div>
                        <p className="subtitle" style={{ marginTop: 10 }}>
                          Current mode: <strong>{settingsState.paymentMode === "sandbox" ? "Sandbox/Test" : "Live"}</strong>
                        </p>
                        {billingMessage ? <p className="subtitle" style={{ marginTop: 10 }}>{billingMessage}</p> : null}
                      </>
                    )}
                  </div>

                  <div className="card">
                    {(accountSection === "settings" || accountSection === "profile") && (
                      <>
                        {accountSection === "profile" ? (
                          <>
                            <h3>Profile preferences</h3>
                            <p className="subtitle">This information appears across your workspace.</p>
                            <div className="settings-toggles">
                              <button className="settings-toggle on">
                                <span>Account type</span>
                                <span>Pro</span>
                              </button>
                              <button className="settings-toggle on">
                                <span>Plan billing</span>
                                <span>£10 / month</span>
                              </button>
                            </div>
                            <div className="actions" style={{ marginTop: 16 }}>
                              <button className="btn btn-primary">Save profile</button>
                            </div>
                          </>
                        ) : (
                          <>
                            <h3>AI defaults</h3>
                            <label>
                              <span className="label">Default AI model</span>
                              <select
                                value={settingsState.aiModel}
                                onChange={(e) => setSettingsState((s) => ({ ...s, aiModel: e.target.value }))}
                              >
                                <option value="openai/gpt-4o-mini">openai/gpt-4o-mini</option>
                                <option value="openai/gpt-4.1-mini">openai/gpt-4.1-mini</option>
                                <option value="anthropic/claude-3.5-sonnet">anthropic/claude-3.5-sonnet</option>
                              </select>
                            </label>
                            <div className="actions" style={{ marginTop: 16 }}>
                              <button className="btn btn-primary">Save settings</button>
                              <button className="btn btn-secondary" onClick={onLogout || onBack}>Logout</button>
                            </div>
                          </>
                        )}
                      </>
                    )}

                    {accountSection === "notification" && (
                      <>
                        <h3>Delivery Channels</h3>
                        <div className="settings-toggles">
                          <button className="settings-toggle on"><span>Email</span><span>Enabled</span></button>
                          <button className="settings-toggle"><span>In-app alerts</span><span>Enabled</span></button>
                          <button className="settings-toggle"><span>SMS</span><span>Disabled</span></button>
                        </div>
                      </>
                    )}

                    {accountSection === "help" && (
                      <>
                        <h3>Account Actions</h3>
                        <div className="actions" style={{ marginTop: 16 }}>
                          <button className="btn btn-secondary" onClick={onLogout || onBack}>Logout</button>
                        </div>
                      </>
                    )}

                    {accountSection === "billing" && (
                      <>
                        <h3>Current plan</h3>
                        <div className="settings-toggles">
                          <button className="settings-toggle on">
                            <span>Plan</span>
                            <span>Pro</span>
                          </button>
                          <button className="settings-toggle on">
                            <span>Amount</span>
                            <span>
                              {settingsState.billingCurrency} {settingsState.proAmount}/mo
                            </span>
                          </button>
                          <button className="settings-toggle on">
                            <span>Tax/VAT handling</span>
                            <span>Provider managed</span>
                          </button>
                          <button className={`settings-toggle ${settingsState.paymentMode === "sandbox" ? "on" : ""}`}>
                            <span>Checkout mode</span>
                            <span>{settingsState.paymentMode === "sandbox" ? "Sandbox" : "Live"}</span>
                          </button>
                        </div>
                      </>
                    )}
                  </div>
                </div>
              </div>
            </section>
          )}
        </main>
      </div>
    </div>
  );
}




