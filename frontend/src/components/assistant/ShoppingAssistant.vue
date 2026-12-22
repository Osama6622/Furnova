<script setup>
import { computed, nextTick, onBeforeUnmount, onMounted, ref, watch } from 'vue';
import { useI18n } from 'vue-i18n';
import { localized } from '@/i18n';
import { useAssistantStore } from '@/stores/assistantStore';
import { useCartStore } from '@/stores/cartStore';
import { useToastStore } from '@/stores/toastStore';
import { formatPrice, onImageError, resolveImageUrl } from '@/utils/formatters';

const { t } = useI18n();
const assistantStore = useAssistantStore();
const cartStore = useCartStore();
const toastStore = useToastStore();

const draft = ref('');
const scrollArea = ref(null);
const inputRef = ref(null);
const addingItemId = ref('');
const addingBundleId = ref('');

const starterPrompts = computed(() => [
  t('assistant.starter1', { budget: formatPrice(2000) }),
  t('assistant.starter2', { budget: formatPrice(5000) }),
  t('assistant.starter3'),
  t('assistant.starter4', { budget: formatPrice(6000) }),
]);

const latestAssistantId = computed(() => {
  for (let i = assistantStore.messages.length - 1; i >= 0; i -= 1) {
    if (assistantStore.messages[i].role === 'assistant') {
      return assistantStore.messages[i].id;
    }
  }
  return null;
});

function scrollToBottom() {
  nextTick(() => {
    if (scrollArea.value) {
      scrollArea.value.scrollTop = scrollArea.value.scrollHeight;
    }
  });
}

watch(
  () => [assistantStore.messages.length, assistantStore.loading, assistantStore.isOpen],
  ([, , open]) => {
    if (open) {
      scrollToBottom();
      nextTick(() => inputRef.value?.focus());
    }
  }
);

function handleKeydown(e) {
  if (e.key === 'Escape' && assistantStore.isOpen) {
    assistantStore.close();
  }
}

onMounted(() => {
  window.addEventListener('keydown', handleKeydown);
});

onBeforeUnmount(() => {
  window.removeEventListener('keydown', handleKeydown);
});

async function submitPrompt(text) {
  const query = typeof text === 'string' ? text : draft.value;
  if (!query.trim() || assistantStore.loading) return;
  if (typeof text !== 'string') {
    draft.value = '';
  }
  await assistantStore.sendMessage(query);
}

async function addProductToCart(product) {
  if (!product || product.stock < 1 || addingItemId.value === product.id) return;
  addingItemId.value = product.id;
  try {
    await cartStore.addItem(product, 1);
    toastStore.success(t('assistant.itemAddedToast'));
  } catch (err) {
    toastStore.danger(err.friendlyMessage || t('assistant.errorGeneric'));
  } finally {
    addingItemId.value = '';
  }
}

async function addBundleToCart(msgId, bundle) {
  if (!bundle?.items?.length || addingBundleId.value === msgId) return;
  const available = bundle.items.filter((item) => Number(item.stock || 0) > 0);
  if (!available.length) return;

  addingBundleId.value = msgId;
  try {
    for (const item of available) {
      await cartStore.addItem(item, 1);
    }
    toastStore.success(t('assistant.bundleAddedToast', { count: available.length }));
  } catch (err) {
    toastStore.danger(err.friendlyMessage || t('assistant.errorGeneric'));
  } finally {
    addingBundleId.value = '';
  }
}
</script>

