<template>
  <div 
    class="w-14 h-14 md:w-16 md:h-16 rounded-xl flex items-center justify-center text-white font-bold text-base md:text-lg shadow-md"
    :class="gradientClass"
  >
    <span class="flex items-center justify-center w-full h-full">
      {{ displayContent }}
    </span>
  </div>
</template>

<script setup>
import { computed } from 'vue'

const props = defineProps({
  file: {
    type: Object,
    required: true
  },
  preview: {
    type: String,
    default: null
  }
})

const fileTypeMap = {
  image: {
    extensions: ['jpg', 'jpeg', 'png', 'webp', 'gif', 'avif', 'bmp', 'ico', 'svg'],
    gradient: 'bg-gradient-to-br from-pink-400 to-purple-500',
    icon: '🖼️'
  },
  video: {
    extensions: ['mp4', 'mov', 'avi', 'mkv', 'flv', 'wmv', 'webm', 'm4v'],
    gradient: 'bg-gradient-to-br from-blue-400 to-cyan-500',
    icon: '🎬'
  },
  audio: {
    extensions: ['mp3', 'wav', 'flac', 'aac', 'ogg', 'm4a', 'wma'],
    gradient: 'bg-gradient-to-br from-green-400 to-emerald-500',
    icon: '🎵'
  },
  document: {
    extensions: ['pdf', 'doc', 'docx', 'txt', 'md', 'markdown', 'html', 'htm', 'rtf'],
    gradient: 'bg-gradient-to-br from-orange-400 to-amber-500',
    icon: '📄'
  }
}

const getFileInfo = computed(() => {
  const fileName = props.file?.name || ''
  const extension = fileName.split('.').pop()?.toLowerCase() || ''
  const mimeType = props.file?.type || ''
  
  for (const [type, info] of Object.entries(fileTypeMap)) {
    if (info.extensions.includes(extension)) {
      return { ...info, type }
    }
  }
  
  if (mimeType.startsWith('image/')) return fileTypeMap.image
  if (mimeType.startsWith('video/')) return fileTypeMap.video
  if (mimeType.startsWith('audio/')) return fileTypeMap.audio
  if (mimeType.includes('pdf') || mimeType.includes('document')) return fileTypeMap.document
  
  return {
    gradient: 'bg-gradient-to-br from-gray-400 to-gray-500',
    icon: '📁',
    type: 'unknown'
  }
})

const gradientClass = computed(() => getFileInfo.value.gradient)

const displayContent = computed(() => {
  const fileName = props.file?.name || ''
  const extension = fileName.split('.').pop()?.toUpperCase() || ''
  return extension.length <= 4 ? extension : getFileInfo.value.icon
})
</script>
