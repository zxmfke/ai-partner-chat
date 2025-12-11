import { useState, useEffect } from 'react';
import {
  Search,
  Plus,
  FileText,
  Trash2,
  Save,
  X,
  RefreshCw,
  Loader2,
} from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import * as api from '../api/client';

export default function Notes() {
  const [notes, setNotes] = useState<api.NoteSummary[]>([]);
  const [selectedNote, setSelectedNote] = useState<api.Note | null>(null);
  const [isEditing, setIsEditing] = useState(false);
  const [editContent, setEditContent] = useState('');
  const [searchQuery, setSearchQuery] = useState('');
  const [searchResults, setSearchResults] = useState<api.SearchResult[]>([]);
  const [isSearching, setIsSearching] = useState(false);
  const [isCreating, setIsCreating] = useState(false);
  const [newFilename, setNewFilename] = useState('');
  const [isSaving, setIsSaving] = useState(false);

  useEffect(() => {
    loadNotes();
  }, []);

  async function loadNotes() {
    try {
      const list = await api.listNotes();
      setNotes(list);
    } catch (error) {
      console.error('Failed to load notes:', error);
    }
  }

  async function selectNote(filename: string) {
    try {
      const note = await api.getNote(filename);
      setSelectedNote(note);
      setIsEditing(false);
      setEditContent(note.content);
    } catch (error) {
      console.error('Failed to load note:', error);
    }
  }

  async function handleSearch() {
    if (!searchQuery.trim()) {
      setSearchResults([]);
      return;
    }

    setIsSearching(true);
    try {
      const results = await api.searchNotes(searchQuery);
      setSearchResults(results);
    } catch (error) {
      console.error('Failed to search notes:', error);
    } finally {
      setIsSearching(false);
    }
  }

  async function handleSave() {
    if (!selectedNote || !editContent.trim()) return;

    setIsSaving(true);
    try {
      await api.updateNote(selectedNote.filename, editContent);
      setSelectedNote({ ...selectedNote, content: editContent });
      setIsEditing(false);
      await loadNotes();
    } catch (error) {
      console.error('Failed to save note:', error);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleCreate() {
    if (!newFilename.trim()) return;

    setIsSaving(true);
    try {
      const note = await api.createNote(newFilename, '# ' + newFilename.replace('.md', '') + '\n\n');
      setSelectedNote(note);
      setIsCreating(false);
      setNewFilename('');
      setIsEditing(true);
      setEditContent(note.content);
      await loadNotes();
    } catch (error) {
      console.error('Failed to create note:', error);
    } finally {
      setIsSaving(false);
    }
  }

  async function handleDelete(filename: string) {
    if (!confirm(`确定要删除 "${filename}" 吗？`)) return;

    try {
      await api.deleteNote(filename);
      if (selectedNote?.filename === filename) {
        setSelectedNote(null);
      }
      await loadNotes();
    } catch (error) {
      console.error('Failed to delete note:', error);
    }
  }

  return (
    <div className="flex h-full">
      {/* Notes sidebar */}
      <div className="w-80 bg-[var(--bg-secondary)] border-r border-[var(--border-default)] flex flex-col">
        {/* Search */}
        <div className="p-4 border-b border-[var(--border-subtle)]">
          <div className="relative">
            <input
              type="text"
              value={searchQuery}
              onChange={(e) => setSearchQuery(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && handleSearch()}
              placeholder="语义搜索笔记..."
              className="w-full bg-[var(--bg-tertiary)] border border-[var(--border-default)] rounded-lg pl-10 pr-4 py-2 text-sm text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)]"
            />
            <Search className="absolute left-3 top-1/2 -translate-y-1/2 w-4 h-4 text-[var(--text-muted)]" />
          </div>
          {isSearching && (
            <div className="flex items-center gap-2 mt-2 text-sm text-[var(--text-muted)]">
              <Loader2 className="w-4 h-4 animate-spin" />
              搜索中...
            </div>
          )}
        </div>

        {/* Actions */}
        <div className="p-4 border-b border-[var(--border-subtle)] flex gap-2">
          <button
            onClick={() => setIsCreating(true)}
            className="flex-1 flex items-center justify-center gap-2 px-3 py-2 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/80 text-white rounded-lg transition-colors text-sm font-medium"
          >
            <Plus className="w-4 h-4" />
            新建
          </button>
          <button
            onClick={loadNotes}
            className="px-3 py-2 bg-[var(--bg-tertiary)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] rounded-lg transition-colors"
            title="刷新列表"
          >
            <RefreshCw className="w-4 h-4" />
          </button>
        </div>

        {/* Search results or note list */}
        <div className="flex-1 overflow-y-auto p-2">
          {searchResults.length > 0 ? (
            <div>
              <div className="px-3 py-2 text-xs text-[var(--text-muted)] flex items-center justify-between">
                <span>搜索结果 ({searchResults.length})</span>
                <button
                  onClick={() => setSearchResults([])}
                  className="text-[var(--accent-primary)] hover:underline"
                >
                  清除
                </button>
              </div>
              <ul className="space-y-1">
                {searchResults.map((result, idx) => (
                  <li key={idx}>
                    <button
                      onClick={() => selectNote(result.filename)}
                      className="w-full text-left px-3 py-3 rounded-lg hover:bg-[var(--bg-hover)] transition-all"
                    >
                      <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {result.filename}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] line-clamp-2 mt-1">
                        {result.content.slice(0, 100)}...
                      </p>
                    </button>
                  </li>
                ))}
              </ul>
            </div>
          ) : notes.length === 0 ? (
            <div className="text-center text-[var(--text-muted)] py-8">
              <FileText className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="text-sm">暂无笔记</p>
            </div>
          ) : (
            <ul className="space-y-1">
              {notes.map((note) => (
                <li key={note.filename}>
                  <button
                    onClick={() => selectNote(note.filename)}
                    className={`w-full text-left px-3 py-3 rounded-lg transition-all group flex items-start gap-3 ${
                      selectedNote?.filename === note.filename
                        ? 'bg-[var(--accent-primary)]/10 border border-[var(--accent-primary)]/30'
                        : 'hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <FileText className="w-4 h-4 text-[var(--text-muted)] flex-shrink-0 mt-0.5" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {note.filename}
                      </p>
                      <p className="text-xs text-[var(--text-muted)] line-clamp-2 mt-1">
                        {note.preview}
                      </p>
                    </div>
                    <button
                      onClick={(e) => {
                        e.stopPropagation();
                        handleDelete(note.filename);
                      }}
                      className="opacity-0 group-hover:opacity-100 p-1 hover:bg-[var(--accent-danger)]/20 rounded transition-all"
                    >
                      <Trash2 className="w-4 h-4 text-[var(--accent-danger)]" />
                    </button>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>

      {/* Note content */}
      <div className="flex-1 flex flex-col">
        {isCreating ? (
          <div className="p-6">
            <div className="max-w-xl">
              <h2 className="text-lg font-semibold text-[var(--text-primary)] mb-4">
                创建新笔记
              </h2>
              <input
                type="text"
                value={newFilename}
                onChange={(e) => setNewFilename(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && handleCreate()}
                placeholder="输入文件名（如：my-note.md）"
                className="w-full bg-[var(--bg-tertiary)] border border-[var(--border-default)] rounded-lg px-4 py-3 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] mb-4"
                autoFocus
              />
              <div className="flex gap-3">
                <button
                  onClick={handleCreate}
                  disabled={!newFilename.trim() || isSaving}
                  className="px-4 py-2 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/80 disabled:bg-[var(--bg-tertiary)] disabled:text-[var(--text-muted)] text-white rounded-lg transition-colors flex items-center gap-2"
                >
                  {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Plus className="w-4 h-4" />}
                  创建
                </button>
                <button
                  onClick={() => {
                    setIsCreating(false);
                    setNewFilename('');
                  }}
                  className="px-4 py-2 bg-[var(--bg-tertiary)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] rounded-lg transition-colors"
                >
                  取消
                </button>
              </div>
            </div>
          </div>
        ) : !selectedNote ? (
          <div className="h-full flex flex-col items-center justify-center text-center p-6">
            <FileText className="w-16 h-16 text-[var(--text-muted)] mb-4 opacity-50" />
            <h2 className="text-xl font-semibold text-[var(--text-primary)] mb-2">
              选择一个笔记
            </h2>
            <p className="text-[var(--text-secondary)]">
              从左侧列表选择笔记查看，或创建新笔记
            </p>
          </div>
        ) : (
          <>
            {/* Note header */}
            <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-default)] bg-[var(--bg-secondary)]">
              <h2 className="text-lg font-semibold text-[var(--text-primary)]">
                {selectedNote.filename}
              </h2>
              <div className="flex items-center gap-2">
                {isEditing ? (
                  <>
                    <button
                      onClick={handleSave}
                      disabled={isSaving}
                      className="px-4 py-2 bg-[var(--accent-secondary)] hover:bg-[var(--accent-secondary)]/80 text-white rounded-lg transition-colors flex items-center gap-2 text-sm"
                    >
                      {isSaving ? <Loader2 className="w-4 h-4 animate-spin" /> : <Save className="w-4 h-4" />}
                      保存
                    </button>
                    <button
                      onClick={() => {
                        setIsEditing(false);
                        setEditContent(selectedNote.content);
                      }}
                      className="px-4 py-2 bg-[var(--bg-tertiary)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] rounded-lg transition-colors flex items-center gap-2 text-sm"
                    >
                      <X className="w-4 h-4" />
                      取消
                    </button>
                  </>
                ) : (
                  <button
                    onClick={() => setIsEditing(true)}
                    className="px-4 py-2 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/80 text-white rounded-lg transition-colors text-sm"
                  >
                    编辑
                  </button>
                )}
              </div>
            </div>

            {/* Note content */}
            <div className="flex-1 overflow-y-auto p-6">
              {isEditing ? (
                <textarea
                  value={editContent}
                  onChange={(e) => setEditContent(e.target.value)}
                  className="w-full h-full bg-[var(--bg-tertiary)] border border-[var(--border-default)] rounded-lg p-4 text-[var(--text-primary)] font-mono text-sm resize-none focus:outline-none focus:border-[var(--accent-primary)]"
                />
              ) : (
                <div className="max-w-4xl mx-auto markdown-content">
                  <ReactMarkdown>{selectedNote.content}</ReactMarkdown>
                </div>
              )}
            </div>
          </>
        )}
      </div>
    </div>
  );
}

