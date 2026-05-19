<script setup>
import { ref, onMounted, computed, watch } from 'vue'
import AnalyzerForm from '../components/AnalyzerForm.vue'
import ResultDisplay from '../components/ResultDisplay.vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'

// --- 分析表单 ---
const analyzing = ref(false)
const analyzeError = ref('')
const processingIds = ref(new Set())
const pollTimers = {}

async function handleAnalyze(text) {
  analyzing.value = true
  analyzeError.value = ''
  try {
    const res = await fetch('/api/analyze', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ text })
    })
    const json = await res.json()
    if (json.code !== 200) throw new Error(json.message || '提交失败')
    const taskId = json.data
    processingIds.value = new Set([...processingIds.value, taskId])
    if (records.value.length >= pageSize) records.value.pop()
    records.value.unshift({
      id: taskId,
      originalText: text,
      status: 'PROCESSING',
      createTime: new Date().toISOString()
    })
    startPolling(taskId)
    switchToForm()
  } catch (e) {
    analyzeError.value = e.message || '请求失败'
  } finally { analyzing.value = false }
}

function startPolling(taskId) {
  pollTimers[taskId] = setInterval(async () => {
    try {
      const res = await fetch(`/api/analyze/${taskId}/status`)
      const json = await res.json()
      if (json.code !== 200) return

      const record = json.data
      const idx = records.value.findIndex(r => r.id === record.id)
      if (idx >= 0) {
        records.value[idx] = record
      }

      if (record.status === 'SUCCESS' || record.status === 'FAILED') {
        clearPolling(taskId)
      }
    } catch { /* ignore */ }
  }, 2000)
}

function clearPolling(taskId) {
  clearInterval(pollTimers[taskId])
  delete pollTimers[taskId]
  const next = new Set(processingIds.value)
  next.delete(taskId)
  processingIds.value = next
}

function switchToForm() {
  mode.value = 'form'
  selected.value = null
  analyzeError.value = ''
}

async function handleExport(format) {
  const data = selected.value
  if (!data) return
  const endpoint = format === 'txt' ? '/api/export/txt' : '/api/export/word'
  const res = await fetch(endpoint, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  })
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url
  a.download = (data.title || 'report') + '.' + format
  a.click()
  URL.revokeObjectURL(url)
}

// --- 历史列表 ---
const records = ref([])
const histLoading = ref(false)
const currentPage = ref(1)
const total = ref(0)
const pageSize = 8
const sort = ref('create_time')
const keyword = ref('')
const allCategories = ref([])
const checkedCategories = ref([])

onMounted(async () => {
  await loadCategories()
  loadRecords()
})

async function loadCategories() {
  try {
    const res = await fetch('/api/categories')
    const json = await res.json()
    allCategories.value = (json.data || []).map(c => c.name)
  } catch { /* ignore */ }
}

async function loadRecords() {
  histLoading.value = true
  try {
    let url = `/api/records?page=${currentPage.value}&size=${pageSize}&sort=${sort.value}`
    if (checkedCategories.value.length > 0) {
      url += '&categories=' + checkedCategories.value.join(',')
    }
    if (keyword.value.trim()) {
      url += '&keyword=' + encodeURIComponent(keyword.value.trim())
    }
    const res = await fetch(url)
    const json = await res.json()
    if (json.code === 200) {
      records.value = json.data.records || []
      total.value = json.data.total || 0
    }
  } finally { histLoading.value = false }
}

watch(sort, () => { currentPage.value = 1; loadRecords() })
watch(checkedCategories, () => { currentPage.value = 1; loadRecords() }, { deep: true })
watch(keyword, debounceSearch)

let searchTimer = null
function debounceSearch() {
  clearTimeout(searchTimer)
  searchTimer = setTimeout(() => { currentPage.value = 1; loadRecords() }, 300)
}

function toggleCategory(name) {
  const idx = checkedCategories.value.indexOf(name)
  if (idx >= 0) checkedCategories.value.splice(idx, 1)
  else checkedCategories.value.push(name)
}

function goPage(page) { currentPage.value = page; loadRecords() }

// --- 右侧模式切换 ---
const mode = ref('form') // 'form' | 'detail'
const selected = ref(null)

function selectRecord(rec) {
  selected.value = rec
  mode.value = 'detail'
}

// --- 删除 ---
const dialog = ref({ show: false, title: '', message: '', danger: false, onConfirm: null })

