"use client";

import * as React from "react";
import { Save } from "lucide-react";

interface VoiceStudioViewProps {
  profileMarkdown: string;
  customGuidance: string;
  isVoiceDirty: boolean;
  isSavingVoice: boolean;
  voiceRuleLines: number;
  onChangeMarkdown: (value: string) => void;
  onChangeGuidance: (value: string) => void;
  onSave: () => void;
}

const STARTER_TEMPLATE = `# Tone and rhythm
- Direct, conversational, and concise
- Lead with a concrete observation or experience

# Never use
- "Spot on!", "Great post!", "Game changer", or em dashes`;

export function VoiceStudioView({
  profileMarkdown,
  customGuidance,
  isVoiceDirty,
  isSavingVoice,
  voiceRuleLines,
  onChangeMarkdown,
  onChangeGuidance,
  onSave,
}: VoiceStudioViewProps) {
  return (
    <>
      <div className="studio-page-head">
        <div>
          <h1>Voice Studio</h1>
          <p>
            Review and edit the Markdown voice rules OneReply uses whenever it
            drafts a reply for you.
          </p>
        </div>
        <div className="studio-head-actions">
          {isVoiceDirty ? (
            <span className="st-pill warn">Unsaved changes</span>
          ) : voiceRuleLines > 0 ? (
            <span className="st-pill good">{voiceRuleLines} rule lines</span>
          ) : null}
          <button
            type="button"
            className="st-btn primary"
            disabled={isSavingVoice}
            onClick={onSave}
          >
            <Save size={15} aria-hidden />
            {isSavingVoice ? "Saving…" : "Save voice profile"}
          </button>
        </div>
      </div>

      {isVoiceDirty ? (
        <div className="st-save-bar" role="status">
          <span>You have unsaved edits to your voice profile.</span>
          <button
            type="button"
            className="st-btn primary sm"
            disabled={isSavingVoice}
            onClick={onSave}
          >
            {isSavingVoice ? "Saving…" : "Save now"}
          </button>
        </div>
      ) : null}

      <div className="st-voice-grid">
        <div className="st-panel" style={{ display: "flex", flexDirection: "column", gap: 20 }}>
          <div>
            <div className="st-field-label">
              <label htmlFor="voice-markdown">Voice profile (Markdown)</label>
              <div style={{ display: "flex", alignItems: "center", gap: 10 }}>
                {!profileMarkdown.trim() ? (
                  <button
                    type="button"
                    className="st-btn secondary sm"
                    onClick={() => onChangeMarkdown(STARTER_TEMPLATE)}
                  >
                    Insert starter template
                  </button>
                ) : null}
                <span>{profileMarkdown.length.toLocaleString()} chars</span>
              </div>
            </div>
            <textarea
              id="voice-markdown"
              className="st-textarea mono"
              rows={13}
              value={profileMarkdown}
              onChange={(e) => onChangeMarkdown(e.target.value)}
              placeholder={STARTER_TEMPLATE}
            />
          </div>

          <div>
            <div className="st-field-label">
              <label htmlFor="custom-guidance">Extra context (optional)</label>
              <span>{customGuidance.length.toLocaleString()} chars</span>
            </div>
            <textarea
              id="custom-guidance"
              className="st-textarea"
              rows={3}
              value={customGuidance}
              onChange={(e) => onChangeGuidance(e.target.value)}
              placeholder="What you are building right now, topics you care about, or terms you prefer…"
            />
          </div>
        </div>

        <aside className="st-panel parchment" aria-labelledby="voice-guide-heading">
          <div className="st-panel-head" style={{ marginBottom: 8 }}>
            <div>
              <h2 id="voice-guide-heading">Capture from your X profile</h2>
              <p>Let OneReply analyze your real posts instead of writing rules from scratch.</p>
            </div>
          </div>

          <ol className="st-step-list">
            <li>
              <span className="st-step-num">01</span>
              <span>Open the Chrome side panel while viewing your own X profile.</span>
            </li>
            <li>
              <span className="st-step-num">02</span>
              <span>
                In <strong>Voice</strong>, scan up to 100 of your replies on X.
              </span>
            </li>
            <li>
              <span className="st-step-num">03</span>
              <span>
                Generate your profile, then tweak or trim any line right here.
              </span>
            </li>
          </ol>

          <p
            style={{
              margin: "18px 0 0",
              paddingTop: 14,
              borderTop: "1px solid var(--studio-parchment-rule)",
              fontSize: 12.5,
              color: "#575040",
            }}
          >
            Saving here syncs your updated rules straight to the Chrome side
            panel.
          </p>
        </aside>
      </div>
    </>
  );
}
