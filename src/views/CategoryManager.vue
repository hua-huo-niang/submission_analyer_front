<script setup>
import { ref, onMounted } from 'vue'
import ConfirmDialog from '../components/ConfirmDialog.vue'

const categories = ref([])
const loading = ref(false)
const editing = ref(null)
const newName = ref('')
const editName = ref('')
const dialog = ref({ show: false, title: '', message: '', danger: false, onConfirm: null })

onMounted(() => loadCategories())

async function loadCategories() {
  loading.value = true
  try {
    const res = await fetch('/api/categories')
    const json = await res.json()
    categories.value = json.data || []
  } finally {
    loading.value = false
  }
}

function showAlert(title, message) {
  dialog.value = { show: true, title, message, danger: false, onConfirm: () => {} }
}

function showConfirm(title, message, onConfirm) {
  dialog.value = { show: true, title, message, danger: true, onConfirm }
}

function closeDialog() { dialog.value.show = false }

async function addCategory() {
  if (!newName.value.trim()) return
  const res = await fetch('/api/categories', {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: newName.value.trim() })
  })
  const json = await res.json()
  if (json.code === 200) {
    newName.value = ''
    await loadCategories()
  } else {
    showAlert('操作失败', json.message)
  }
}

function startEdit(cat) {
  editing.value = cat.id
  editName.value = cat.name
}

async function saveEdit(id) {
  if (!editName.value.trim()) return
  const res = await fetch(`/api/categories/${id}`, {
    method: 'PUT',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ name: editName.value.trim() })
  })
  const json = await res.json()
  if (json.code === 200) {
    editing.value = null
    await loadCategories()
  } else {
    showAlert('操作失败', json.message)
  }
}

function requestDelete(id) {
  showConfirm('删除确认', '确定删除该分类吗？', async () => {
    const res = await fetch(`/api/categories/${id}`, { method: 'DELETE' })
    const json = await res.json()
    if (json.code === 200) {
      await loadCategories()
    } else {
      showAlert('操作失败', json.message)
    }
  })
}
</script>

<template>
  <div class="category-page">
    <header class="page-header">
      <h1>分类管理</h1>
      <p>配置事件分类，修改后 AI 分析即时生效</p>
    </header>

    <div class="add-row">
      <input
        v-model="newName" placeholder="输入新分类名称"
        @keyup.enter="addCategory"
      />
      <button class="btn-primary" @click="addCategory">添加</button>
    </div>

    <div v-if="loading" class="loading">加载中...</div>

    <div v-else class="category-list">
      <div v-for="cat in categories" :key="cat.id" class="category-item">
        <template v-if="editing === cat.id">
          <input v-model="editName"
            @keyup.enter="saveEdit(cat.id)"
            @keyup.escape="editing = null"
            class="edit-input"
          />
          <div class="actions">
            <button class="btn-save" @click="saveEdit(cat.id)">保存</button>
            <button class="btn-cancel" @click="editing = null">取消</button>
          </div>
        </template>
        <template v-else>
          <span class="cat-name">{{ cat.name }}</span>
          <div class="actions">
            <button class="btn-edit" @click="startEdit(cat)">编辑</button>
            <button class="btn-delete" @click="requestDelete(cat.id)">删除</button>
          </div>
        </template>
      </div>
      <div v-if="categories.length === 0" class="empty">暂无分类</div>
    </div>

    <ConfirmDialog
      :show="dialog.show"
      :title="dialog.title"
      :message="dialog.message"
      :danger="dialog.danger"
      :confirm-text="dialog.danger ? '删除' : '知道了'"
      :cancel-text="dialog.danger ? '取消' : ''"
      @confirm="dialog.onConfirm(); closeDialog()"
      @cancel="closeDialog()"
    />
  </div>
</template>

<style scoped>
.category-page {
  max-width: 560px;
  margin: 0 auto;
  padding: 40px 24px 64px;
}

.page-header {
  margin-bottom: 24px;
}

.page-header h1 {
  font-size: 26px;
  font-weight: 700;
  color: var(--text);
  margin: 0 0 6px;
}

.page-header p {
  color: var(--text-muted);
  font-size: 14px;
  margin: 0;
}

.add-row {
  display: flex;
  gap: 10px;
  margin-bottom: 20px;
}

.add-row input {
  flex: 1;
  padding: 10px 14px;
  border: 1px solid var(--border);
  border-radius: var(--radius-sm);
  font-size: 15px;
  background: var(--surface);
  color: var(--text);
}

.add-row input:focus {
  outline: none;
  border-color: var(--accent);
  box-shadow: 0 0 0 3px var(--accent-light);
}

.btn-primary {
  padding: 10px 22px;
  background: var(--accent);
  color: #fff;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
}

.btn-primary:hover { background: #3b5de7; }

.category-list {
  background: var(--surface);
  border-radius: var(--radius);
  border: 1px solid var(--border-light);
  box-shadow: var(--shadow);
  overflow: hidden;
}

.category-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 15px 20px;
  border-bottom: 1px solid var(--border-light);
}

.category-item:last-child { border-bottom: none; }

.cat-name {
  font-size: 15px;
  color: var(--text);
  font-weight: 500;
}

.actions { display: flex; gap: 8px; }

.actions button {
  padding: 5px 14px;
  border: none;
  border-radius: var(--radius-sm);
  font-size: 13px;
  cursor: pointer;
  transition: background 0.15s;
}

.btn-edit   { background: var(--accent-light); color: var(--accent); }
.btn-edit:hover   { background: #dde4ff; }
.btn-delete { background: var(--red-light); color: var(--red); }
.btn-delete:hover { background: #fee2e2; }
.btn-save   { background: #dcfce7; color: #16a34a; }
.btn-save:hover   { background: #bbf7d0; }
.btn-cancel  { background: #f5f5f4; color: var(--text-secondary); }
.btn-cancel:hover { background: #e7e5e4; }

.edit-input {
  padding: 8px 12px;
  border: 1px solid var(--accent);
  border-radius: var(--radius-sm);
  font-size: 14px;
  flex: 1;
  margin-right: 12px;
  outline: none;
}

.empty, .loading { text-align: center; padding: 32px; color: var(--text-muted); font-size: 14px; }
</style>
