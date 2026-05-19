<script setup>
import { ref } from 'vue'

defineProps({ result: Object })
const emit = defineEmits(['export'])
const format = ref('')

function onExportChange() {
  if (format.value) {
    emit('export', format.value)
    format.value = ''
  }
}

function scoreLevel(score) {
  if (score >= 7) return 'hot'
  if (score >= 4) return 'warm'
  return 'cool'
}

function formatTime(time) {
  if (!time) return ''
  return new Date(time).toLocaleString('zh-CN')
}
</script>

<template>
  <div class="result-card">
    <div class="title-row">
      <h2 class="result-title">{{ result.title }}</h2>
      <select class="export-select" v-model="format" @change="onExportChange">
        <option value="">导出</option>
        <option value="txt">TXT</option>
        <option value="word">Word</option>
      </select>
    </div>

    <div class="info-row">
      <span class="category-tag">{{ result.category }}</span>
      <span v-if="result.createTime" class="time-text">{{ formatTime(result.createTime) }}</span>
    </div>

    <section class="section">
      <h3>核心摘要</h3>
      <p>{{ result.summary }}</p>
    </section>

    <section class="section">
      <h3>影响评估</h3>
      <div class="score-row">
        <div class="score-circle" :class="scoreLevel(result.hotScore)">
          {{ result.hotScore }}<span class="score-max">/10</span>
        </div>
        <p class="hot-reason">{{ result.hotReason }}</p>
      </div>
    </section>

    <section class="section">
      <h3>原始投稿</h3>
      <blockquote>{{ result.originalText }}</blockquote>
    </section>
  </div>
</template>

<style scoped>
.result-card {
  background: var(--surface);
  border-radius: var(--radius);
  padding: 28px;
  border: 1px solid var(--border-light);
  box-shadow: var(--shadow);
  margin-top: 24px;
  animation: fadeUp 0.35s ease;
}

@keyframes fadeUp {
  from { opacity: 0; transform: translateY(12px); }
  to   { opacity: 1; transform: translateY(0); }
}

.title-row {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  margin-bottom: 12px;
}

.result-title {
  font-size: 22px;
  color: var(--text);
  margin: 0;
  font-weight: 700;
}

.export-select {
  flex-shrink: 0;
  padding: 6px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 13px;
  color: var(--text-secondary);
  background: var(--surface);
  cursor: pointer;
  outline: none;
  margin-top: 2px;
}

.export-select:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-light);
}

.info-row {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 20px;
}

.category-tag {
  display: inline-block;
  background: var(--accent-light);
  color: var(--accent);
  padding: 3px 14px;
  border-radius: 20px;
  font-size: 13px;
  font-weight: 500;
}

.time-text {
  font-size: 13px;
  color: var(--text-muted);
}

.section {
  margin-top: 24px;
}

.section h3 {
  font-size: 13px;
  color: var(--text-muted);
  margin: 0 0 10px;
  text-transform: uppercase;
  letter-spacing: 1px;
  font-weight: 600;
}

.section p {
  margin: 0;
  line-height: 1.75;
  color: var(--text);
}

.score-row {
  display: flex;
  align-items: flex-start;
  gap: 16px;
}

.score-circle {
  width: 50px;
  height: 50px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  font-size: 19px;
  font-weight: 700;
  color: #fff;
  flex-shrink: 0;
}

.score-circle.hot  { background: var(--red); }
.score-circle.warm { background: var(--amber); }
.score-circle.cool { background: #9ca3af; }

.score-max {
  font-size: 11px;
  font-weight: 400;
  opacity: 0.85;
}

.hot-reason {
  margin: 0;
  line-height: 1.65;
  color: var(--text-secondary);
  padding-top: 2px;
}

blockquote {
  margin: 0;
  padding: 14px 18px;
  background: var(--bg);
  border-left: 3px solid var(--border);
  border-radius: 0 var(--radius-sm) var(--radius-sm) 0;
  color: var(--text-secondary);
  font-size: 14px;
  line-height: 1.7;
  white-space: pre-wrap;
}
</style>