<template>
  <div class="furnova-assistant-root">
    <!-- Mobile backdrop -->
    <div
      v-if="assistantStore.isOpen"
      class="assistant-backdrop d-sm-none"
      @click="assistantStore.close()"
    ></div>

    <!-- Floating Chat Panel -->
    <section
      v-if="assistantStore.isOpen"
      class="assistant-panel shadow-lg"
      role="dialog"
      aria-modal="false"
      :aria-label="t('assistant.title')"
    >
      <!-- Header -->
      <header class="assistant-header">
        <div class="d-flex align-items-center gap-2 min-w-0">
          <span class="assistant-avatar">
            <i class="bi bi-stars"></i>
          </span>
          <div class="min-w-0">
            <h2 class="assistant-title mb-0 text-truncate">{{ t('assistant.title') }}</h2>
            <p class="assistant-subtitle mb-0 text-truncate">{{ t('assistant.subtitle') }}</p>
          </div>
        </div>
        <div class="d-flex align-items-center gap-1 flex-shrink-0">
          <button
            v-if="assistantStore.messages.length"
            type="button"
            class="assistant-icon-btn"
            :title="t('assistant.clear')"
            :aria-label="t('assistant.clear')"
            @click="assistantStore.clearChat()"
          >
            <i class="bi bi-trash3"></i>
          </button>
          <button
            type="button"
            class="assistant-icon-btn"
            :title="t('assistant.close')"
            :aria-label="t('assistant.close')"
            @click="assistantStore.close()"
          >
            <i class="bi bi-x-lg"></i>
          </button>
        </div>
      </header>

      <!-- Messages Body -->
      <div ref="scrollArea" class="assistant-body">
        <!-- Welcome State -->
        <div v-if="!assistantStore.messages.length" class="assistant-welcome">
          <div class="assistant-welcome-badge">
            <i class="bi bi-lamp"></i>
          </div>
          <h3 class="h5 mb-1">{{ t('assistant.welcomeTitle') }}</h3>
          <p class="small text-muted-warm mb-3">{{ t('assistant.welcomeText') }}</p>

          <div class="d-flex flex-column gap-2 w-100">
            <button
              v-for="prompt in starterPrompts"
              :key="prompt"
              type="button"
              class="assistant-starter-chip"
              @click="submitPrompt(prompt)"
            >
              <span>{{ prompt }}</span>
              <i class="bi bi-arrow-right small"></i>
            </button>
          </div>
        </div>

        <!-- Chat History -->
        <div v-else class="d-flex flex-column gap-3">
          <div
            v-for="msg in assistantStore.messages"
            :key="msg.id"
            class="assistant-msg-group"
            :class="msg.role === 'user' ? 'is-user' : 'is-assistant'"
          >
            <div class="assistant-bubble" :class="msg.role === 'user' ? 'bubble-user' : 'bubble-bot'">
              <p
                v-for="(line, idx) in String(msg.content || '').split('\n')"
                :key="idx"
                class="mb-1 assistant-line"
              >
                {{ line }}
              </p>
            </div>

            <!-- Recommended Individual Products -->
            <div v-if="msg.products?.length" class="assistant-cards-stack">
              <div
                v-for="product in msg.products"
                :key="product.id"
                class="assistant-product-card"
              >
                <router-link
                  :to="`/products/${product.slug}`"
                  class="assistant-product-thumb flex-shrink-0"
                >
                  <img
                    :src="resolveImageUrl(product.image)"
                    :alt="localized(product, 'name')"
                    @error="onImageError"
                  />
                </router-link>
                <div class="min-w-0 flex-grow-1">
                  <router-link
                    :to="`/products/${product.slug}`"
                    class="assistant-product-name d-block text-truncate"
                  >
                    {{ localized(product, 'name') }}
                  </router-link>
                  <div class="assistant-product-meta text-truncate">
                    <span>{{ localized(product.category, 'name') }}</span>
                    <span v-if="product.avgRating"> · ★ {{ Number(product.avgRating).toFixed(1) }}</span>
                  </div>
                  <div class="d-flex align-items-center justify-content-between gap-2 mt-1">
                    <div class="d-flex align-items-baseline gap-1 flex-wrap">
                      <span class="fw-semibold small">{{ formatPrice(product.effectivePrice) }}</span>
                      <span
                        v-if="product.discountPrice && product.discountPrice < product.price"
                        class="text-muted text-decoration-line-through assistant-old-price"
                      >
                        {{ formatPrice(product.price) }}
                      </span>
                    </div>
                    <div class="d-flex align-items-center gap-1 flex-shrink-0">
                      <router-link
                        :to="`/products/${product.slug}`"
                        class="btn btn-sm btn-furnova-outline assistant-mini-btn"
                      >
                        {{ t('assistant.viewProduct') }}
                      </router-link>
                      <button
                        type="button"
                        class="btn btn-sm btn-furnova assistant-mini-btn"
                        :disabled="product.stock < 1 || addingItemId === product.id"
                        @click="addProductToCart(product)"
                      >
                        {{ product.stock < 1 ? t('assistant.outOfStock') : t('assistant.addToCart') }}
                      </button>
                    </div>
                  </div>
                </div>
              </div>
            </div>

            <!-- Room Bundle Card -->
            <div v-if="msg.bundle?.items?.length" class="assistant-bundle-card">
              <div class="d-flex align-items-center justify-content-between gap-2 mb-2">
                <div class="min-w-0">
                  <span class="eyebrow d-block">{{ t('assistant.bundleTitle') }}</span>
                  <h4 class="h6 mb-0 text-truncate">
                    {{ localized(msg.bundle, 'title') || msg.bundle.titleEn }}
                  </h4>
                </div>
                <span class="badge-soft flex-shrink-0">
                  {{ t('assistant.bundleItems', { count: msg.bundle.items.length }) }}
                </span>
              </div>

              <div v-if="msg.bundle.withinBudget === false" class="assistant-budget-warn mb-2">
                <i class="bi bi-info-circle me-1"></i>
                {{ t('assistant.overBudgetNote') }}
              </div>

              <div class="d-flex flex-column gap-2 mb-2">
                <div
                  v-for="item in msg.bundle.items"
                  :key="item.id"
                  class="assistant-bundle-row"
                >
                  <img
                    :src="resolveImageUrl(item.image)"
                    :alt="localized(item, 'name')"
                    class="assistant-bundle-thumb flex-shrink-0"
                    @error="onImageError"
                  />
                  <div class="min-w-0 flex-grow-1">
                    <router-link
                      :to="`/products/${item.slug}`"
                      class="assistant-product-name d-block text-truncate"
                    >
                      {{ localized(item, 'name') }}
                    </router-link>
                    <span class="assistant-product-meta">{{ localized(item.category, 'name') }}</span>
                  </div>
                  <span class="small fw-semibold flex-shrink-0">
                    {{ formatPrice(item.effectivePrice) }}
                  </span>
                </div>
              </div>

              <div class="assistant-bundle-footer">
                <div>
                  <span class="assistant-product-meta d-block">{{ t('assistant.bundleTotal') }}</span>
                  <strong class="small">{{ formatPrice(msg.bundle.totalUsd) }}</strong>
                </div>
                <button
                  type="button"
                  class="btn btn-sm btn-furnova-accent"
                  :disabled="addingBundleId === msg.id"
                  @click="addBundleToCart(msg.id, msg.bundle)"
                >
                  <i class="bi bi-bag-plus me-1"></i>
                  {{ t('assistant.addBundle') }}
                </button>
              </div>
            </div>

            <!-- Follow-up Suggestion Chips -->
            <div
              v-if="msg.id === latestAssistantId && msg.suggestions?.length && !assistantStore.loading"
              class="d-flex flex-wrap gap-1 mt-1"
            >
              <button
                v-for="chip in msg.suggestions"
                :key="chip"
                type="button"
                class="assistant-suggestion-pill"
                @click="submitPrompt(chip)"
              >
                {{ chip }}
              </button>
            </div>
          </div>

          <!-- Typing Indicator -->
          <div v-if="assistantStore.loading" class="assistant-msg-group is-assistant">
            <div class="assistant-bubble bubble-bot d-flex align-items-center gap-2">
              <span class="spinner-border spinner-border-sm text-secondary" role="status"></span>
              <span class="small text-muted-warm">{{ t('assistant.thinking') }}</span>
            </div>
          </div>
        </div>

        <!-- Inline Error Banner -->
        <div
          v-if="assistantStore.error"
          class="alert alert-danger py-2 px-3 small mt-3 mb-0 d-flex align-items-center justify-content-between gap-2"
          role="alert"
        >
          <span>{{ assistantStore.error }}</span>
          <button
            type="button"
            class="btn-close btn-sm"
            aria-label="Close"
            @click="assistantStore.clearError()"
          ></button>
        </div>
      </div>

      <!-- Composer -->
      <form class="assistant-footer" @submit.prevent="submitPrompt()">
        <input
          ref="inputRef"
          v-model="draft"
          type="text"
          class="form-control assistant-input"
          :placeholder="t('assistant.placeholder')"
          :disabled="assistantStore.loading"
          maxlength="1200"
        />
        <button
          type="submit"
          class="btn btn-furnova assistant-send-btn flex-shrink-0"
          :disabled="assistantStore.loading || !draft.trim()"
          :aria-label="t('assistant.send')"
        >
          <i class="bi bi-send"></i>
        </button>
      </form>
    </section>

    <!-- Floating Action Button -->
    <button
      type="button"
      class="assistant-fab shadow-lg"
      :aria-expanded="assistantStore.isOpen"
      :aria-label="t('assistant.fabLabel')"
      @click="assistantStore.toggle()"
    >
      <i class="bi" :class="assistantStore.isOpen ? 'bi-x-lg' : 'bi-stars'"></i>
      <span class="d-none d-sm-inline">{{ t('assistant.fabLabel') }}</span>
    </button>
  </div>
