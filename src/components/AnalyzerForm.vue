<script setup>
import { ref } from 'vue'

const props = defineProps({ loading: Boolean })
const emit = defineEmits(['analyze'])
const text = ref('')

function submit() {
  if (!text.value.trim()) return
  emit('analyze', text.value.trim())
  text.value = ''
}
</script>

<template>
  <div class="form-card">
    <textarea
      v-model="text"
      placeholder="在此粘贴投稿内容，支持微信 / 小红书 / 抖音等平台的文字内容"
      rows="7"
      :disabled="loading"
    ></textarea>
    <button
      class="submit-btn"
      :disabled="loading || !text.trim()"
      @click="submit"
    >
      <template v-if="loading">
        <span class="spinner"></span>
        分析中...
      </template>
      <template v-else>
        开始分析
      </template>
    </button>
  </div>
</template>

<style scoped>
.form-card {
  background: var(--surface);
  border-radius: var(--radius);
  padding: 24px;
  box-shadow: var(--shadow);
  border: 1px solid var(--border-light);
}

textarea {
  width: 100%;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  padding: 14px 16px;
  font-size: 15px;
  line-height: 1.7;
  resize: vertical;
  box-sizing: border-box;
  transition: border-color 0.2s, box-shadow 0.2s;
  background: var(--bg);
  color: var(--text);
}

textarea:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-light);
}

textarea::placeholder {
  color: var(--text-muted);
}

.submit-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  gap: 8px;
  margin-top: 14px;
  padding: 10px 32px;
  background: var(--accent);
  color: #fff;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 15px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.2s, opacity 0.2s;
}

.submit-btn:hover:not(:disabled) {
  background: #3b5de7;
}

.submit-btn:disabled {
  opacity: 0.5;
  cursor: not-allowed;
}

.spinner {
  width: 14px;
  height: 14px;
  border: 2px solid rgba(255,255,255,0.3);
  border-top-color: #fff;
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin {
  to { transform: rotate(360deg); }
}
</style>
