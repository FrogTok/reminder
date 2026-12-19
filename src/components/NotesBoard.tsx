"use client";

import { useMemo, useState } from "react";
import { Markdown } from "@/components/Markdown";
import type { NoteDto } from "@/lib/types";

function formatDate(value: string) {
  return new Date(value).toLocaleString("ko-KR", {
    month: "numeric",
    day: "numeric",
    hour: "2-digit",
    minute: "2-digit",
  });
}

// 미리보기 높이(max-h-24)를 넘길 만한 길이면 아래쪽을 흐리게 처리합니다.
function isLongPreview(content: string) {
  return content.length > 140 || content.split("\n").length > 3;
}

const inputClass =
  "rounded-lg border border-hairline bg-canvas px-3 py-2.5 text-ink outline-none focus:border-primary focus:ring-1 focus:ring-primary";

async function readError(response: Response, fallback: string) {
  const data = await response.json().catch(() => null);
  return typeof data?.error === "string" ? data.error : fallback;
}

export function NotesBoard({ initialNotes }: { initialNotes: NoteDto[] }) {
  const [notes, setNotes] = useState<NoteDto[]>(initialNotes);
  const [query, setQuery] = useState("");
  const [openId, setOpenId] = useState<string | null>(null);
  const [editingId, setEditingId] = useState<string | null>(null);
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [creating, setCreating] = useState(false);
  const [error, setError] = useState<string | null>(null);

  const visible = useMemo(() => {
    const needle = query.trim().toLowerCase();
    if (!needle) return notes;
    return notes.filter(
      (note) =>
        note.title.toLowerCase().includes(needle) ||
        (note.content ?? "").toLowerCase().includes(needle),
    );
  }, [notes, query]);

  async function handleCreate(input: { title: string; content: string }) {
    const response = await fetch("/api/notes", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) {
      return readError(response, "노트를 저장하지 못했습니다.");
    }
    const created: NoteDto = await response.json();
    setNotes((current) => [created, ...current]);
    setOpenId(created.id);
    setCreating(false);
    return null;
  }

  async function handleUpdate(id: string, input: { title: string; content: string }) {
    const response = await fetch(`/api/notes/${id}`, {
      method: "PATCH",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify(input),
    });
    if (!response.ok) {
      return readError(response, "노트를 수정하지 못했습니다.");
    }
    const updated: NoteDto = await response.json();
    // 수정한 노트가 목록 맨 위로 오도록 (서버 정렬: 수정일 최신순)
    setNotes((current) => [updated, ...current.filter((note) => note.id !== id)]);
    setEditingId(null);
    return null;
  }

  async function handleDelete(id: string) {
    setBusyId(id);
    setError(null);
    const response = await fetch(`/api/notes/${id}`, { method: "DELETE" });
    setBusyId(null);
    if (!response.ok) {
      setError(await readError(response, "노트를 삭제하지 못했습니다."));
      return;
    }
    setNotes((current) => current.filter((note) => note.id !== id));
    setConfirmDeleteId(null);
    if (openId === id) setOpenId(null);
  }

  function toggleOpen(id: string) {
    setOpenId((current) => (current === id ? null : id));
    setConfirmDeleteId(null);
  }

  return (
    <div className="flex flex-col gap-5">
      {creating ? (
        <NoteForm
          submitLabel="저장"
          onSubmit={handleCreate}
          onCancel={() => setCreating(false)}
        />
      ) : (
        <div className="flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <button
            type="button"
            onClick={() => setCreating(true)}
            className="w-fit rounded-sm bg-green px-5 py-2.5 text-sm font-semibold text-ink-dark transition-colors hover:bg-green-hover cursor-pointer"
          >
            + 새 노트
          </button>
          {notes.length > 0 && (
            <input
              type="search"
              value={query}
              onChange={(event) => setQuery(event.target.value)}
              placeholder="노트 검색"
              aria-label="노트 검색"
              className={`${inputClass} sm:w-64`}
            />
          )}
        </div>
      )}

      {error && (
        <p className="rounded-lg bg-danger/15 px-3 py-2 text-sm text-danger">{error}</p>
      )}

      {notes.length === 0 ? (
        <div className="rounded-xl border border-dashed border-hairline px-4 py-8 text-center text-sm text-muted">
          아직 노트가 없습니다. 떠오르는 아이디어를 적어보세요.
        </div>
      ) : visible.length === 0 ? (
        <div className="rounded-xl border border-dashed border-hairline px-4 py-8 text-center text-sm text-muted">
          검색 결과가 없습니다.
        </div>
      ) : (
        <div className="flex flex-col gap-3">
          {visible.map((note) => {
            const isOpen = openId === note.id;

            if (editingId === note.id) {
              return (
                <NoteForm
                  key={note.id}
                  initial={note}
                  submitLabel="저장"
                  onSubmit={(input) => handleUpdate(note.id, input)}
                  onCancel={() => setEditingId(null)}
                />
              );
            }

            return (
              <div
                key={note.id}
                className="rounded-xl border border-hairline bg-surface-indigo"
              >
                <button
                  type="button"
                  onClick={() => toggleOpen(note.id)}
                  aria-expanded={isOpen}
                  className="flex w-full items-start gap-3 p-4 text-left cursor-pointer"
                >
                  <svg
                    viewBox="0 0 20 20"
                    fill="currentColor"
                    className={`mt-1 h-3.5 w-3.5 shrink-0 text-muted transition-transform ${
                      isOpen ? "" : "-rotate-90"
                    }`}
                  >
                    <path
                      fillRule="evenodd"
                      d="M5.23 7.21a.75.75 0 011.06.02L10 11.168l3.71-3.938a.75.75 0 111.08 1.04l-4.25 4.5a.75.75 0 01-1.08 0l-4.25-4.5a.75.75 0 01.02-1.06z"
                      clipRule="evenodd"
                    />
                  </svg>
                  <div className="min-w-0 flex-1">
                    <p className="break-words font-semibold">{note.title}</p>
                  </div>
                  <span className="shrink-0 text-xs text-muted">
                    {formatDate(note.updatedAt)}
                  </span>
                </button>

                {!isOpen && note.content && (
                  // 접힌 상태의 미리보기도 마크다운으로 렌더링합니다. 버튼 안에 링크를
                  // 중첩할 수 없어 버튼 밖에 두고, 클릭은 펼치기로 처리하며 링크는 비활성화합니다.
                  <div
                    onClick={() => toggleOpen(note.id)}
                    className={`-mt-2 max-h-24 cursor-pointer overflow-hidden px-4 pb-4 pl-10 text-sm [&_a]:pointer-events-none ${
                      isLongPreview(note.content)
                        ? "[mask-image:linear-gradient(to_bottom,black_55%,transparent)]"
                        : ""
                    }`}
                  >
                    <Markdown text={note.content} />
                  </div>
                )}

                {isOpen && (
                  <div className="flex flex-col gap-3 border-t border-hairline px-4 pb-4 pt-3">
                    {note.content ? (
                      <Markdown text={note.content} />
                    ) : (
                      <p className="text-sm text-muted">내용이 없습니다.</p>
                    )}

                    <div className="flex items-center justify-end gap-2">
                      {confirmDeleteId === note.id ? (
                        <>
                          <span className="text-sm text-muted">삭제할까요?</span>
                          <button
                            type="button"
                            disabled={busyId === note.id}
                            onClick={() => handleDelete(note.id)}
                            className="rounded-sm bg-danger px-3 py-1.5 text-sm font-semibold text-ink transition-colors hover:bg-danger/80 disabled:opacity-60 cursor-pointer"
                          >
                            삭제
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(null)}
                            className="rounded-sm bg-surface-onyx px-3 py-1.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-onyx/70 cursor-pointer"
                          >
                            취소
                          </button>
                        </>
                      ) : (
                        <>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingId(note.id);
                              setConfirmDeleteId(null);
                            }}
                            className="rounded-sm bg-surface-onyx px-3 py-1.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-onyx/70 cursor-pointer"
                          >
                            수정
                          </button>
                          <button
                            type="button"
                            onClick={() => setConfirmDeleteId(note.id)}
                            className="rounded-sm px-3 py-1.5 text-sm font-semibold text-danger transition-colors hover:bg-danger/15 cursor-pointer"
                          >
                            삭제
                          </button>
                        </>
                      )}
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}

function NoteForm({
  initial,
  submitLabel,
  onSubmit,
  onCancel,
}: {
  initial?: NoteDto;
  submitLabel: string;
  onSubmit: (input: { title: string; content: string }) => Promise<string | null>;
  onCancel: () => void;
}) {
  const [title, setTitle] = useState(initial?.title ?? "");
  const [content, setContent] = useState(initial?.content ?? "");
  const [error, setError] = useState<string | null>(null);
  const [loading, setLoading] = useState(false);

  async function handleSubmit(event: React.FormEvent) {
    event.preventDefault();
    setLoading(true);
    setError(null);
    const result = await onSubmit({ title, content });
    setLoading(false);
    if (result) setError(result);
  }

  return (
    <form
      onSubmit={handleSubmit}
      className="flex flex-col gap-3 rounded-xl border border-hairline bg-surface-indigo p-5"
    >
      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-muted" htmlFor="note-title">
          제목
        </label>
        <input
          id="note-title"
          required
          autoFocus
          value={title}
          onChange={(event) => setTitle(event.target.value)}
          placeholder="예: 다음 달 방송 콘텐츠 아이디어"
          className={inputClass}
        />
      </div>

      <div className="flex flex-col gap-1.5">
        <label className="text-sm font-medium text-muted" htmlFor="note-content">
          내용 (선택, 마크다운 지원)
        </label>
        <textarea
          id="note-content"
          value={content}
          onChange={(event) => setContent(event.target.value)}
          rows={8}
          placeholder="자유롭게 적어주세요."
          className={`${inputClass} resize-y`}
        />
      </div>

      {error && (
        <p className="rounded-lg bg-danger/15 px-3 py-2 text-sm text-danger">{error}</p>
      )}

      <div className="flex gap-2">
        <button
          type="submit"
          disabled={loading}
          className="rounded-sm bg-primary px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-primary-hover disabled:opacity-60 cursor-pointer"
        >
          {loading ? "저장 중..." : submitLabel}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-sm bg-surface-onyx px-5 py-2.5 text-sm font-semibold text-ink transition-colors hover:bg-surface-onyx/70 cursor-pointer"
        >
          취소
        </button>
      </div>
    </form>
  );
}
