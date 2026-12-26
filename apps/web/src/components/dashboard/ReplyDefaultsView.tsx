"use client";

import * as React from "react";
import { Save } from "lucide-react";

type Approach = "auto" | "value_first" | "contrarian" | "question";

interface ReplyDefaultsViewProps {
  mode: string;
  tone: string;
  length: string;
  style: string;
  approach: Approach;
  useMyVoice: boolean;
  humanTone: boolean;
  allowEmoji: boolean;
  softPitch: boolean;
  contextAware: boolean;
  algoMode: boolean;
  autoStart: boolean;
  isDialsDirty: boolean;
  isSavingPrefs: boolean;
  onModeChange: (v: string) => void;
  onToneChange: (v: string) => void;
  onLengthChange: (v: string) => void;
  onStyleChange: (v: string) => void;
  onApproachChange: (v: Approach) => void;
  onUseMyVoiceChange: (v: boolean) => void;
  onHumanToneChange: (v: boolean) => void;
  onAllowEmojiChange: (v: boolean) => void;
  onSoftPitchChange: (v: boolean) => void;
  onContextAwareChange: (v: boolean) => void;
  onAlgoModeChange: (v: boolean) => void;
  onAutoStartChange: (v: boolean) => void;
  onSave: () => void;
}

function Segmented<T extends string>({
  label,
  value,
  options,
  onChange,
}: {
  label: string;
  value: T;
  options: readonly { value: T; label: string }[];
  onChange: (next: T) => void;
}) {
  return (
    <div className="st-seg" role="radiogroup" aria-label={label}>
      {options.map((opt) => (
        <button
          key={opt.value}
          type="button"
          role="radio"
          aria-checked={value === opt.value}
          className="st-seg-btn"
          onClick={() => onChange(opt.value)}
        >
          {opt.label}
        </button>
      ))}
    </div>
  );
}

function ToggleRow({
  label,
  description,
  checked,
  onChange,
}: {
  label: string;
  description: string;
  checked: boolean;
  onChange: (next: boolean) => void;
}) {
  return (
    <div className="st-toggle-row">
      <div className="st-toggle-meta">
        <b>{label}</b>
        <small>{description}</small>
      </div>
      <button
        type="button"
        role="switch"
        aria-checked={checked}
        aria-label={label}
        className="st-switch"
        onClick={() => onChange(!checked)}
      >
        <span className="st-switch-thumb" aria-hidden="true" />
      </button>
    </div>
  );
}

