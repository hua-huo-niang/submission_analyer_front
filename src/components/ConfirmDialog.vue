<script setup>
defineProps({
  show: Boolean,
  title: { type: String, default: '确认操作' },
  message: { type: String, default: '' },
  confirmText: { type: String, default: '确定' },
  cancelText: { type: String, default: '取消' },
  danger: Boolean
})

const emit = defineEmits(['confirm', 'cancel'])
</script>

<template>
  <Teleport to="body">
    <div v-if="show" class="overlay" @click.self="$emit('cancel')">
      <div class="dialog">
        <h3 class="dialog-title">{{ title }}</h3>
        <p v-if="message" class="dialog-message">{{ message }}</p>
        <slot />
        <div class="dialog-actions">
          <button v-if="cancelText" class="btn-cancel" @click="$emit('cancel')">{{ cancelText }}</button>
          <button
            class="btn-confirm"
            :class="{ danger }"
            @click="$emit('confirm')"
          >{{ confirmText }}</button>
        </div>
      </div>
    </div>
  </Teleport>
</template>

<style scoped>
.overlay {
  position: fixed;
  inset: 0;
  background: rgba(28,25,23,0.4);
  backdrop-filter: blur(2px);
  display: flex;
  align-items: center;
  justify-content: center;
  z-index: 1000;
  animation: fadeIn 0.15s ease;
}

@keyframes fadeIn {
  from { opacity: 0; }
}

.dialog {
  background: var(--surface);
  border-radius: var(--radius);
  padding: 28px;
  min-width: 340px;
  max-width: 440px;
  box-shadow: 0 8px 40px rgba(28,25,23,0.18);
  animation: scaleIn 0.18s ease;
}

@keyframes scaleIn {
  from { opacity: 0; transform: scale(0.94); }
}

.dialog-title {
  margin: 0 0 10px;
  font-size: 17px;
  font-weight: 700;
  color: var(--text);
}

.dialog-message {
  margin: 0;
  font-size: 14px;
  color: var(--text-secondary);
  line-height: 1.6;
}

.dialog-actions {
  display: flex;
  justify-content: flex-end;
  gap: 10px;
  margin-top: 24px;
}

.btn-cancel,
.btn-confirm {
  padding: 8px 20px;
  border-radius: var(--radius-sm);
  font-size: 14px;
  font-weight: 500;
  cursor: pointer;
  transition: background 0.15s;
}

.btn-cancel {
  border: 1px solid var(--border);
  background: var(--surface);
  color: var(--text-secondary);
}

.btn-cancel:hover { background: var(--bg); }

.btn-confirm {
  border: none;
  background: var(--accent);
  color: #fff;
}

.btn-confirm:hover { background: #3b5de7; }

.btn-confirm.danger {
  background: var(--red);
}

.btn-confirm.danger:hover { background: #dc2626; }
</style>
