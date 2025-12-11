import { useState, useEffect } from 'react';
import { User, Bot, Save, RotateCcw, Loader2, CheckCircle, AlertCircle } from 'lucide-react';
import * as api from '../api/client';

type PersonaType = 'user' | 'ai';

interface TabConfig {
  type: PersonaType;
  label: string;
  icon: typeof User;
  description: string;
}

const tabs: TabConfig[] = [
  {
    type: 'user',
    label: '用户画像',
    icon: User,
    description: '定义你的背景、专长、兴趣和沟通偏好',
  },
  {
    type: 'ai',
    label: 'AI 画像',
    icon: Bot,
    description: '定制 AI 的角色定位、沟通风格和交互方式',
  },
];

export default function Settings() {
  const [activeTab, setActiveTab] = useState<PersonaType>('user');
  const [content, setContent] = useState('');
  const [originalContent, setOriginalContent] = useState('');
  const [isLoading, setIsLoading] = useState(false);
  const [isSaving, setIsSaving] = useState(false);
  const [message, setMessage] = useState<{ type: 'success' | 'error'; text: string } | null>(null);
  const [health, setHealth] = useState<api.HealthStatus | null>(null);

  useEffect(() => {
    loadPersona(activeTab);
    loadHealth();
  }, [activeTab]);

  async function loadHealth() {
    try {
      const status = await api.getHealth();
      setHealth(status);
    } catch (error) {
      console.error('Failed to load health:', error);
    }
  }

  async function loadPersona(type: PersonaType) {
    setIsLoading(true);
    setMessage(null);
    try {
      const persona = await api.getPersona(type);
      setContent(persona.content);
      setOriginalContent(persona.content);
    } catch (error) {
      console.error('Failed to load persona:', error);
      setMessage({ type: 'error', text: '加载失败，请确保已创建配置文件' });
      setContent('');
      setOriginalContent('');
    } finally {
      setIsLoading(false);
    }
  }

  async function handleSave() {
    setIsSaving(true);
    setMessage(null);
    try {
      await api.updatePersona(activeTab, content);
      setOriginalContent(content);
      setMessage({ type: 'success', text: '保存成功' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error('Failed to save persona:', error);
      setMessage({ type: 'error', text: '保存失败' });
    } finally {
      setIsSaving(false);
    }
  }

  async function handleReset() {
    if (!confirm('确定要重置为默认模板吗？当前内容将丢失。')) return;

    setIsSaving(true);
    setMessage(null);
    try {
      const persona = await api.resetPersona(activeTab);
      setContent(persona.content);
      setOriginalContent(persona.content);
      setMessage({ type: 'success', text: '已重置为默认模板' });
      setTimeout(() => setMessage(null), 3000);
    } catch (error) {
      console.error('Failed to reset persona:', error);
      setMessage({ type: 'error', text: '重置失败' });
    } finally {
      setIsSaving(false);
    }
  }

  const hasChanges = content !== originalContent;
  const currentTab = tabs.find((t) => t.type === activeTab)!;

  return (
    <div className="h-full flex flex-col">
      {/* Header */}
      <div className="px-6 py-4 border-b border-[var(--border-default)] bg-[var(--bg-secondary)]">
        <h1 className="text-xl font-semibold text-[var(--text-primary)]">设置</h1>
        <p className="text-sm text-[var(--text-secondary)] mt-1">
          配置用户画像和 AI 画像
        </p>
      </div>

      <div className="flex-1 flex overflow-hidden">
        {/* Sidebar */}
        <div className="w-64 bg-[var(--bg-secondary)] border-r border-[var(--border-default)] flex flex-col">
          {/* Tabs */}
          <div className="flex-1 p-4">
            <ul className="space-y-2">
              {tabs.map(({ type, label, icon: Icon }) => (
                <li key={type}>
                  <button
                    onClick={() => setActiveTab(type)}
                    className={`w-full text-left px-4 py-3 rounded-lg transition-all flex items-center gap-3 ${
                      activeTab === type
                        ? 'bg-[var(--accent-primary)]/10 text-[var(--accent-primary)] border border-[var(--accent-primary)]/30'
                        : 'text-[var(--text-secondary)] hover:bg-[var(--bg-hover)] hover:text-[var(--text-primary)]'
                    }`}
                  >
                    <Icon className="w-5 h-5" />
                    <span className="font-medium">{label}</span>
                  </button>
                </li>
              ))}
            </ul>
          </div>

          {/* Status */}
          <div className="p-4 border-t border-[var(--border-subtle)]">
            <div className="text-xs text-[var(--text-muted)]">
              <div className="flex items-center gap-2 mb-2">
                <div
                  className={`w-2 h-2 rounded-full ${
                    health?.claude_available
                      ? 'bg-[var(--accent-secondary)]'
                      : 'bg-[var(--accent-danger)]'
                  }`}
                />
                Claude CLI: {health?.claude_available ? '可用' : '不可用'}
              </div>
              <div className="text-[var(--text-muted)]/70 truncate" title={health?.paths?.project_root}>
                项目: {health?.paths?.project_root?.split(/[/\\]/).pop() || '...'}
              </div>
            </div>
          </div>
        </div>

        {/* Content */}
        <div className="flex-1 flex flex-col">
          {/* Content header */}
          <div className="flex items-center justify-between px-6 py-4 border-b border-[var(--border-default)]">
            <div>
              <h2 className="text-lg font-semibold text-[var(--text-primary)] flex items-center gap-2">
                <currentTab.icon className="w-5 h-5" />
                {currentTab.label}
              </h2>
              <p className="text-sm text-[var(--text-secondary)] mt-1">
                {currentTab.description}
              </p>
            </div>
            <div className="flex items-center gap-3">
              {message && (
                <div
                  className={`flex items-center gap-2 text-sm ${
                    message.type === 'success'
                      ? 'text-[var(--accent-secondary)]'
                      : 'text-[var(--accent-danger)]'
                  }`}
                >
                  {message.type === 'success' ? (
                    <CheckCircle className="w-4 h-4" />
                  ) : (
                    <AlertCircle className="w-4 h-4" />
                  )}
                  {message.text}
                </div>
              )}
              <button
                onClick={handleReset}
                disabled={isSaving}
                className="px-4 py-2 bg-[var(--bg-tertiary)] hover:bg-[var(--bg-hover)] text-[var(--text-secondary)] rounded-lg transition-colors flex items-center gap-2 text-sm"
              >
                <RotateCcw className="w-4 h-4" />
                重置
              </button>
              <button
                onClick={handleSave}
                disabled={!hasChanges || isSaving}
                className="px-4 py-2 bg-[var(--accent-primary)] hover:bg-[var(--accent-primary)]/80 disabled:bg-[var(--bg-tertiary)] disabled:text-[var(--text-muted)] text-white rounded-lg transition-colors flex items-center gap-2 text-sm"
              >
                {isSaving ? (
                  <Loader2 className="w-4 h-4 animate-spin" />
                ) : (
                  <Save className="w-4 h-4" />
                )}
                保存
              </button>
            </div>
          </div>

          {/* Editor */}
          <div className="flex-1 p-6 overflow-hidden">
            {isLoading ? (
              <div className="h-full flex items-center justify-center">
                <Loader2 className="w-8 h-8 animate-spin text-[var(--accent-primary)]" />
              </div>
            ) : (
              <textarea
                value={content}
                onChange={(e) => setContent(e.target.value)}
                placeholder="在此编辑画像内容..."
                className="w-full h-full bg-[var(--bg-tertiary)] border border-[var(--border-default)] rounded-lg p-4 text-[var(--text-primary)] font-mono text-sm resize-none focus:outline-none focus:border-[var(--accent-primary)] placeholder:text-[var(--text-muted)]"
              />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