</template>

<style scoped lang="scss">
.assistant-backdrop {
  position: fixed;
  inset: 0;
  background: rgba(37, 37, 37, 0.35);
  z-index: 1082;
}

.assistant-fab {
  position: fixed;
  bottom: 1.25rem;
  inset-inline-end: 1.25rem;
  z-index: 1080;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 0.5rem;
  height: 3.1rem;
  padding: 0 1.15rem;
  border: 1px solid rgba(184, 155, 122, 0.45);
  border-radius: 999px;
  background: var(--furnova-primary);
  color: #ffffff;
  font-weight: 500;
  font-size: 0.9rem;
  cursor: pointer;
  transition: transform 0.2s ease, background-color 0.2s ease;

  i {
    color: var(--furnova-secondary);
    font-size: 1rem;
  }

  &:hover {
    transform: translateY(-2px);
    background: #333333;
  }

  @media (max-width: 575.98px) {
    width: 3.25rem;
    height: 3.25rem;
    padding: 0;
  }
}

.assistant-panel {
  position: fixed;
  bottom: 5.1rem;
  inset-inline-end: 1.25rem;
  z-index: 1085;
  width: 400px;
  max-width: calc(100vw - 2rem);
  height: min(610px, calc(100vh - 6.5rem));
  display: flex;
  flex-direction: column;
  background: var(--furnova-bg);
  border: 1px solid var(--furnova-border);
  border-radius: 1rem;
  overflow: hidden;

  @media (max-width: 575.98px) {
    inset-inline: 0.5rem;
    bottom: 0.5rem;
    width: auto;
    max-width: calc(100vw - 1rem);
    height: min(82dvh, 620px);
  }
}

