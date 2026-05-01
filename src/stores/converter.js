import { defineStore } from 'pinia'
import { ref, computed } from 'vue'

export const useConverterStore = defineStore('converter', () => {
  const files = ref([])
  const currentCategory = ref('image')
  const targetFormat = ref('')
  const settings = ref({
    image: {
      quality: 0.8,
      width: null,
      height: null,
      maintainAspectRatio: true
    },
    video: {
      quality: 'medium',
      bitrate: null,
      fps: null
    },
    audio: {
      quality: 'medium',
      volume: 1.0
    },
    document: {
      preserveFormatting: true
    }
  })
  const isConverting = ref(false)
  const conversionProgress = ref(0)
  const convertedFiles = ref([])
  
  const categories = computed(() => [
    {
      id: 'image',
      name: '图片格式',
      icon: '🖼️',
      formats: ['JPG', 'PNG', 'WebP', 'GIF', 'AVIF', 'BMP', 'ICO']
    },
    {
      id: 'video',
      name: '视频格式',
      icon: '🎬',
      formats: ['MP4', 'MOV', 'AVI', 'MKV', 'FLV', 'WMV', 'WebM']
    },
    {
      id: 'audio',
      name: '音频格式',
      icon: '🎵',
      formats: ['MP3', 'WAV', 'FLAC', 'AAC', 'OGG', 'M4A']
    },
    {
      id: 'document',
      name: '文档格式',
      icon: '📄',
      formats: ['PDF', 'DOCX', 'TXT', 'Markdown', 'HTML']
    }
  ])
  
  const currentCategoryData = computed(() => 
    categories.value.find(c => c.id === currentCategory.value)
  )
  
  const fileCount = computed(() => files.value.length)
  
  const addFile = (file) => {
    files.value.push({
      id: Date.now() + Math.random(),
      file: file,
      name: file.name,
      size: file.size,
      type: file.type,
      preview: null,
      status: 'ready'
    })
  }
  
  const addFiles = (newFiles) => {
    newFiles.forEach(file => addFile(file))
  }
  
  const removeFile = (id) => {
    files.value = files.value.filter(f => f.id !== id)
    convertedFiles.value = convertedFiles.value.filter(f => f.originalId !== id)
  }
  
  const clearFiles = () => {
    files.value = []
    convertedFiles.value = []
    conversionProgress.value = 0
  }
  
  const reset = () => {
    files.value = []
    targetFormat.value = ''
    conversionProgress.value = 0
    isConverting.value = false
    convertedFiles.value = []
  }
  
  const setCurrentCategory = (category) => {
    currentCategory.value = category
    targetFormat.value = ''
    reset()
  }
  
  const updateSettings = (category, newSettings) => {
    settings.value[category] = { ...settings.value[category], ...newSettings }
  }
  
  const updatePreview = (id, preview) => {
    const file = files.value.find(f => f.id === id)
    if (file) {
      file.preview = preview
    }
  }
  
  const addConvertedFile = (convertedData) => {
    convertedFiles.value.push({
      ...convertedData,
      timestamp: Date.now()
    })
  }
  
  return {
    files,
    currentCategory,
    targetFormat,
    settings,
    isConverting,
    conversionProgress,
    convertedFiles,
    categories,
    currentCategoryData,
    fileCount,
    addFile,
    addFiles,
    removeFile,
    clearFiles,
    reset,
    setCurrentCategory,
    updateSettings,
    updatePreview,
    addConvertedFile
  }
})