function requestDelete(id) {
  dialog.value = {
    show: true,
    title: '删除确认',
    message: '确定删除该分析记录吗？',
    danger: true,
    onConfirm: async () => {
      await fetch(`/api/records/${id}`, { method: 'DELETE' })
      if (selected.value?.id === id) { selected.value = null; mode.value = 'form' }
      loadRecords()
    }
  }
}

function closeDialog() { dialog.value.show = false }

const totalPages = computed(() => Math.ceil(total.value / pageSize))

function formatTime(time) {
  if (!time) return ''
  const d = new Date(time)
  return `${d.getMonth() + 1}/${d.getDate()} ${String(d.getHours()).padStart(2,'0')}:${String(d.getMinutes()).padStart(2,'0')}`
}
</script>

<template>
  <div class="workspace">
    <!-- 左侧：历史列表 -->
    <div class="left-panel">
      <div class="panel-head">
        <h2>分析历史</h2>
        <button class="new-btn" @click="switchToForm">+ 新建</button>
      </div>

      <!-- 筛选 -->
      <div class="filter-bar">
        <input
          v-model="keyword"
          class="search-input"
          placeholder="搜索标题或原文..."
        />
        <div class="sort-row">
          <span class="flabel">排序</span>
          <button class="sort-btn" :class="{ active: sort === 'create_time' }" @click="sort = 'create_time'">时间</button>
          <button class="sort-btn" :class="{ active: sort === 'hot_score' }" @click="sort = 'hot_score'">热度</button>
        </div>
        <div class="filter-row" v-if="allCategories.length > 0">
          <span class="flabel">分类</span>
          <label v-for="cat in allCategories" :key="cat" class="checkbox-item">
            <input type="checkbox" :value="cat" :checked="checkedCategories.includes(cat)" @change="toggleCategory(cat)" />
            <span class="checkmark"></span>
            {{ cat }}
          </label>
        </div>
      </div>

      <div class="record-list" v-if="!histLoading">
        <div
          v-for="rec in records" :key="rec.id"
          class="record-item"
          :class="{ active: selected?.id === rec.id, 'is-processing': rec.status === 'PROCESSING', 'is-failed': rec.status === 'FAILED' }"
          @click="rec.status === 'SUCCESS' && selectRecord(rec)"
        >
          <div class="item-top">
            <span class="item-title">{{ rec.title || '处理中...' }}</span>
            <button v-if="rec.status !== 'PROCESSING'" class="item-delete" @click.stop="requestDelete(rec.id)">
              <svg width="11" height="11" viewBox="0 0 12 12"><path d="M3 3.5L9 8.5M9 3.5L3 8.5" stroke="currentColor" stroke-width="1.5" stroke-linecap="round"/></svg>
            </button>
          </div>
          <div class="item-meta">
            <template v-if="rec.status === 'PROCESSING'">
<!--              <span class="item-status-text processing">分析中</span>-->
              <span class="mini-spinner"></span>
            </template>
            <template v-else-if="rec.status === 'FAILED'">
              <span class="item-status-text failed">失败</span>
              <span class="item-time">{{ formatTime(rec.createTime) }}</span>
            </template>
            <template v-else>
              <span class="item-category">{{ rec.category }}</span>
              <span class="item-score" :class="scoreClass(rec.hotScore)">{{ rec.hotScore }}分</span>
              <span class="item-time">{{ formatTime(rec.createTime) }}</span>
              <span class="done-check" title="已完成">✓</span>
            </template>
          </div>
        </div>
        <div v-if="records.length === 0" class="empty">暂无记录</div>
      </div>
      <div v-else class="loading-state">加载中...</div>

      <div v-if="totalPages > 1" class="pagination">
        <button :disabled="currentPage <= 1" @click="goPage(currentPage - 1)">上一页</button>
        <span class="page-info">{{ currentPage }} / {{ totalPages }}</span>
        <button :disabled="currentPage >= totalPages" @click="goPage(currentPage + 1)">下一页</button>
      </div>
    </div>

    <!-- 右侧：内容区 -->
    <div class="right-panel">
      <Transition name="slide" mode="out-in">
        <div v-if="mode === 'form'" key="form" class="form-area">
          <header class="section-header">
            <h1>投稿分析</h1>
            <p>粘贴投稿内容，AI 自动分类、摘要、评估影响</p>
          </header>
          <AnalyzerForm @analyze="handleAnalyze" :loading="analyzing" />
          <div v-if="analyzeError" class="error-msg">{{ analyzeError }}</div>
        </div>

        <div v-else-if="mode === 'detail' && selected" key="detail" class="detail-area">
          <ResultDisplay :result="selected" @export="handleExport" />
        </div>
      </Transition>
    </div>

    <ConfirmDialog
      :show="dialog.show" :title="dialog.title" :message="dialog.message"
      :danger="dialog.danger"
      @confirm="dialog.onConfirm(); closeDialog()"
      @cancel="closeDialog()"
    />
  </div>
