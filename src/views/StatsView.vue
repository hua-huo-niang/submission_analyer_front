<script setup>
import { ref, onMounted, nextTick } from 'vue'
import * as echarts from 'echarts/core'
import { PieChart, BarChart, LineChart } from 'echarts/charts'
import { TitleComponent, TooltipComponent, LegendComponent, GridComponent } from 'echarts/components'
import { CanvasRenderer } from 'echarts/renderers'

echarts.use([PieChart, BarChart, LineChart, TitleComponent, TooltipComponent, LegendComponent, GridComponent, CanvasRenderer])

const stats = ref(null)
const loading = ref(true)
const donutRef = ref(null)
const barRef = ref(null)
const lineRef = ref(null)

onMounted(async () => {
  try {
    const res = await fetch('/api/stats')
    const json = await res.json()
    if (json.code === 200) {
      stats.value = json.data
      await nextTick()
      setTimeout(renderCharts, 50)
    }
  } finally { loading.value = false }
})

const COLORS = ['#4f6ef7', '#f59e0b', '#16a34a', '#ef4444', '#8b5cf6', '#ec4899']

function renderCharts() {
  if (!stats.value) return

  // 分类分布 环形图
  if (donutRef.value) {
    const catData = stats.value.categoryDistribution || []
    const chart = echarts.init(donutRef.value)
    chart.setOption({
      tooltip: { trigger: 'item', formatter: '{b}: {c} ({d}%)' },
      series: [{
        type: 'pie',
        radius: ['55%', '80%'],
        center: ['50%', '50%'],
        itemStyle: { borderRadius: 4, borderColor: '#fff', borderWidth: 3 },
        label: { show: false },
        emphasis: { label: { show: true, fontSize: 14, fontWeight: 'bold' } },
        data: catData.map((d, i) => ({ name: d.name, value: d.count, itemStyle: { color: COLORS[i % COLORS.length] } }))
      }]
    })
  }

  // 热度分布 柱状图
  if (barRef.value) {
    const scoreData = stats.value.scoreDistribution || []
    const chart = echarts.init(barRef.value)
    chart.setOption({
      tooltip: { trigger: 'axis' },
      grid: { left: 40, right: 20, top: 10, bottom: 24 },
      xAxis: {
        type: 'category',
        data: scoreData.map(d => d.range + '分'),
        axisLine: { lineStyle: { color: '#e7e5e2' } },
        axisTick: { show: false },
        axisLabel: { color: '#78716c', fontSize: 12 }
      },
      yAxis: {
        type: 'value',
        splitLine: { lineStyle: { color: '#f0ede8' } },
        axisLabel: { color: '#a8a29e', fontSize: 11 }
      },
      series: [{
        type: 'bar',
        data: scoreData.map((d, i) => ({
          value: d.count,
          itemStyle: {
            color: new echarts.graphic.LinearGradient(0, 0, 0, 1, [
              { offset: 0, color: COLORS[i % COLORS.length] },
              { offset: 1, color: COLORS[i % COLORS.length] + '88' }
            ]),
            borderRadius: [6, 6, 0, 0]
          }
        })),
        barWidth: '50%'
      }]
    })
  }

  // 日趋势 折线图
  if (lineRef.value) {
    const trend = stats.value.dailyTrend || []
    const chart = echarts.init(lineRef.value)
    chart.setOption({
      tooltip: { trigger: 'axis' },
      legend: { bottom: 0, textStyle: { color: '#78716c', fontSize: 12 }, data: ['分析量', '均分'] },
      grid: { left: 40, right: 50, top: 16, bottom: 36 },
      xAxis: {
        type: 'category',
        data: trend.map(d => d.date.slice(5)),
        axisLine: { lineStyle: { color: '#e7e5e2' } },
        axisTick: { show: false },
        axisLabel: { color: '#78716c', fontSize: 11 }
      },
      yAxis: [{
        type: 'value',
        name: '条',
        nameTextStyle: { color: '#a8a29e', fontSize: 11 },
        splitLine: { lineStyle: { color: '#f0ede8' } },
        axisLabel: { color: '#a8a29e', fontSize: 11 }
      }, {
        type: 'value',
        name: '分',
        min: 0,
        max: 10,
        nameTextStyle: { color: '#a8a29e', fontSize: 11 },
        splitLine: { show: false },
        axisLabel: { color: '#a8a29e', fontSize: 11 }
      }],
      series: [{
        name: '分析量',
        type: 'bar',
        data: trend.map(d => d.count),
        itemStyle: { color: '#4f6ef7', borderRadius: [4, 4, 0, 0] },
        barWidth: 16
      }, {
        name: '均分',
        type: 'line',
        yAxisIndex: 1,
        data: trend.map(d => d.avgScore),
        lineStyle: { color: '#f59e0b', width: 2 },
        itemStyle: { color: '#f59e0b' },
        symbol: 'circle',
        symbolSize: 6,
        smooth: true
      }]
    })
  }
}
</script>

<template>
  <div class="stats-page">
    <h1>统计看板</h1>

    <div v-if="loading" class="loading">加载中...</div>

    <template v-else-if="stats">
      <div class="overview">
        <div class="stat-card">
          <span class="stat-num">{{ stats.totalCount }}</span>
          <span class="stat-label">总分析量</span>
        </div>
        <div class="stat-card">
          <span class="stat-num">{{ stats.todayCount }}</span>
          <span class="stat-label">今日新增</span>
        </div>
      </div>

      <div class="charts-row">
        <div class="chart-card">
          <h3>分类分布</h3>
          <div ref="donutRef" class="chart-box"></div>
        </div>
        <div class="chart-card">
          <h3>热度分布</h3>
          <div ref="barRef" class="chart-box"></div>
        </div>
      </div>

      <div class="chart-card">
        <h3>近7日趋势</h3>
        <div ref="lineRef" class="chart-box-wide"></div>
      </div>
    </template>
  </div>
</template>

<style scoped>
.stats-page { padding: 36px 40px; }

h1 { font-size: 24px; color: var(--text); margin: 0 0 28px; }

.loading { text-align: center; padding: 64px; color: var(--text-muted); }

.overview { display: flex; gap: 16px; margin-bottom: 24px; }

.stat-card {
  background: var(--surface);
  border-radius: var(--radius);
  padding: 24px 36px;
  box-shadow: var(--shadow-sm);
  border: 1px solid var(--border-light);
  display: flex;
  flex-direction: column;
}

.stat-num { font-size: 36px; font-weight: 700; color: var(--text); }
.stat-label { font-size: 13px; color: var(--text-muted); margin-top: 4px; }

.charts-row { display: flex; gap: 20px; margin-bottom: 20px; }

.chart-card {
  background: var(--surface);
  border-radius: var(--radius);
  padding: 24px;
  border: 1px solid var(--border-light);
  box-shadow: var(--shadow-sm);
  flex: 1;
}

.chart-card h3 { margin: 0 0 12px; font-size: 15px; color: var(--text); }

.chart-box { width: 100%; height: 280px; }
.chart-box-wide { width: 100%; height: 300px; }
</style>
