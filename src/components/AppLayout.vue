<script setup>
import { useRoute } from 'vue-router'

const route = useRoute()

const navItems = [
  { path: '/', label: '工作台' },
  { path: '/stats', label: '统计看板' },
  { path: '/categories', label: '分类管理' }
]

function isActive(item) {
  if (item.path === '/') return route.path === '/'
  return route.path.startsWith(item.path)
}
</script>

<template>
  <div class="layout">
    <aside class="sidebar">
      <div class="brand">
        <span class="brand-icon">✦</span>
        投稿分析
      </div>
      <nav>
        <router-link
          v-for="item in navItems"
          :key="item.path"
          :to="item.path"
          class="nav-item"
          :class="{ active: isActive(item) }"
        >
          {{ item.label }}
        </router-link>
      </nav>
    </aside>
    <main class="main">
      <router-view />
    </main>
  </div>
</template>

<style scoped>
.layout {
  display: flex;
  min-height: 100vh;
}

.sidebar {
  width: 210px;
  background: var(--sidebar-bg);
  display: flex;
  flex-direction: column;
  flex-shrink: 0;
  padding: 28px 0 0;
}

.brand {
  padding: 0 22px 28px;
  color: #e7e5e2;
  font-size: 17px;
  font-weight: 700;
  letter-spacing: 0.5px;
  display: flex;
  align-items: center;
  gap: 8px;
}

.brand-icon {
  font-size: 18px;
  color: var(--accent);
}

nav {
  display: flex;
  flex-direction: column;
  gap: 2px;
  padding: 0 10px;
}

.nav-item {
  color: var(--sidebar-text);
  text-decoration: none;
  padding: 9px 14px;
  border-radius: 7px;
  font-size: 14px;
  transition: all 0.15s;
}

.nav-item:hover {
  color: #e7e5e2;
  background: rgba(255,255,255,0.05);
}

.nav-item.active {
  color: var(--sidebar-active);
  background: rgba(255,255,255,0.10);
  font-weight: 500;
}

.main {
  flex: 1;
  overflow-y: auto;
}
</style>
