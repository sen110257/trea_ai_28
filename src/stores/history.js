import { defineStore } from 'pinia'
import { ref } from 'vue'

const HISTORY_KEY = 'file-converter-history'
const MAX_HISTORY = 50

export const useHistoryStore = defineStore('history', () => {
  const history = ref([])
  
  const loadHistory = () => {
    try {
      const stored = localStorage.getItem(HISTORY_KEY)
      if (stored) {
        history.value = JSON.parse(stored)
      }
    } catch (error) {
      console.error('Failed to load history:', error)
      history.value = []
    }
  }
  
  const saveHistory = () => {
    try {
      localStorage.setItem(HISTORY_KEY, JSON.stringify(history.value))
    } catch (error) {
      console.error('Failed to save history:', error)
    }
  }
  
  const addHistory = (item) => {
    const historyItem = {
      id: Date.now(),
      ...item,
      timestamp: Date.now()
    }
    
    history.value.unshift(historyItem)
    
    if (history.value.length > MAX_HISTORY) {
      history.value = history.value.slice(0, MAX_HISTORY)
    }
    
    saveHistory()
  }
  
  const removeHistory = (id) => {
    history.value = history.value.filter(item => item.id !== id)
    saveHistory()
  }
  
  const clearHistory = () => {
    history.value = []
    saveHistory()
  }
  
  const updateHistory = (id, updates) => {
    const item = history.value.find(h => h.id === id)
    if (item) {
      Object.assign(item, updates)
      saveHistory()
    }
  }
  
  loadHistory()
  
  return {
    history,
    loadHistory,
    addHistory,
    removeHistory,
    clearHistory,
    updateHistory
  }
})