.assistant-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.75rem;
  padding: 0.85rem 1rem;
  background: var(--furnova-primary);
  color: #ffffff;
}

.assistant-avatar {
  width: 2.15rem;
  height: 2.15rem;
  border-radius: 999px;
  background: rgba(184, 155, 122, 0.2);
  color: var(--furnova-secondary);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
}

.assistant-title {
  font-size: 1.05rem;
  color: #ffffff;
}

.assistant-subtitle {
  font-size: 0.72rem;
  color: rgba(255, 255, 255, 0.72);
}

.assistant-icon-btn {
  width: 2rem;
  height: 2rem;
  border: 0;
  border-radius: 0.45rem;
  background: transparent;
  color: rgba(255, 255, 255, 0.8);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  cursor: pointer;

  &:hover {
    background: rgba(255, 255, 255, 0.12);
    color: #ffffff;
  }
}

.assistant-body {
  flex: 1 1 auto;
  overflow-y: auto;
  padding: 1rem;
}

.assistant-welcome {
  display: flex;
  flex-direction: column;
  align-items: center;
  text-align: center;
  padding-top: 0.5rem;
}

.assistant-welcome-badge {
  width: 3rem;
  height: 3rem;
  border-radius: 999px;
  background: var(--furnova-sand);
  color: var(--furnova-secondary-dark);
  display: inline-flex;
  align-items: center;
  justify-content: center;
  font-size: 1.25rem;
  margin-bottom: 0.75rem;
}

