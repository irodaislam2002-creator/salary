"use client";

import { useRef, useState } from "react";
import { useSpeech } from "@/hooks/useSpeech";
import { MicIcon, SparkIcon, Spinner, StopIcon } from "./icons";

interface Props {
  busy: boolean;
  onSubmit: (text: string) => Promise<boolean>;
}

const MAX = 4000;

export function BrainDump({ busy, onSubmit }: Props) {
  const [text, setText] = useState("");
  const baseRef = useRef("");

  const { supported, listening, error, toggle, stop } = useSpeech((transcript) => {
    setText((baseRef.current + transcript).slice(0, MAX));
  });

  const handleMic = () => {
    if (!listening) baseRef.current = text && !/\s$/.test(text) ? text + " " : text;
    toggle();
  };

  const submit = async () => {
    if (!text.trim() || busy) return;
    stop();
    const ok = await onSubmit(text.trim());
    if (ok) setText("");
  };

  return (
    <section className="card braindump" aria-label="Brain Dump">
      <div className="braindump-head">
        <h2>Brain Dump</h2>
        <span className="muted">Выплесните всё, что в голове — ИИ разложит по задачам</span>
      </div>

      <div className="braindump-field">
        <textarea
          value={text}
          onChange={(e) => setText(e.target.value.slice(0, MAX))}
          onKeyDown={(e) => {
            if (e.key === "Enter" && (e.metaKey || e.ctrlKey)) {
              e.preventDefault();
              void submit();
            }
          }}
          readOnly={listening}
          rows={3}
          placeholder="Например: завтра надо сдать отчёт начальнику, до пятницы записаться к врачу, ещё купить подарок маме на день рождения 5 декабря…"
          aria-label="Текст для разбора"
        />
        {listening && (
          <span className="rec-badge">
            <i /> Слушаю…
          </span>
        )}
      </div>

      <div className="braindump-actions">
        <button
          type="button"
          className={`btn icon-btn ${listening ? "btn-rec" : ""}`}
          onClick={handleMic}
          disabled={!supported || busy}
          title={supported ? (listening ? "Остановить запись" : "Голосовой ввод (русский)") : "Голосовой ввод не поддерживается этим браузером"}
          aria-pressed={listening}
          aria-label="Голосовой ввод"
        >
          {listening ? <StopIcon /> : <MicIcon />}
        </button>

        <span className="muted hint">
          {error ?? (!supported ? "Голосовой ввод недоступен в этом браузере (нужен Chrome/Edge/Safari)" : "Ctrl/⌘ + Enter — разобрать")}
        </span>

        <button type="button" className="btn btn-primary" onClick={submit} disabled={!text.trim() || busy}>
          {busy ? <Spinner /> : <SparkIcon />}
          {busy ? "Разбираю…" : "Разобрать с помощью ИИ"}
        </button>
      </div>
    </section>
  );
}
