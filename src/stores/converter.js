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
      description: 'Canvas 原生支持，稳定可靠',
      formats: ['JPG', 'PNG', 'WebP', 'GIF', 'BMP', 'ICO'],
      note: 'AVIF 格式取决于浏览器支持'
    },
    {
      id: 'audio',
      name: '音频格式',
      icon: '�',
      description: 'Web Audio API 解码',
      formats: ['WAV'],
      note: '支持大多数音频格式输入，输出为 WAV 格式'
    },
    {
      id: 'document',
      name: '文档格式',
      icon: '📄',
      description: '纯文本格式互转',
      formats: ['TXT', 'Markdown', 'HTML'],
      note: 'PDF 和 DOCX 需要专门的解析库'
    },
    {
      id: 'video',
      name: '视频处理',
      icon: '🎬',
      description: '功能受限',
      formats: ['WebM', 'MP4'],
      note: '前端无法真正转码视频，仅支持简单格式包装或提取音频/帧'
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
