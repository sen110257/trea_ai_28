<template>
  <div class="max-w-4xl mx-auto animate-fade-in">
    <div class="flex items-center justify-between mb-6">
      <h2 class="text-2xl md:text-3xl font-bold bg-gradient-to-r from-primary-600 to-secondary-600 bg-clip-text text-transparent">
        转换历史记录
      </h2>
      
      <button
        v-if="historyStore.history.length > 0"
        @click="confirmClearAll"
        class="btn-danger px-4 py-2 text-sm"
      >
        清空全部
      </button>
    </div>
    
    <div v-if="historyStore.history.length === 0" class="glass-card p-8 md:p-12 text-center">
      <div class="text-6xl mb-4">📋</div>
      <h3 class="text-xl font-semibold text-gray-700 mb-2">暂无转换历史</h3>
      <p class="text-gray-500 mb-6">
        您还没有进行过文件格式转换
      </p>
      <router-link to="/" class="btn-primary inline-block">
        开始转换文件
      </router-link>
    </div>
    
    <div v-else class="space-y-4">
      <div
        v-for="item in historyStore.history"
        :key="item.id"
        class="glass-card glass-card-hover p-4 md:p-5 flex flex-col md:flex-row md:items-center gap-4"
      >
        <div class="flex-shrink-0">
          <div 
            class="w-12 h-12 rounded-xl flex items-center justify-center text-white text-xl"
            :class="getCategoryGradient(item.category)"
          >
            {{ getCategoryIcon(item.category) }}
          </div>
        </div>
        
        <div class="flex-grow min-w-0">
          <div class="font-medium text-gray-700 truncate" :title="item.originalName">
            {{ item.originalName }}
          </div>
          <div class="text-sm text-gray-500 mt-1 flex flex-wrap items-center gap-2">
            <span class="inline-flex items-center gap-1">
              <span class="px-2 py-0.5 bg-gray-100 rounded text-xs">
                {{ item.targetFormat }}
              </span>
            </span>
            <span>{{ formatFileSize(item.fileSize) }}</span>
            <span>{{ formatDate(item.timestamp) }}</span>
          </div>
        </div>
        
        <div class="flex gap-2 flex-shrink-0">
          <router-link
            to="/"
            class="btn-secondary px-4 py-2 text-sm"
          >
            重新转换
          </router-link>
          
          <button
            @click="confirmDelete(item.id)"
            class="px-3 py-2 text-red-500 hover:bg-red-50 rounded-lg transition-colors"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
            </svg>
          </button>
        </div>
      </div>
    </div>
  </div>
</template>

<script setup>
import { useHistoryStore } from '../stores/history'
import { formatFileSize, showToast } from '../utils/helpers'

const historyStore = useHistoryStore()

const categoryIcons = {
  image: '🖼️',
  video: '🎬',
  audio: '🎵',
  document: '📄'
}

const categoryGradients = {
  image: 'bg-gradient-to-br from-pink-400 to-purple-500',
  video: 'bg-gradient-to-br from-blue-400 to-cyan-500',
  audio: 'bg-gradient-to-br from-green-400 to-emerald-500',
  document: 'bg-gradient-to-br from-orange-400 to-amber-500'
}

const getCategoryIcon = (category) => categoryIcons[category] || '📁'
const getCategoryGradient = (category) => categoryGradients[category] || 'bg-gradient-to-br from-gray-400 to-gray-500'

const formatDate = (timestamp) => {
  const date = new Date(timestamp)
  const now = new Date()
  const diff = now - date
  
  if (diff < 60000) return '刚刚'
  if (diff < 3600000) return `${Math.floor(diff / 60000)} 分钟前`
  if (diff < 86400000) return `${Math.floor(diff / 3600000)} 小时前`
  if (diff < 604800000) return `${Math.floor(diff / 86400000)} 天前`
  
  return date.toLocaleDateString('zh-CN', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit'
  })
}

const confirmDelete = (id) => {
  if (confirm('确定要删除这条记录吗？')) {
    historyStore.removeHistory(id)
    showToast('已删除', 'success')
  }
}

const confirmClearAll = () => {
  if (confirm('确定要清空所有历史记录吗？此操作不可恢复。')) {
    historyStore.clearHistory()
    showToast('已清空所有历史记录', 'success')
  }
}
</script>
