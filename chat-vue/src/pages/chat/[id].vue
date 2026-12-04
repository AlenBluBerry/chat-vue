import type { PolicyMindResponse } from '../../composables/usePolicyMind'
import { usePolicyMind } from '../../composables/usePolicyMind'

<script setup lang="ts">
import { ref, onBeforeUnmount } from 'vue'
import { usePolicyMind } from '../../composables/usePolicyMind'
import type { PolicyMindResponse } from '../../composables/usePolicyMind'

interface ChatMessage {
  id: string
  role: 'user' | 'assistant'
  text: string
  sources?: PolicyMindResponse['sources']
}

const { ask } = usePolicyMind()

const messages = ref<ChatMessage[]>([])
const input = ref('')
const loading = ref(false)
const error = ref('')

let controller: AbortController | null = null

function addMessage(
  role: 'user' | 'assistant',
  text: string,
  sources?: PolicyMindResponse['sources']
) {
  messages.value.push({
    id: crypto.randomUUID(),
    role,
    text,
    sources
  })
}

async function sendMessage() {
  const question = input.value.trim()

  if (!question || loading.value) return

  input.value = ''
  error.value = ''

  addMessage('user', question)

  loading.value = true
  controller = new AbortController()

  const currentController = controller

  try {
    const result = await ask(question, currentController.signal)

    addMessage(
      'assistant',
      result.found
        ? result.answer
        : 'I could not find a relevant passage in the indexed documents.',
      result.sources
    )
  } catch (err) {
    if (currentController.signal.aborted) return

    error.value = err instanceof Error
      ? err.message
      : 'Something went wrong.'

    addMessage('assistant', `Error: ${error.value}`)
  } finally {
    if (controller === currentController) {
      controller = null
      loading.value = false
    }
  }
}

function stop() {
  controller?.abort()
  controller = null
  loading.value = false
}

function clearChat() {
  stop()
  messages.value = []
  error.value = ''
}

onBeforeUnmount(stop)
</script>

<template>
  <main class="chat-container">
    <header class="chat-header">
      <div>
        <h1>PolicyMind</h1>
        <p>Ask questions about your indexed documents</p>
      </div>

      <button class="clear-button" @click="clearChat">
        Clear chat
      </button>
    </header>

    <section class="messages">
      <div v-if="messages.length === 0" class="welcome">
        <h2>How can I help you?</h2>
        <p>Ask a question about your uploaded policy documents.</p>
      </div>

      <article
        v-for="message in messages"
        :key="message.id"
        class="message"
        :class="message.role"
      >
        <strong>
          {{ message.role === 'user' ? 'You' : 'PolicyMind' }}
        </strong>

        <p class="message-text">{{ message.text }}</p>

        <div
          v-if="message.sources?.length"
          class="sources"
        >
          <h3>Sources</h3>

          <div
            v-for="(source, index) in message.sources"
            :key="source.chunk_id"
            class="source-item"
          >
            <strong>{{ index + 1 }}. {{ source.filename }}</strong>
            <p>Page: {{ source.page ?? 'Not specified' }}</p>
            <p>Relevance: {{ source.score.toFixed(3) }}</p>
            <p>{{ source.text }}</p>
          </div>
        </div>
      </article>

      <div v-if="loading" class="loading">
        PolicyMind is searching your documents...
      </div>
    </section>

    <form class="prompt" @submit.prevent="sendMessage">
      <textarea
        v-model="input"
        placeholder="Ask something about your documents..."
        rows="2"
        :disabled="loading"
        @keydown.enter.exact.prevent="sendMessage"
      />

      <button
        v-if="!loading"
        type="submit"
        :disabled="!input.trim()"
      >
        Send
      </button>

      <button
        v-else
        type="button"
        @click="stop"
      >
        Stop
      </button>
    </form>
  </main>
</template>

<style scoped>
.chat-container {
  display: flex;
  flex-direction: column;
  height: calc(100vh - 2rem);
  max-width: 900px;
  margin: 1rem auto;
  padding: 1rem;
  gap: 1rem;
}

.chat-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
  border-bottom: 1px solid var(--ui-border, #ddd);
  padding-bottom: 1rem;
}

.chat-header h1 {
  font-size: 1.5rem;
  font-weight: 700;
}

.chat-header p {
  color: var(--ui-text-muted, #888);
  font-size: 0.875rem;
}

.messages {
  flex: 1;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
  gap: 1rem;
  padding: 0.5rem;
}

.welcome {
  margin: auto;
  text-align: center;
}

.message {
  max-width: 85%;
  padding: 1rem;
  border-radius: 12px;
  background: var(--ui-bg-elevated, #f2f2f2);
}

.message.user {
  align-self: flex-end;
  background: var(--ui-bg-accented, #e5e5e5);
}

.message.assistant {
  align-self: flex-start;
}

.message-text {
  white-space: pre-wrap;
  overflow-wrap: anywhere;
  margin-top: 0.5rem;
}

.sources {
  margin-top: 1rem;
  border-top: 1px solid var(--ui-border, #ccc);
  padding-top: 0.75rem;
}

.sources h3 {
  font-weight: 700;
  margin-bottom: 0.5rem;
}

.source-item {
  padding: 0.75rem;
  margin-top: 0.5rem;
  border: 1px solid var(--ui-border, #ccc);
  border-radius: 8px;
  font-size: 0.875rem;
}

.loading {
  color: var(--ui-text-muted, #888);
  text-align: center;
}

.prompt {
  display: flex;
  gap: 0.75rem;
  align-items: center;
  border: 1px solid var(--ui-border, #ccc);
  border-radius: 12px;
  padding: 0.75rem;
}

.prompt textarea {
  flex: 1;
  resize: vertical;
  border: none;
  outline: none;
  background: transparent;
  color: inherit;
}

button {
  padding: 0.6rem 1rem;
  border-radius: 8px;
  background: var(--ui-primary, #2563eb);
  color: white;
  cursor: pointer;
}

button:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.clear-button {
  background: transparent;
  color: inherit;
  border: 1px solid var(--ui-border, #ccc);
}
</style>
