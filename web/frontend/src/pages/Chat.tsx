import { useState, useEffect, useRef } from 'react';
import { Plus, Send, Trash2, MessageSquare, Loader2 } from 'lucide-react';
import ReactMarkdown from 'react-markdown';
import * as api from '../api/client';

export default function Chat() {
  const [conversations, setConversations] = useState<api.ConversationSummary[]>([]);
  const [currentConversation, setCurrentConversation] = useState<api.Conversation | null>(null);
  const [input, setInput] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [streamingContent, setStreamingContent] = useState('');
  const messagesEndRef = useRef<HTMLDivElement>(null);

  // Load conversations on mount
  useEffect(() => {
    loadConversations();
  }, []);

  // Scroll to bottom when messages change
  useEffect(() => {
    messagesEndRef.current?.scrollIntoView({ behavior: 'smooth' });
  }, [currentConversation?.messages, streamingContent]);

  async function loadConversations() {
    try {
      const list = await api.listConversations();
      setConversations(list);
    } catch (error) {
      console.error('Failed to load conversations:', error);
    }
  }

  async function createNewConversation() {
    try {
      const conv = await api.createConversation();
      setCurrentConversation(conv);
      await loadConversations();
    } catch (error) {
      console.error('Failed to create conversation:', error);
    }
  }

  async function selectConversation(id: string) {
    try {
      const conv = await api.getConversation(id);
      setCurrentConversation(conv);
    } catch (error) {
      console.error('Failed to load conversation:', error);
    }
  }

  async function deleteConversation(id: string, e: React.MouseEvent) {
    e.stopPropagation();
    try {
      await api.deleteConversation(id);
      if (currentConversation?.id === id) {
        setCurrentConversation(null);
      }
      await loadConversations();
    } catch (error) {
      console.error('Failed to delete conversation:', error);
    }
  }

  async function handleSend() {
    if (!input.trim() || isLoading) return;

    // Create conversation if needed
    let convId = currentConversation?.id;
    if (!convId) {
      const conv = await api.createConversation();
      setCurrentConversation(conv);
      convId = conv.id;
      await loadConversations();
    }

    const userMessage = input.trim();
    setInput('');
    setIsLoading(true);
    setStreamingContent('');

    // Add user message to UI immediately
    setCurrentConversation((prev) => {
      if (!prev) return prev;
      return {
        ...prev,
        messages: [
          ...prev.messages,
          {
            role: 'user' as const,
            content: userMessage,
            timestamp: new Date().toISOString(),
          },
        ],
      };
    });

    try {
      // Stream response
      let fullResponse = '';
      for await (const chunk of api.sendMessage(convId, userMessage)) {
        fullResponse += chunk;
        setStreamingContent(fullResponse);
      }

      // Update conversation with assistant response
      setCurrentConversation((prev) => {
        if (!prev) return prev;
        return {
          ...prev,
          messages: [
            ...prev.messages,
            {
              role: 'assistant' as const,
              content: fullResponse,
              timestamp: new Date().toISOString(),
            },
          ],
        };
      });
      setStreamingContent('');
      await loadConversations();
    } catch (error) {
      console.error('Failed to send message:', error);
    } finally {
      setIsLoading(false);
    }
  }

  return (
    <div className="flex h-full">
      {/* Conversation sidebar */}
      <div className="w-72 bg-[var(--bg-secondary)] border-r border-[var(--border-default)] flex flex-col">
        <div className="p-4 border-b border-[var(--border-subtle)]">
          <button
            onClick={createNewConversation}
            className="w-full flex items-center justify-center gap-2 px-4 py-3 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/80 text-white rounded-lg transition-colors font-medium"
          >
            <Plus className="w-5 h-5" />
            新对话
          </button>
        </div>

        <div className="flex-1 overflow-y-auto p-2">
          {conversations.length === 0 ? (
            <div className="text-center text-[var(--text-muted)] py-8">
              <MessageSquare className="w-12 h-12 mx-auto mb-3 opacity-50" />
              <p className="text-sm">暂无对话记录</p>
            </div>
          ) : (
            <ul className="space-y-1">
              {conversations.map((conv) => (
                <li key={conv.id}>
                  <button
                    onClick={() => selectConversation(conv.id)}
                    className={`w-full text-left px-3 py-3 rounded-lg transition-all group flex items-center gap-3 ${
                      currentConversation?.id === conv.id
                        ? 'bg-[var(--accent-primary)]/10 border border-[var(--accent-primary)]/30'
                        : 'hover:bg-[var(--bg-hover)]'
                    }`}
                  >
                    <MessageSquare className="w-4 h-4 text-[var(--text-muted)] flex-shrink-0" />
                    <div className="flex-1 min-w-0">
                      <p className="text-sm font-medium text-[var(--text-primary)] truncate">
                        {conv.title}
                      </p>
                      <p className="text-xs text-[var(--text-muted)]">
                        {conv.message_count} 条消息
                      </p>
                    </div>
                    <button
                      onClick={(e) => deleteConversation(conv.id, e)}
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

      {/* Chat area */}
      <div className="flex-1 flex flex-col">
        {/* Messages */}
        <div className="flex-1 overflow-y-auto p-6">
          {!currentConversation ? (
            <div className="h-full flex flex-col items-center justify-center text-center">
              <div className="w-20 h-20 rounded-2xl bg-gradient-to-br from-[var(--accent-primary)] to-[var(--accent-secondary)] flex items-center justify-center mb-6 animate-pulse-glow">
                <MessageSquare className="w-10 h-10 text-white" />
              </div>
              <h2 className="text-2xl font-semibold text-[var(--text-primary)] mb-2">
                开始对话
              </h2>
              <p className="text-[var(--text-secondary)] max-w-md">
                点击"新对话"或直接输入消息开始与 AI 伙伴交流。
                我会根据你的画像和笔记提供个性化回复。
              </p>
            </div>
          ) : (
            <div className="max-w-4xl mx-auto space-y-6">
              {currentConversation.messages.map((msg, idx) => (
                <div
                  key={idx}
                  className={`flex ${msg.role === 'user' ? 'justify-end' : 'justify-start'} animate-fade-in`}
                >
                  <div
                    className={`max-w-[80%] rounded-2xl px-5 py-4 ${
                      msg.role === 'user'
                        ? 'bg-[var(--accent-primary)] text-white'
                        : 'bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-[var(--border-subtle)]'
                    }`}
                  >
                    {msg.role === 'assistant' ? (
                      <div className="markdown-content">
                        <ReactMarkdown>{msg.content}</ReactMarkdown>
                      </div>
                    ) : (
                      <p className="whitespace-pre-wrap">{msg.content}</p>
                    )}
                  </div>
                </div>
              ))}

              {/* Streaming response */}
              {streamingContent && (
                <div className="flex justify-start animate-fade-in">
                  <div className="max-w-[80%] rounded-2xl px-5 py-4 bg-[var(--bg-tertiary)] text-[var(--text-primary)] border border-[var(--border-subtle)]">
                    <div className="markdown-content">
                      <ReactMarkdown>{streamingContent}</ReactMarkdown>
                    </div>
                  </div>
                </div>
              )}

              {/* Loading indicator */}
              {isLoading && !streamingContent && (
                <div className="flex justify-start">
                  <div className="bg-[var(--bg-tertiary)] rounded-2xl px-5 py-4 border border-[var(--border-subtle)]">
                    <Loader2 className="w-5 h-5 animate-spin text-[var(--accent-primary)]" />
                  </div>
                </div>
              )}

              <div ref={messagesEndRef} />
            </div>
          )}
        </div>

        {/* Input area */}
        <div className="border-t border-[var(--border-default)] p-4 bg-[var(--bg-secondary)]">
          <div className="max-w-4xl mx-auto">
            <div className="flex gap-3">
              <input
                type="text"
                value={input}
                onChange={(e) => setInput(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && !e.shiftKey && handleSend()}
                placeholder="输入消息..."
                disabled={isLoading}
                className="flex-1 bg-[var(--bg-tertiary)] border border-[var(--border-default)] rounded-xl px-5 py-3 text-[var(--text-primary)] placeholder:text-[var(--text-muted)] focus:outline-none focus:border-[var(--accent-primary)] focus:ring-1 focus:ring-[var(--accent-primary)]/50 transition-all disabled:opacity-50"
              />
              <button
                onClick={handleSend}
                disabled={!input.trim() || isLoading}
                className="px-5 py-3 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/80 disabled:bg-[var(--bg-tertiary)] disabled:text-[var(--text-muted)] text-white rounded-xl transition-all flex items-center gap-2 font-medium"
              >
                {isLoading ? (
                  <Loader2 className="w-5 h-5 animate-spin" />
                ) : (
                  <Send className="w-5 h-5" />
                )}
                发送
              </button>
            </div>
          </div>
        </div>
      </div>
    </div>
  );
}