</template>

<script>
function scoreClass(score) {
  if (score >= 7) return 'hot'
  if (score >= 4) return 'warm'
  return 'cool'
}
</script>

<style scoped>
.workspace {
  display: flex;
  height: calc(100vh - 0px);
}

/* ===== 左侧面板 ===== */
.left-panel {
  width: 330px;
  flex-shrink: 0;
  border-right: 1px solid var(--border);
  background: var(--surface);
  display: flex;
  flex-direction: column;
}

.panel-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 18px 18px 14px;
  border-bottom: 1px solid var(--border-light);
}

.panel-head h2 {
  margin: 0;
  font-size: 17px;
  font-weight: 700;
  color: var(--text);
}

.new-btn {
  padding: 5px 14px;
  border: 1px solid var(--accent);
  background: var(--surface);
  color: var(--accent);
  border-radius: var(--radius-sm);
  font-size: 13px;
  cursor: pointer;
  font-weight: 500;
  transition: all 0.12s;
}

.new-btn:hover { background: var(--accent); color: #fff; }

/* Filter */
.filter-bar {
  padding: 10px 14px;
  border-bottom: 1px solid var(--border-light);
}

.search-input {
  width: 100%;
  padding: 7px 10px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 12px;
  color: var(--text);
  background: var(--bg);
  margin-bottom: 8px;
  outline: none;
}

.search-input:focus {
  border-color: var(--accent);
  box-shadow: 0 0 0 2px var(--accent-light);
}

.search-input::placeholder { color: var(--text-muted); }

.flabel {
  font-size: 11px;
  color: var(--text-muted);
  text-transform: uppercase;
  letter-spacing: 0.3px;
  margin-right: 8px;
  flex-shrink: 0;
}

.sort-row {
  display: flex;
  align-items: center;
  margin-bottom: 8px;
}

.sort-btn {
  padding: 2px 10px;
  border: 1px solid var(--border);
  background: var(--surface);
  border-radius: 0;
  font-size: 12px;
  cursor: pointer;
  color: var(--text-secondary);
}

.sort-btn:first-of-type { border-radius: 3px 0 0 3px; }
.sort-btn:last-of-type { border-radius: 0 3px 3px 0; margin-left: -1px; }

.sort-btn.active {
  background: var(--accent);
  color: #fff;
  border-color: var(--accent);
  z-index: 1;
  position: relative;
}

.filter-row {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 4px;
}

.checkbox-item {
  display: flex;
  align-items: center;
  gap: 4px;
  font-size: 11px;
  color: var(--text-secondary);
  cursor: pointer;
  padding: 2px 4px;
  border-radius: 3px;
}

.checkbox-item:hover { background: var(--bg); }

.checkbox-item input[type="checkbox"] {
  appearance: none;
  width: 13px;
  height: 13px;
  border: 1.5px solid var(--border);
  border-radius: 3px;
  cursor: pointer;
  position: relative;
  flex-shrink: 0;
}

.checkbox-item input[type="checkbox"]:checked {
  background: var(--accent);
  border-color: var(--accent);
}

.checkbox-item input[type="checkbox"]:checked::after {
  content: '';
  position: absolute;
  left: 3px;
  top: 1px;
  width: 5px;
  height: 8px;
  border: solid #fff;
  border-width: 0 1.5px 1.5px 0;
  transform: rotate(45deg);
}

/* Records */
.record-list {
  flex: 1;
  overflow-y: auto;
  padding: 6px 10px;
}

.record-item {
  padding: 12px;
  border-radius: var(--radius-sm);
  border-left: 3px solid transparent;
  cursor: pointer;
  margin-bottom: 2px;
  transition: background 0.12s, border-color 0.3s;
}

.record-item:hover  { background: var(--bg); }
.record-item.active {
  background: var(--accent-light);
  border-color: var(--accent);
}
.record-item.active .item-title { color: var(--accent); font-weight: 700; }

.item-top {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 5px;
}

.item-title {
  font-size: 13px;
  font-weight: 600;
  color: var(--text);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  flex: 1;
  padding-right: 6px;
}

.item-delete {
  border: none;
  background: none;
  color: var(--text-muted);
  cursor: pointer;
  padding: 2px;
  flex-shrink: 0;
  opacity: 0;
}

.record-item:hover .item-delete { opacity: 1; }
.item-delete:hover { color: var(--red); }

.item-meta { display: flex; align-items: center; gap: 6px; font-size: 11px; justify-content: flex-end; min-height: 20px; }

.record-item.is-processing {
  cursor: default;
  border-left-color: var(--amber);
}

.record-item.is-failed {
  border-left-color: var(--red);
}

.item-status-text {
  font-size: 11px;
  font-weight: 600;
}

.item-status-text.processing { color: #d97706; }
.item-status-text.failed { color: var(--red); }

.mini-spinner {
  width: 12px;
  height: 12px;
  border: 2px solid #fde68a;
  border-top-color: #d97706;
  border-radius: 50%;
  animation: spin 0.7s linear infinite;
  flex-shrink: 0;
}

.done-check {
  font-size: 10px;
  font-weight: 700;
  color: #16a34a;
  background: #dcfce7;
  width: 16px;
  height: 16px;
  border-radius: 50%;
  display: flex;
  align-items: center;
  justify-content: center;
  flex-shrink: 0;
  margin-left: 2px;
}

.item-category {
  background: var(--accent-light);
  color: var(--accent);
  padding: 1px 7px;
  border-radius: 9px;
  font-weight: 500;
}

.item-score       { font-weight: 600; }
.item-score.hot   { color: var(--red); }
.item-score.warm  { color: var(--amber); }
.item-score.cool  { color: #9ca3af; }

.item-time { color: var(--text-muted); margin-left: auto; }

.empty, .loading-state { text-align: center; padding: 36px; color: var(--text-muted); font-size: 14px; }

.pagination {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 12px;
  border-top: 1px solid var(--border-light);
}

.pagination button {
  padding: 4px 12px;
  border: 1px solid var(--border);
  background: var(--surface);
  border-radius: var(--radius-sm);
  cursor: pointer;
  font-size: 12px;
  color: var(--text-secondary);
}

.pagination button:disabled { opacity: 0.35; cursor: not-allowed; }
.pagination button:hover:not(:disabled) { border-color: var(--accent); color: var(--accent); }
.page-info { font-size: 12px; color: var(--text-muted); }

/* ===== 右侧面板 ===== */
.right-panel {
  flex: 1;
  overflow-y: auto;
  background: var(--bg);
}

.detail-area {
  width: 90%;
  margin: 0 auto;
  padding: 32px 0 64px;
}

.detail-area :deep(.result-card) {
  margin-top: 0;
}

.form-area {
  max-width: 680px;
  margin: 0 auto;
  padding: 48px 32px 64px;
}

.section-header {
  text-align: center;
  margin-bottom: 32px;
}

.section-header h1 {
  font-size: 28px;
  font-weight: 700;
  color: var(--text);
  margin: 0 0 8px;
}

.section-header p {
  color: var(--text-muted);
  font-size: 15px;
  margin: 0;
}

.loading-state {
  display: flex;
  align-items: center;
  justify-content: center;
  gap: 10px;
  padding: 36px;
  color: var(--accent);
  font-size: 15px;
}

.spinner {
  width: 16px;
  height: 16px;
  border: 2px solid var(--accent-light);
  border-top-color: var(--accent);
  border-radius: 50%;
  animation: spin 0.6s linear infinite;
}

@keyframes spin { to { transform: rotate(360deg); } }

.slide-enter-active,
.slide-leave-active {
  transition: all 0.25s ease;
}

.slide-enter-from {
  opacity: 0;
  transform: translateX(24px);
}

.slide-leave-to {
  opacity: 0;
  transform: translateX(-24px);
}

.error-msg {
  background: var(--red-light);
  border: 1px solid #fecaca;
  color: var(--red);
  padding: 12px 18px;
  border-radius: var(--radius-sm);
  margin-top: 16px;
  font-size: 14px;
}
</style>
