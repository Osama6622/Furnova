import { defineStore } from 'pinia';
import { ref } from 'vue';
import api from '@/services/api';
import { getLocale, i18n } from '@/i18n';
import { useCurrencyStore } from './currencyStore';

const STORAGE_KEY = 'furnova_assistant_messages';
const MAX_STORED_MESSAGES = 24;

function loadMessages() {
  try {
    const raw = sessionStorage.getItem(STORAGE_KEY);
    const parsed = raw ? JSON.parse(raw) : [];
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function saveMessages(list) {
  try {
    sessionStorage.setItem(STORAGE_KEY, JSON.stringify(list.slice(-MAX_STORED_MESSAGES)));
  } catch {
    /* ignore storage quota errors */
  }
}

function createId(prefix) {
  return `${prefix}-${Date.now()}-${Math.random().toString(36).slice(2, 7)}`;
}

export const useAssistantStore = defineStore('assistant', () => {
  const isOpen = ref(false);
  const messages = ref(loadMessages());
  const loading = ref(false);
  const error = ref('');
  const mode = ref(null);

  function open() {
    isOpen.value = true;
  }

  function close() {
    isOpen.value = false;
  }

  function toggle() {
    isOpen.value = !isOpen.value;
  }

  function clearError() {
    error.value = '';
  }

  function clearChat() {
    messages.value = [];
    error.value = '';
    mode.value = null;
    try {
      sessionStorage.removeItem(STORAGE_KEY);
    } catch {
      /* ignore */
    }
  }

  async function sendMessage(rawText) {
    const text = String(rawText || '').trim();
    if (!text || loading.value) return;

    error.value = '';
    const userMsg = {
      id: createId('user'),
      role: 'user',
      content: text,
      createdAt: new Date().toISOString(),
    };

    messages.value = [...messages.value, userMsg];
    saveMessages(messages.value);
    loading.value = true;

    try {
      const currencyStore = useCurrencyStore();
      const history = messages.value.slice(-12).map((m) => ({
        role: m.role,
        content: m.content,
      }));

      const { data } = await api.post(
        '/assistant/chat',
        {
          messages: history,
          locale: getLocale(),
          currency: currencyStore.current?.code || 'USD',
        },
        { timeout: 35000 }
      );

      const payload = data.data || {};
      const assistantMsg = {
        id: createId('assistant'),
        role: 'assistant',
        content: payload.reply || '',
        products: Array.isArray(payload.products) ? payload.products : [],
        bundle: payload.bundle || null,
        suggestions: Array.isArray(payload.suggestions) ? payload.suggestions : [],
        createdAt: new Date().toISOString(),
      };

      messages.value = [...messages.value, assistantMsg];
      mode.value = payload.mode || null;
      saveMessages(messages.value);
    } catch (err) {
      error.value = err.friendlyMessage || i18n.global.t('assistant.errorGeneric');
    } finally {
      loading.value = false;
    }
  }

  return {
    isOpen,
    messages,
    loading,
    error,
    mode,
    open,
    close,
    toggle,
    clearError,
    clearChat,
    sendMessage,
  };
});