.assistant-starter-chip {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  width: 100%;
  padding: 0.65rem 0.85rem;
  border: 1px solid var(--furnova-border);
  border-radius: 0.65rem;
  background: #ffffff;
  color: var(--furnova-primary);
  font-size: 0.84rem;
  text-align: start;
  cursor: pointer;
  transition: border-color 0.2s ease, background-color 0.2s ease;

  &:hover {
    border-color: var(--furnova-secondary);
    background: var(--furnova-sand);
  }
}

.assistant-msg-group {
  display: flex;
  flex-direction: column;
  gap: 0.55rem;

  &.is-user {
    align-items: flex-end;
  }

  &.is-assistant {
    align-items: flex-start;
  }
}

.assistant-bubble {
  max-width: 90%;
  padding: 0.65rem 0.9rem;
  border-radius: 0.85rem;
  font-size: 0.87rem;
  line-height: 1.5;

  &.bubble-user {
    background: var(--furnova-primary);
    color: #ffffff;
    border-end-end-radius: 0.25rem;
  }

  &.bubble-bot {
    background: #ffffff;
    color: var(--furnova-primary);
    border: 1px solid var(--furnova-border);
    border-end-start-radius: 0.25rem;
  }
}

.assistant-line:last-child {
  margin-bottom: 0 !important;
}

.assistant-cards-stack {
  display: flex;
  flex-direction: column;
  gap: 0.5rem;
  width: 100%;
}

.assistant-product-card {
  display: flex;
  align-items: center;
  gap: 0.65rem;
  padding: 0.55rem;
  background: #ffffff;
  border: 1px solid var(--furnova-border);
  border-radius: 0.7rem;
}

.assistant-product-thumb {
  width: 3.4rem;
  height: 3.4rem;
  border-radius: 0.45rem;
  overflow: hidden;
  background: var(--furnova-sand);

  img {
    width: 100%;
    height: 100%;
    object-fit: cover;
  }
}

.assistant-product-name {
  font-size: 0.83rem;
  font-weight: 600;
  color: var(--furnova-primary);
  text-decoration: none;

  &:hover {
    color: var(--furnova-secondary-dark);
  }
}

.assistant-product-meta {
  font-size: 0.72rem;
  color: var(--furnova-muted);
}

.assistant-old-price {
  font-size: 0.7rem;
}

.assistant-mini-btn {
  padding: 0.2rem 0.55rem;
  font-size: 0.72rem;
}

.assistant-bundle-card {
  width: 100%;
  padding: 0.8rem;
  background: #ffffff;
  border: 1px solid rgba(184, 155, 122, 0.55);
  border-inline-start: 3px solid var(--furnova-secondary);
  border-radius: 0.75rem;
}

.assistant-budget-warn {
  font-size: 0.74rem;
  color: #8a5a14;
  background: #fdf6ea;
  padding: 0.35rem 0.55rem;
  border-radius: 0.45rem;
}

.assistant-bundle-row {
  display: flex;
  align-items: center;
  gap: 0.55rem;
  padding-bottom: 0.45rem;
  border-bottom: 1px solid #f2eee6;

  &:last-child {
    padding-bottom: 0;
    border-bottom: 0;
  }
}

.assistant-bundle-thumb {
  width: 2.5rem;
  height: 2.5rem;
  border-radius: 0.4rem;
  object-fit: cover;
  background: var(--furnova-sand);
}

.assistant-bundle-footer {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 0.5rem;
  padding-top: 0.6rem;
  border-top: 1px solid var(--furnova-border);
}

.assistant-suggestion-pill {
  padding: 0.28rem 0.65rem;
  border: 1px solid var(--furnova-border);
  border-radius: 999px;
  background: var(--furnova-sand);
  color: var(--furnova-primary);
  font-size: 0.74rem;
  cursor: pointer;

  &:hover {
    border-color: var(--furnova-secondary);
    background: #e6dfd2;
  }
}

.assistant-footer {
  display: flex;
  align-items: center;
  gap: 0.5rem;
  padding: 0.75rem;
  background: #ffffff;
  border-top: 1px solid var(--furnova-border);
}

.assistant-input {
  font-size: 0.88rem;
  padding: 0.5rem 0.75rem;
}

.assistant-send-btn {
  padding: 0.5rem 0.85rem;
}
</style>
