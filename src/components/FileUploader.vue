<template>
  <div 
    class="relative"
    @dragenter="handleDragEnter"
    @dragleave="handleDragLeave"
    @dragover="handleDragOver"
    @drop="handleDrop"
  >
    <div
      :class="[
        'border-2 border-dashed rounded-2xl p-8 md:p-12 text-center transition-all duration-300 cursor-pointer',
        isDragOver
          ? 'border-primary-400 bg-primary-50/50 scale-[1.02]'
          : 'border-gray-300 hover:border-primary-300 hover:bg-gray-50/50'
      ]"
      @click="triggerFileInput"
    >
      <input
        ref="fileInput"
        type="file"
        :accept="acceptedTypes"
        multiple
        class="hidden"
        @change="handleFileSelect"
      />
      
      <div class="space-y-4">
        <div 
          :class="[
            'w-16 h-16 md:w-20 md:h-20 mx-auto rounded-2xl flex items-center justify-center text-3xl md:text-4xl transition-all duration-300',
            isDragOver
              ? 'bg-gradient-to-br from-primary-400 to-secondary-400 text-white scale-110 animate-pulse'
              : 'bg-gradient-to-br from-gray-100 to-gray-200 text-gray-500'
          ]"
        >
          {{ isDragOver ? '📥' : '☁️' }}
        </div>
        
        <div>
          <h4 class="text-lg font-semibold text-gray-700 mb-1">
            {{ isDragOver ? '释放文件即可上传' : '拖拽文件到此处' }}
          </h4>
          <p class="text-sm text-gray-500">
            或 <span class="text-primary-500 font-medium">点击选择文件</span>
          </p>
        </div>
        
        <div class="text-xs text-gray-400">
          支持格式：{{ displayFormats }}
        </div>
      </div>
    </div>
    
    <div class="mt-4 flex flex-wrap justify-center gap-2 text-xs text-gray-400">
      <span class="inline-flex items-center gap-1 px-2 py-1 bg-white/60 rounded-full">
        <span>📁</span> 单文件
      </span>
      <span class="inline-flex items-center gap-1 px-2 py-1 bg-white/60 rounded-full">
        <span>📚</span> 多文件
      </span>
      <span class="inline-flex items-center gap-1 px-2 py-1 bg-white/60 rounded-full">
        <span>🔒</span> 本地处理
      </span>
    </div>
  </div>
</template>

<script setup>
import { ref, computed } from 'vue'

const props = defineProps({
  category: {
    type: String,
    default: 'image'
  }
})

const emit = defineEmits(['files-selected'])

const fileInput = ref(null)
const isDragOver = ref(false)
const dragCount = ref(0)

const categoryTypes = {
  image: {
    accept: 'image/*,.jpg,.jpeg,.png,.webp,.gif,.avif,.bmp,.ico',
    formats: ['JPG', 'PNG', 'WebP', 'GIF', 'AVIF', 'BMP', 'ICO']
  },
  video: {
    accept: 'video/*,.mp4,.mov,.avi,.mkv,.flv,.wmv,.webm',
    formats: ['MP4', 'MOV', 'AVI', 'MKV', 'FLV', 'WMV', 'WebM']
  },
  audio: {
    accept: 'audio/*,.mp3,.wav,.flac,.aac,.ogg,.m4a',
    formats: ['MP3', 'WAV', 'FLAC', 'AAC', 'OGG', 'M4A']
  },
  document: {
    accept: '.pdf,.docx,.doc,.txt,.md,.markdown,.html,.htm',
    formats: ['PDF', 'DOCX', 'TXT', 'Markdown', 'HTML']
  }
}

const acceptedTypes = computed(() => {
  return categoryTypes[props.category]?.accept || '*/*'
})

const displayFormats = computed(() => {
  return categoryTypes[props.category]?.formats?.join('、') || '所有文件'
})

const triggerFileInput = () => {
  fileInput.value?.click()
}

const handleFileSelect = (event) => {
  const files = Array.from(event.target.files)
  if (files.length > 0) {
    emit('files-selected', files)
  }
  event.target.value = ''
}

const handleDragEnter = (event) => {
  event.preventDefault()
  dragCount.value++
  isDragOver.value = true
}

const handleDragLeave = (event) => {
  event.preventDefault()
  dragCount.value--
  if (dragCount.value === 0) {
    isDragOver.value = false
  }
}

const handleDragOver = (event) => {
  event.preventDefault()
  event.dataTransfer.dropEffect = 'copy'
}

const handleDrop = (event) => {
  event.preventDefault()
  isDragOver.value = false
  dragCount.value = 0
  
  const files = Array.from(event.dataTransfer.files)
  if (files.length > 0) {
    emit('files-selected', files)
  }
}
</script>