export function ReplyDefaultsView({
  mode,
  tone,
  length,
  style,
  approach,
  useMyVoice,
  humanTone,
  allowEmoji,
  softPitch,
  contextAware,
  algoMode,
  autoStart,
  isDialsDirty,
  isSavingPrefs,
  onModeChange,
  onToneChange,
  onLengthChange,
  onStyleChange,
  onApproachChange,
  onUseMyVoiceChange,
  onHumanToneChange,
  onAllowEmojiChange,
  onSoftPitchChange,
  onContextAwareChange,
  onAlgoModeChange,
  onAutoStartChange,
  onSave,
}: ReplyDefaultsViewProps) {
  return (
    <>
      <div className="studio-page-head">
        <div>
          <h1>Reply defaults</h1>
          <p>
            Choose how OneReply drafts by default when you open the Chrome side
            panel.
          </p>
        </div>
        <div className="studio-head-actions">
          {isDialsDirty ? (
            <span className="st-pill warn">Unsaved changes</span>
          ) : null}
          <button
            type="button"
            className="st-btn primary"
            disabled={isSavingPrefs}
            onClick={onSave}
          >
            <Save size={15} aria-hidden />
            {isSavingPrefs ? "Saving…" : "Save defaults"}
          </button>
        </div>
      </div>

      {isDialsDirty ? (
        <div className="st-save-bar" role="status">
          <span>Your default settings have changed. Save to sync with Chrome.</span>
          <button
            type="button"
            className="st-btn primary sm"
            disabled={isSavingPrefs}
            onClick={onSave}
          >
            {isSavingPrefs ? "Saving…" : "Save now"}
          </button>
        </div>
      ) : null}

      {/* Mode Switch */}
      <section className="st-panel st-mode-bar" aria-labelledby="mode-heading">
        <div>
          <h2
            id="mode-heading"
            style={{ margin: 0, fontSize: 16, fontWeight: 600 }}
          >
            Drafting mode
          </h2>
          <p
            style={{
              margin: "3px 0 0",
              fontSize: 13.5,
              color: "var(--studio-slate)",
              maxWidth: "56ch",
            }}
          >
            {mode === "auto"
              ? "Auto adapts tone, length, and approach to each post while keeping your take first."
              : "Custom locks your chosen tone, length, style, and approach across drafts."}
          </p>
        </div>
        <Segmented
          label="Drafting mode"
          value={mode === "auto" ? "auto" : "manual"}
          options={[
            { value: "auto", label: "Auto" },
            { value: "manual", label: "Custom" },
          ]}
          onChange={onModeChange}
        />
      </section>

      {/* Progressive disclosure: Custom dials */}
      {mode === "manual" ? (
        <div className="st-dials-grid">
          <div className="st-dial-box">
            <label>Tone</label>
            <Segmented
              label="Tone"
              value={tone}
              options={[
                { value: "Friendly", label: "Casual" },
                { value: "Empathetic", label: "Warm" },
                { value: "Witty", label: "Witty" },
                { value: "Bold", label: "Direct" },
              ]}
              onChange={onToneChange}
            />
          </div>

          <div className="st-dial-box">
            <label>Length</label>
            <Segmented
              label="Length"
              value={length}
              options={[
                { value: "Short", label: "Short" },
                { value: "Medium", label: "Medium" },
                { value: "Full", label: "Long" },
              ]}
              onChange={onLengthChange}
            />
          </div>

          <div className="st-dial-box">
            <label>Style</label>
            <Segmented
              label="Style"
              value={style}
              options={[
                { value: "Plain", label: "Plain" },
                { value: "Sharp", label: "Sharp" },
                { value: "Expert", label: "Expert" },
              ]}
              onChange={onStyleChange}
            />
          </div>

          <div className="st-dial-box">
            <label>Approach</label>
            <Segmented
              label="Approach"
              value={approach}
              options={[
                { value: "auto", label: "Match post" },
                { value: "value_first", label: "Agree & add" },
                { value: "contrarian", label: "Contrarian" },
                { value: "question", label: "Ask question" },
              ]}
              onChange={onApproachChange}
            />
          </div>
        </div>
      ) : null}

      {/* Two clean switch groups */}
      <div className="st-overview-grid">
        <section className="st-panel" aria-labelledby="voice-prefs-heading">
          <div className="st-panel-head">
            <div>
              <h2 id="voice-prefs-heading">Writing preferences</h2>
              <p>Applied across your replies in the side panel.</p>
            </div>
          </div>

          <div className="st-toggle-group">
            <ToggleRow
              label="Use my voice profile"
              description="Apply your saved Voice Studio rules to every draft."
              checked={useMyVoice}
              onChange={onUseMyVoiceChange}
            />
            <ToggleRow
              label="Allow emojis"
              description="Permit light emoji when it fits the thread."
              checked={allowEmoji}
              onChange={onAllowEmojiChange}
            />
            {mode === "manual" ? (
              <>
                <ToggleRow
                  label="Human tone"
                  description="Strip generic AI phrases and em dashes."
                  checked={humanTone}
                  onChange={onHumanToneChange}
                />
                <ToggleRow
                  label="Soft pitch"
                  description="Mention your product lightly when relevant."
                  checked={softPitch}
                  onChange={onSoftPitchChange}
                />
              </>
            ) : null}
          </div>
        </section>

        <section className="st-panel" aria-labelledby="behavior-prefs-heading">
          <div className="st-panel-head">
            <div>
              <h2 id="behavior-prefs-heading">Side panel behavior</h2>
              <p>Control thread reading and when drafting begins.</p>
            </div>
          </div>

          <div className="st-toggle-group">
            <ToggleRow
              label="Read thread context"
              description="Include nearby replies so drafts fit the conversation."
              checked={contextAware}
              onChange={onContextAwareChange}
            />
            <ToggleRow
              label="Auto-draft on open"
              description="Start a reply automatically when opening the side panel."
              checked={autoStart}
              onChange={onAutoStartChange}
            />
            {mode === "manual" ? (
              <ToggleRow
                label="Conversation boost"
                description="Favor replies that naturally invite a follow-up."
                checked={algoMode}
                onChange={onAlgoModeChange}
              />
            ) : null}
          </div>
        </section>
      </div>
    </>
  );
}
