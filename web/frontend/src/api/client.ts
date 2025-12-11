/**
 * API client for backend communication
 */

const API_BASE = '/api';

// Types
export interface ChatMessage {
  role: 'user' | 'assistant';
  content: string;
  timestamp: string;
}

export interface Conversation {
  id: string;
  title: string;
  messages: ChatMessage[];
  created_at: string;
  updated_at: string;
}

export interface ConversationSummary {
  id: string;
  title: string;
  message_count: number;
  created_at: string;
  updated_at: string;
}

export interface Note {
  filename: string;
  filepath: string;
  content: string;
  modified_at: string;
}

export interface NoteSummary {
  filename: string;
  filepath: string;
  preview: string;
  modified_at: string;
}

export interface SearchResult {
  filename: string;
  filepath: string;
  content: string;
  chunk_type: string;
}

export interface Persona {
  type: 'user' | 'ai';
  content: string;
  modified_at: string;
}

export interface HealthStatus {
  status: string;
  claude_available: boolean;
  paths: Record<string, string>;
}

// API functions

// Chat API
export async function createConversation(): Promise<Conversation> {
  const res = await fetch(`${API_BASE}/chat/conversations`, { method: 'POST' });
  if (!res.ok) throw new Error('Failed to create conversation');
  return res.json();
}

export async function listConversations(): Promise<ConversationSummary[]> {
  const res = await fetch(`${API_BASE}/chat/conversations`);
  if (!res.ok) throw new Error('Failed to list conversations');
  return res.json();
}

export async function getConversation(id: string): Promise<Conversation> {
  const res = await fetch(`${API_BASE}/chat/conversations/${id}`);
  if (!res.ok) throw new Error('Failed to get conversation');
  return res.json();
}

export async function deleteConversation(id: string): Promise<void> {
  const res = await fetch(`${API_BASE}/chat/conversations/${id}`, { method: 'DELETE' });
  if (!res.ok) throw new Error('Failed to delete conversation');
}

export async function* sendMessage(
  conversationId: string,
  message: string
): AsyncGenerator<string, void, unknown> {
  const res = await fetch(`${API_BASE}/chat/conversations/${conversationId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ message }),
  });

  if (!res.ok) throw new Error('Failed to send message');
  if (!res.body) throw new Error('No response body');

  const reader = res.body.getReader();
  const decoder = new TextDecoder();

  while (true) {
    const { done, value } = await reader.read();
    if (done) break;

    const text = decoder.decode(value);
    const lines = text.split('\n');

    for (const line of lines) {
      if (line.startsWith('data: ')) {
        try {
          const data = JSON.parse(line.slice(6));
          if (data.chunk) {
            yield data.chunk;
          }
          if (data.done) {
            return;
          }
        } catch {
          // Ignore parse errors
        }
      }
    }
  }
}

// Notes API
export async function listNotes(): Promise<NoteSummary[]> {
  const res = await fetch(`${API_BASE}/notes`);
  if (!res.ok) throw new Error('Failed to list notes');
  return res.json();
}

export async function getNote(filename: string): Promise<Note> {
  const res = await fetch(`${API_BASE}/notes/${encodeURIComponent(filename)}`);
  if (!res.ok) throw new Error('Failed to get note');
  return res.json();
}

export async function createNote(filename: string, content: string): Promise<Note> {
  const res = await fetch(`${API_BASE}/notes`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ filename, content }),
  });
  if (!res.ok) throw new Error('Failed to create note');
  return res.json();
}

export async function updateNote(filename: string, content: string): Promise<Note> {
  const res = await fetch(`${API_BASE}/notes/${encodeURIComponent(filename)}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  });
  if (!res.ok) throw new Error('Failed to update note');
  return res.json();
}

export async function deleteNote(filename: string): Promise<void> {
  const res = await fetch(`${API_BASE}/notes/${encodeURIComponent(filename)}`, {
    method: 'DELETE',
  });
  if (!res.ok) throw new Error('Failed to delete note');
}

export async function searchNotes(query: string, topK: number = 5): Promise<SearchResult[]> {
  const res = await fetch(`${API_BASE}/notes/search`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ query, top_k: topK }),
  });
  if (!res.ok) throw new Error('Failed to search notes');
  return res.json();
}

// Config API
export async function getPersona(type: 'user' | 'ai'): Promise<Persona> {
  const res = await fetch(`${API_BASE}/config/personas/${type}`);
  if (!res.ok) throw new Error('Failed to get persona');
  return res.json();
}

export async function updatePersona(type: 'user' | 'ai', content: string): Promise<Persona> {
  const res = await fetch(`${API_BASE}/config/personas/${type}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ content }),
  });
  if (!res.ok) throw new Error('Failed to update persona');
  return res.json();
}

export async function resetPersona(type: 'user' | 'ai'): Promise<Persona> {
  const res = await fetch(`${API_BASE}/config/personas/${type}/reset`, {
    method: 'POST',
  });
  if (!res.ok) throw new Error('Failed to reset persona');
  return res.json();
}

// Health API
export async function getHealth(): Promise<HealthStatus> {
  const res = await fetch(`${API_BASE}/health`);
  if (!res.ok) throw new Error('Failed to get health status');
  return res.json();
}

