import React, { useState } from "react";
import "./LawPilotLogo.css";

function ShieldMark({ className = "" }) {
  return (
    <svg className={`lp-mark ${className}`} viewBox="0 0 120 120" aria-hidden="true">
      <defs>
        <linearGradient id="lp-grad" x1="0" y1="0" x2="1" y2="1">
          <stop offset="0%" stopColor="#031b56" />
          <stop offset="100%" stopColor="#1e6fff" />
        </linearGradient>
      </defs>
      <path d="M60 6c15 16 36 23 54 24v41c0 26-17 38-54 49C23 109 6 97 6 71V30C24 29 45 22 60 6z" fill="url(#lp-grad)" />
      <path d="M60 17c13 12 30 18 46 19v33c0 20-13 30-46 41C27 99 14 89 14 69V36c16-1 33-7 46-19z" fill="none" stroke="#d9e8ff" strokeWidth="4" />
      <rect x="40" y="50" width="8" height="30" rx="3" fill="#fff" />
      <rect x="56" y="50" width="8" height="30" rx="3" fill="#fff" />
      <rect x="72" y="50" width="8" height="30" rx="3" fill="#fff" />
      <path d="M34 45l26-15 26 15H34z" fill="#fff" />
      <rect x="34" y="44" width="52" height="4" fill="#fff" />
      <rect x="36" y="82" width="48" height="4" fill="#fff" />
      <rect x="45" y="90" width="30" height="4" rx="2" fill="#fff" />
      <rect x="48" y="70" width="26" height="8" rx="3" transform="rotate(40 61 74)" fill="#fff" />
      <rect x="67" y="77" width="18" height="6" rx="3" transform="rotate(40 76 80)" fill="#fff" />
    </svg>
  );
}

export default function LawPilotLogo({ variant = "full" }) {
  // Side-by-side lockup assets: shield + wordmark.
  const logoSrc = "/lawpilot-logo-transparent.png";
  const shieldSrc = "/lawpilot-shield.png";
  const wordSrc = "/lawpilot-wordmark.png";
  const [imgError, setImgError] = useState(false);

  if ((variant === "full" || variant === "compact") && !imgError) {
    return (
      <div className={`lp-lockup ${variant === "compact" ? "compact" : ""}`}>
        <img className="lp-shield-image" src={shieldSrc} alt="LawPilot shield logo" onError={() => setImgError(true)} />
        <img className="lp-wordmark-image" src={wordSrc} alt="LawPilot AI wordmark" onError={() => setImgError(true)} />
      </div>
    );
  }

  if (variant === "mark") {
    if (imgError) return <ShieldMark />;
    return (
      <img
        className="lp-mark-image"
        src={logoSrc}
        alt="LawPilot AI logo"
        onError={() => setImgError(true)}
      />
    );
  }

  if (variant === "compact") {
    return (
      <div className="lp-logo compact">
        <ShieldMark className="small" />
        <span>LawPilot AI</span>
      </div>
    );
  }

  return (
    <div className="lp-logo full">
      {!imgError ? (
        <img className="lp-mark-image" src={logoSrc} alt="LawPilot AI logo" onError={() => setImgError(true)} />
      ) : (
        <ShieldMark />
      )}
      <div className="lp-word">
        <strong>LawPilot AI</strong>
        <small>Legal Law AI Company</small>
      </div>
    </div>
  );
}
