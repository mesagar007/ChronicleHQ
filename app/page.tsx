"use client";

import { useMachine } from "@xstate/react";
import { editorMachine, WritingStyle } from "../machines/editorMachine";
import ProseMirrorEditor, { EditorAPI } from "../components/ProseMirrorEditor";
import { useEffect, useState, useRef } from "react";
import {
  Sparkles,
  Clipboard,
  MessageCircle,
  Sun,
  Moon,
  Maximize2,
  ChevronLeft,
  ChevronRight,
  Trash2,
  Zap,
  Check,
} from "lucide-react";

export default function Home() {
  const [state, send] = useMachine(editorMachine);
  const [editorApi, setEditorApi] = useState<EditorAPI | null>(null);
  const editorApiRef = useRef<EditorAPI | null>(null);
  const onReadyCalledRef = useRef(false);

  const isGenerating = state.matches("generating");
  const currentStyle = state.context.writingStyle;
  const history = state.context.history ?? [];

  const [leftOpen, setLeftOpen] = useState(true);
  const [rightOpen, setRightOpen] = useState(true);
  const [currentTheme, setCurrentTheme] = useState("theme-dark");

  const [isTyping, setIsTyping] = useState(false);
  const [typingText, setTypingText] = useState("");
  const [typingIndex, setTypingIndex] = useState(0);

  const themes = [
    { id: "theme-dark", label: "Dark", icon: <Moon size={16} /> },
    { id: "theme-light", label: "Light", icon: <Sun size={16} /> },
    { id: "theme-glass", label: "Glass", icon: <Maximize2 size={16} /> },
    { id: "theme-neon", label: "Neon", icon: <Zap size={16} /> },
  ];

  const STYLE_OPTIONS: { id: WritingStyle; label: string; icon: JSX.Element }[] = [
    { id: "creative", label: "Creative", icon: <Sparkles size={18} /> },
    { id: "formal", label: "Formal", icon: <Clipboard size={18} /> },
    { id: "casual", label: "Casual", icon: <MessageCircle size={18} /> },
  ];

  // Theme effect - fixed to avoid infinite loop
  useEffect(() => {
    const root = document.documentElement;
    const themeIds = ["theme-dark", "theme-light", "theme-glass", "theme-neon"];
    themeIds.forEach(t => root.classList.remove(t));
    root.classList.add(currentTheme);
  }, [currentTheme]);

  // Store editorApi in ref to avoid dependency issues
  //whether our editor is ready or not ->prevents rerendering
  const handleEditorReady = useRef((api: EditorAPI) => {
    if (onReadyCalledRef.current) return;
    onReadyCalledRef.current = true;
    
    setEditorApi(api);
    editorApiRef.current = api;
  }).current;

  // Start typing animation when AI generates text
  useEffect(() => {
    if (!state.matches("success")) return;
    const cont = state.context.continuation;
    if (!cont || !editorApiRef.current) return;

    setIsTyping(true);
    setTypingText(" " + cont);
    setTypingIndex(0);
  }, [state.value, state.context.continuation]);

  // Typing animation effect
  useEffect(() => {
    if (!isTyping || !editorApiRef.current || typingIndex >= typingText.length) {
      if (isTyping && typingIndex >= typingText.length) {
        setIsTyping(false);
      }
      return;
    }

    const timer = setTimeout(() => {
      const char = typingText[typingIndex];
      if (editorApiRef.current) {
        editorApiRef.current.insertTextAtSelection(char);
      }
      setTypingIndex(prev => prev + 1);
    }, 30);

    return () => clearTimeout(timer);
  }, [isTyping, typingIndex, typingText]);

  // Actions
  const handleContinue = () => {
    if (!editorApi || isTyping) return;
    const text = editorApi.getText();
    if (!text.trim()) return;
    send({ type: "START", inputText: text });
  };

  const handleClear = () => {
    if (!confirm("Clear all content ?")) return;
    
    send({ type: "RESET" });
    
    if (editorApi) {
      const view = (editorApi as any).view;
      if (view) {
        // Delete all content instead of replacing with empty text
        const tr = view.state.tr.delete(0, view.state.doc.content.size);
        view.dispatch(tr);
      }
    }
    
    setIsTyping(false);
    setTypingText("");
    setTypingIndex(0);
  };

  const handleHistoryClick = (item: typeof history[0]) => {
    if (!editorApi || isTyping) return;
    
    // Show the full text: original input + continuation
    const fullText = item.inputText + " " + item.continuation;
    
    const view = (editorApi as any).view;
    if (view) {
      const tr = view.state.tr.replaceWith(
        0,
        view.state.doc.content.size,
        view.state.schema.text(fullText)
      );
      view.dispatch(tr);
    }
  };

  return (
    <div className="app-container">
      <style>{`
        * { box-sizing: border-box; margin: 0; padding: 0 }
        html, body, #__next { height: 100%; width: 100%; overflow: hidden }
        body {
          font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, "Inter", sans-serif;
          transition: background 0.3s ease, color 0.3s ease;
          background: var(--bg-primary);
          color: var(--text-primary);
          -webkit-font-smoothing: antialiased;
        }

        /* Dark Theme */
        :root, .theme-dark {
          --bg-primary: #0a0b0e;
          --bg-secondary: #12141a;
          --bg-tertiary: #1a1d26;
          --text-primary: #f5f7fa;
          --text-secondary: #b4bcd0;
          --text-tertiary: #7e8ba3;
          --accent-primary: #ff6b35;
          --accent-hover: #ff8c42;
          --border-color: rgba(255, 255, 255, 0.08);
          --border-hover: rgba(255, 255, 255, 0.15);
          --shadow: 0 8px 24px rgba(0, 0, 0, 0.3);
        }

        .theme-light {
          --bg-primary: #ffffff;
          --bg-secondary: #f8f9fb;
          --bg-tertiary: #eef1f6;
          --text-primary: #1a1d26;
          --text-secondary: #4a5568;
          --text-tertiary: #718096;
          --accent-primary: #ff5722;
          --accent-hover: #ff6f42;
          --border-color: rgba(0, 0, 0, 0.08);
          --border-hover: rgba(0, 0, 0, 0.15);
          --shadow: 0 8px 24px rgba(0, 0, 0, 0.08);
        }

        .theme-glass {
          --bg-primary: #0f1117;
          --bg-secondary: rgba(24, 28, 38, 0.6);
          --bg-tertiary: rgba(31, 37, 50, 0.7);
          --text-primary: #ffffff;
          --text-secondary: #d1d5db;
          --text-tertiary: #9ca3af;
          --accent-primary: #fbbf24;
          --accent-hover: #fcd34d;
          --border-color: rgba(255, 255, 255, 0.1);
          --border-hover: rgba(255, 255, 255, 0.2);
          --shadow: 0 8px 32px rgba(0, 0, 0, 0.4);
        }
        .theme-glass .panel {
          backdrop-filter: blur(20px);
          -webkit-backdrop-filter: blur(20px);
        }

        .theme-neon {
          --bg-primary: #0d0015;
          --bg-secondary: rgba(26, 0, 40, 0.6);
          --bg-tertiary: rgba(45, 0, 61, 0.7);
          --text-primary: #ffffff;
          --text-secondary: #e9d5ff;
          --text-tertiary: #c084fc;
          --accent-primary: #d946ef;
          --accent-hover: #e879f9;
          --border-color: rgba(255, 0, 255, 0.2);
          --border-hover: rgba(255, 0, 255, 0.4);
          --shadow: 0 8px 32px rgba(217, 70, 239, 0.3);
        }

        ::-webkit-scrollbar { width: 8px; height: 8px }
        ::-webkit-scrollbar-track { background: transparent }
        ::-webkit-scrollbar-thumb { background: var(--border-color); border-radius: 4px }
        ::-webkit-scrollbar-thumb:hover { background: var(--border-hover) }

        .app-container {
          display: flex;
          flex-direction: column;
          height: 100vh;
          width: 100%;
        }

        .navbar {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 20px 32px;
          background: var(--bg-secondary);
          border-bottom: 1px solid var(--border-color);
          z-index: 100;
        }

        .navbar-left {
          display: flex;
          align-items: center;
          gap: 16px;
        }

        .app-title {
          display: flex;
          align-items: center;
          gap: 10px;
          font-size: 20px;
          font-weight: 700;
          letter-spacing: -0.5px;
        }

        .theme-selector {
          display: flex;
          gap: 6px;
          background: var(--bg-tertiary);
          padding: 4px;
          border-radius: 10px;
          border: 1px solid var(--border-color);
        }

        .theme-btn {
          display: flex;
          align-items: center;
          gap: 6px;
          padding: 8px 14px;
          background: transparent;
          border: none;
          border-radius: 8px;
          color: var(--text-secondary);
          cursor: pointer;
          font-size: 13px;
          font-weight: 600;
          transition: all 0.2s ease;
        }

        .theme-btn:hover {
          background: rgba(255, 255, 255, 0.05);
          color: var(--text-primary);
        }

        .theme-btn.active {
          background: var(--accent-primary);
          color: white;
        }

        .main-content {
          display: flex;
          flex: 1;
          overflow: hidden;
          padding: 20px;
          gap: 20px;
          max-width: 1800px;
          margin: 0 auto;
          width: 100%;
        }

        .panel {
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: 16px;
          display: flex;
          flex-direction: column;
          overflow: hidden;
          box-shadow: var(--shadow);
          transition: all 0.3s ease;
        }

        .side-panel {
          width: 300px;
        }

        .side-panel.collapsed {
          width: 0;
          opacity: 0;
          pointer-events: none;
          margin: 0;
          border: none;
        }

        .panel-header {
          display: flex;
          justify-content: space-between;
          align-items: center;
          padding: 24px;
          border-bottom: 1px solid var(--border-color);
        }

        .panel-header h3 {
          font-size: 14px;
          font-weight: 700;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          color: var(--text-primary);
        }

        .panel-body {
          flex: 1;
          overflow-y: auto;
          padding: 24px;
        }

        .style-option {
          display: flex;
          align-items: center;
          gap: 14px;
          padding: 16px;
          margin-bottom: 10px;
          background: transparent;
          border: 2px solid var(--border-color);
          border-radius: 12px;
          cursor: pointer;
          transition: all 0.2s ease;
          width: 100%;
          text-align: left;
          color: var(--text-primary);
          font-size: 15px;
          font-weight: 600;
          position: relative;
        }

        .style-option:hover:not(:disabled) {
          border-color: var(--border-hover);
          background: rgba(255, 255, 255, 0.02);
          transform: translateY(-2px);
        }

        .style-option.active {
          border-color: var(--accent-primary);
          background: rgba(255, 107, 53, 0.1);
        }

        .style-option.active::before {
          content: '';
          position: absolute;
          top: 0;
          left: 0;
          width: 4px;
          height: 100%;
          background: var(--accent-primary);
          border-radius: 12px 0 0 12px;
        }

        .style-option:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .style-icon {
          color: var(--accent-primary);
          flex-shrink: 0;
        }

        .editor-container {
          flex: 1;
          min-width: 0;
        }

        .editor-surface {
          padding: 40px;
          height: 100%;
          overflow-y: auto;
        }

        .editor-surface.typing-block {
          pointer-events: none;
          opacity: 0.9;
        }

        .ProseMirror {
          outline: none;
          min-height: 100%;
          font-size: 16px;
          line-height: 1.8;
          color: var(--text-primary);
        }

        .ProseMirror p {
          margin: 0 0 1rem 0;
        }

        .ProseMirror:focus {
          outline: none;
        }

        .history-item {
          padding: 16px;
          margin-bottom: 12px;
          background: var(--bg-tertiary);
          border: 1px solid var(--border-color);
          border-radius: 10px;
          cursor: pointer;
          transition: all 0.2s ease;
        }

        .history-item:hover {
          border-color: var(--accent-primary);
          background: rgba(255, 107, 53, 0.1);
          transform: translateX(-2px);
        }

        .history-time {
          font-size: 11px;
          color: var(--text-tertiary);
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
          margin-bottom: 8px;
        }

        .history-text {
          font-size: 13px;
          color: var(--text-secondary);
          line-height: 1.5;
        }

        .history-empty {
          text-align: center;
          padding: 48px 20px;
          color: var(--text-tertiary);
          font-size: 14px;
        }

        .toggle-btn {
          background: var(--bg-tertiary);
          border: 1px solid var(--border-color);
          border-radius: 10px;
          padding: 10px;
          cursor: pointer;
          display: flex;
          align-items: center;
          justify-content: center;
          color: var(--text-secondary);
          transition: all 0.2s ease;
          flex-shrink: 0;
        }

        .toggle-btn:hover {
          background: var(--accent-primary);
          color: white;
          border-color: var(--accent-primary);
        }

        .floating-actions {
          position: fixed;
          bottom: 32px;
          left: 50%;
          transform: translateX(-50%);
          display: flex;
          gap: 12px;
          align-items: center;
          padding: 12px 20px;
          background: var(--bg-secondary);
          border: 1px solid var(--border-color);
          border-radius: 999px;
          box-shadow: var(--shadow);
          backdrop-filter: blur(20px);
          z-index: 90;
        }

        .btn {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 12px 20px;
          border: none;
          border-radius: 999px;
          font-size: 14px;
          font-weight: 600;
          cursor: pointer;
          transition: all 0.2s ease;
          white-space: nowrap;
        }

        .btn-primary {
          background: var(--accent-primary);
          color: white;
          box-shadow: 0 4px 16px rgba(255, 107, 53, 0.3);
        }

        .btn-primary:hover:not(:disabled) {
          background: var(--accent-hover);
          transform: translateY(-2px);
          box-shadow: 0 6px 20px rgba(255, 107, 53, 0.4);
        }

        .btn-secondary {
          background: transparent;
          color: var(--text-secondary);
          border: 1px solid var(--border-color);
        }

        .btn-secondary:hover:not(:disabled) {
          background: rgba(255, 255, 255, 0.05);
          color: var(--text-primary);
          border-color: var(--border-hover);
        }

        .btn:disabled {
          opacity: 0.5;
          cursor: not-allowed;
        }

        .divider {
          width: 1px;
          height: 32px;
          background: var(--border-color);
        }

        .stat {
          display: flex;
          align-items: center;
          gap: 8px;
          padding: 0 8px;
        }

        .stat-label {
          font-size: 12px;
          color: var(--text-tertiary);
          font-weight: 600;
          text-transform: uppercase;
          letter-spacing: 0.5px;
        }

        .stat-value {
          font-size: 16px;
          font-weight: 700;
          color: var(--accent-primary);
        }

        .generating-indicator {
          display: inline-flex;
          align-items: center;
          gap: 8px;
          animation: pulse 1.5s ease-in-out infinite;
        }

        @keyframes pulse {
          0%, 100% { opacity: 1 }
          50% { opacity: 0.6 }
        }

        @media (max-width: 1024px) {
          .side-panel { width: 260px }
          .main-content { padding: 16px; gap: 16px }
        }
      `}</style>

      <nav className="navbar">
        <div className="navbar-left">
          <div className="app-title">
            <Sparkles size={24} color="var(--accent-primary)" />
            AI Writing Studio
          </div>
        </div>

        <div className="theme-selector">
          {themes.map((theme) => (
            <button
              key={theme.id}
              onClick={() => setCurrentTheme(theme.id)}
              className={`theme-btn ${currentTheme === theme.id ? "active" : ""}`}
            >
              {theme.icon}
              <span>{theme.label}</span>
            </button>
          ))}
        </div>
      </nav>

      <div className="main-content">
        {!leftOpen && (
          <button className="toggle-btn" onClick={() => setLeftOpen(true)}>
            <ChevronRight size={20} />
          </button>
        )}

        <aside className={`panel side-panel ${!leftOpen ? "collapsed" : ""}`}>
          <div className="panel-header">
            <h3>Style</h3>
            <button className="toggle-btn" onClick={() => setLeftOpen(false)}>
              <ChevronLeft size={20} />
            </button>
          </div>

          <div className="panel-body">
            {STYLE_OPTIONS.map((style) => (
              <button
                key={style.id}
                onClick={() => send({ type: "SET_STYLE", style: style.id })}
                disabled={isGenerating || isTyping}
                className={`style-option ${currentStyle === style.id ? "active" : ""}`}
              >
                <div className="style-icon">{style.icon}</div>
                <div>{style.label}</div>
                {currentStyle === style.id && <Check size={18} color="var(--accent-primary)" />}
              </button>
            ))}
          </div>
        </aside>


        <main className="panel editor-container">
          <div className={`editor-surface ${isTyping ? "typing-block" : ""}`}>
            <ProseMirrorEditor onReady={handleEditorReady} />
          </div>
        </main>

        <aside className={`panel side-panel ${!rightOpen ? "collapsed" : ""}`}>
          <div className="panel-header">
            <h3>History</h3>
            <button className="toggle-btn" onClick={() => setRightOpen(false)}>
              <ChevronRight size={20} />
            </button>
          </div>

          <div className="panel-body">
            {history.length === 0 ? (
              <div className="history-empty">No generations yet.</div>
            ) : (
              history.map((item) => (
                <div
                  key={item.timestamp}
                  className="history-item"
                  onClick={() => handleHistoryClick(item)}
                >
                  <div className="history-time">
                    {new Date(item.timestamp).toLocaleTimeString()} • {item.style}
                  </div>
                  <div className="history-text">
                    <strong>Input:</strong> {item.inputText.substring(0, 50)}...
                    <br />
                    <strong>AI:</strong> {item.continuation}
                  </div>
                </div>
              ))
            )}
          </div>
        </aside>

        {!rightOpen && (
          <button className="toggle-btn" onClick={() => setRightOpen(true)}>
            <ChevronLeft size={20} />
          </button>
        )}
      </div>

      <div className="floating-actions">
        <button
          className="btn btn-primary"
          onClick={handleContinue}
          disabled={isGenerating || isTyping}
        >
          {isGenerating || isTyping ? (
            <div className="generating-indicator">
              <Sparkles size={16} />
              {isTyping ? "Typing..." : "Generating..."}
            </div>
          ) : (
            <>
              <Sparkles size={16} />
              Continue Writing
            </>
          )}
        </button>

        <button
          className="btn btn-secondary"
          onClick={handleClear}
          disabled={isGenerating || isTyping}
        >
          <Trash2 size={16} />
          Clear
        </button>

        <div className="divider" />
        
        <div className="stat">
          <span className="stat-label">Total</span>
          <span className="stat-value">{history.length}</span>
        </div>
      </div>
    </div>
  );
}