import { createRouter, createWebHistory } from 'vue-router'
import AppLayout from '../components/AppLayout.vue'
import AnalyzerView from '../views/AnalyzerView.vue'
import CategoryManager from '../views/CategoryManager.vue'

const routes = [
  {
    path: '/',
    component: AppLayout,
    children: [
      { path: '', component: AnalyzerView },
      { path: 'categories', component: CategoryManager },
      { path: 'stats', component: () => import('../views/StatsView.vue') }
    ]
  }
]

const router = createRouter({
  history: createWebHistory(),
  routes
})

export default router
