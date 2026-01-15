"use client";

import { useEffect, useState, type FormEvent } from "react";
import { MintButton } from "./mint-button";

const API_BASE = process.env.NEXT_PUBLIC_API_URL || "http://localhost:3001";

type Note = {
  id: string;
  ownerAddress: string;
  title: string | null;
  body: string | null;
  createdAt: number;
  updatedAt: number;
};

type Status = "idle" | "loading" | "ready" | "unauth" | "forbidden" | "error";

export function NotesApp() {
  const [status, setStatus] = useState<Status>("idle");
  const [notes, setNotes] = useState<Note[]>([]);
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [title, setTitle] = useState("");
  const [body, setBody] = useState("");
  const [editTitle, setEditTitle] = useState("");
  const [editBody, setEditBody] = useState("");
  const [error, setError] = useState<string | null>(null);

  async function fetchNotes() {
    setError(null);
    setStatus("loading");
    try {
      const res = await fetch(`${API_BASE}/notes`, { credentials: "include" });
      if (res.status === 401) {
        setStatus("unauth");
        return;
      }
      if (res.status === 403) {
        setStatus("forbidden");
        return;
      }
      if (!res.ok) {
        setStatus("error");
        return;
      }
      const data = await res.json();
      setNotes(data.notes || []);
      setStatus("ready");
    } catch (err) {
      console.error("Failed to load notes", err);
      setStatus("error");
    }
  }

  useEffect(() => {
    fetchNotes();
  }, []);

  const selectedNote = notes.find(n => n.id === selectedId) || null;

  useEffect(() => {
    if (selectedNote) {
      setEditTitle(selectedNote.title || "");
      setEditBody(selectedNote.body || "");
    } else {
      setEditTitle("");
      setEditBody("");
    }
  }, [selectedNote]);

  async function handleCreate(e: FormEvent) {
    e.preventDefault();
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/notes`, {
        method: "POST",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title, body }),
      });
      if (res.status === 401) return setStatus("unauth");
      if (res.status === 403) return setStatus("forbidden");
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        setError(errBody?.error || "Failed to create note");
        return;
      }
      const note = await res.json();
      setTitle("");
      setBody("");
      setNotes(prev => [note, ...prev.filter(n => n.id !== note.id)]);
      setSelectedId(note.id);
      setStatus("ready");
    } catch (err) {
      console.error("Create failed", err);
      setError("Failed to create note");
    }
  }

  async function handleUpdate(e: FormEvent) {
    e.preventDefault();
    if (!selectedNote) return;
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/notes/${selectedNote.id}`, {
        method: "PUT",
        credentials: "include",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ title: editTitle, body: editBody }),
      });
      if (res.status === 401) return setStatus("unauth");
      if (res.status === 403) return setStatus("forbidden");
      if (res.status === 404) {
        setSelectedId(null);
        return fetchNotes();
      }
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        setError(errBody?.error || "Failed to update note");
        return;
      }
      const updated = await res.json();
      setNotes(prev => prev.map(n => (n.id === updated.id ? updated : n)));
      setStatus("ready");
    } catch (err) {
      console.error("Update failed", err);
      setError("Failed to update note");
    }
  }

  async function handleDelete() {
    if (!selectedNote) return;
    setError(null);
    try {
      const res = await fetch(`${API_BASE}/notes/${selectedNote.id}`, {
        method: "DELETE",
        credentials: "include",
      });
      if (res.status === 401) return setStatus("unauth");
      if (res.status === 403) return setStatus("forbidden");
      if (res.status === 404) {
        setSelectedId(null);
        return fetchNotes();
      }
      if (!res.ok) {
        const errBody = await res.json().catch(() => ({}));
        setError(errBody?.error || "Failed to delete note");
        return;
      }
      setNotes(prev => prev.filter(n => n.id !== selectedNote.id));
      setSelectedId(null);
      setStatus("ready");
    } catch (err) {
      console.error("Delete failed", err);
      setError("Failed to delete note");
    }
  }

  if (status === "unauth") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ color: "#374151" }}>Sign in to access your notes.</div>
        <button
          onClick={fetchNotes}
          style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid #d1d5db", background: "white" }}
        >
          Check again
        </button>
      </div>
    );
  }

  if (status === "forbidden") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ color: "#92400e" }}>You need an Access Pass to use Notes.</div>
        <MintButton onSuccess={fetchNotes} />
      </div>
    );
  }

  if (status === "error") {
    return (
      <div style={{ display: "flex", flexDirection: "column", gap: 12 }}>
        <div style={{ color: "#b91c1c" }}>
          Failed to load notes. Check API/RPC config and try again.
        </div>
        <button
          onClick={fetchNotes}
          style={{ padding: "8px 12px", borderRadius: 6, border: "1px solid #d1d5db", background: "white" }}
        >
          Retry
        </button>
      </div>
    );
  }

  if (status === "loading") {
    return <div>Loading notes...</div>;
  }

  return (
    <div style={{ display: "grid", gap: 16 }}>
      <form onSubmit={handleCreate} style={{ display: "grid", gap: 8 }}>
        <div style={{ fontWeight: 600 }}>Create note</div>
        <input
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          placeholder="Title"
          style={{ padding: "8px 10px", borderRadius: 6, border: "1px solid #d1d5db" }}
        />
        <textarea
          value={body}
          onChange={(e) => setBody(e.target.value)}
          placeholder="Write your note..."
          rows={4}
          style={{ padding: "8px 10px", borderRadius: 6, border: "1px solid #d1d5db" }}
        />
        <button
          type="submit"
          style={{ padding: "8px 12px", borderRadius: 6, border: "none", background: "#0f172a", color: "white" }}
        >
          Save note
        </button>
      </form>

      <div style={{ display: "grid", gap: 8 }}>
        <div style={{ fontWeight: 600 }}>Your notes</div>
        {notes.length === 0 ? (
          <div style={{ color: "#6b7280" }}>No notes yet.</div>
        ) : (
          <div style={{ display: "grid", gap: 6 }}>
            {notes.map(note => (
              <button
                key={note.id}
                onClick={() => setSelectedId(note.id)}
                style={{
                  textAlign: "left",
                  padding: "8px 10px",
                  borderRadius: 6,
                  border: selectedId === note.id ? "1px solid #2563eb" : "1px solid #e5e7eb",
                  background: selectedId === note.id ? "#eff6ff" : "white",
                  cursor: "pointer",
                }}
              >
                <div style={{ fontWeight: 600 }}>{note.title || "Untitled"}</div>
                <div style={{ fontSize: "0.85rem", color: "#6b7280" }}>
                  Updated {new Date(note.updatedAt).toLocaleString()}
                </div>
              </button>
            ))}
          </div>
        )}
      </div>

      {selectedNote && (
        <form onSubmit={handleUpdate} style={{ display: "grid", gap: 8 }}>
          <div style={{ fontWeight: 600 }}>Edit note</div>
          <input
            value={editTitle}
            onChange={(e) => setEditTitle(e.target.value)}
            placeholder="Title"
            style={{ padding: "8px 10px", borderRadius: 6, border: "1px solid #d1d5db" }}
          />
          <textarea
            value={editBody}
            onChange={(e) => setEditBody(e.target.value)}
            placeholder="Write your note..."
            rows={4}
            style={{ padding: "8px 10px", borderRadius: 6, border: "1px solid #d1d5db" }}
          />
          <div style={{ display: "flex", gap: 8 }}>
            <button
              type="submit"
              style={{ padding: "8px 12px", borderRadius: 6, border: "none", background: "#2563eb", color: "white" }}
            >
              Update
            </button>
            <button
              type="button"
              onClick={handleDelete}
              style={{ padding: "8px 12px", borderRadius: 6, border: "none", background: "#ef4444", color: "white" }}
            >
              Delete
            </button>
          </div>
        </form>
      )}

      {error && <div style={{ color: "#b91c1c" }}>{error}</div>}
    </div>
  );
}
