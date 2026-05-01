<template>
  <div class="max-w-7xl mx-auto space-y-6 animate-fade-in">
    <div class="text-center py-6">
      <h2 class="text-2xl md:text-3xl font-bold bg-gradient-to-r from-primary-600 via-secondary-600 to-accent-600 bg-clip-text text-transparent mb-2">
        文件格式转换
      </h2>
      <p class="text-gray-600 text-sm md:text-base">
        支持图片、视频、音频、文档四大类格式互转
      </p>
    </div>
    
    <div class="glass-card p-4 md:p-6">
      <h3 class="text-lg font-semibold text-gray-700 mb-4">选择转换类型</h3>
      <div class="grid grid-cols-2 md:grid-cols-4 gap-3 md:gap-4">
        <button
          v-for="category in converterStore.categories"
          :key="category.id"
          @click="converterStore.setCurrentCategory(category.id)"
          :class="[
            'p-4 md:p-5 rounded-xl transition-all duration-300 text-center',
            converterStore.currentCategory === category.id
              ? 'bg-gradient-to-br from-primary-500 to-secondary-500 text-white shadow-lg scale-105'
              : 'bg-white/60 hover:bg-white/80 text-gray-700 shadow-soft hover:shadow-soft-hover'
          ]"
        >
          <div class="text-3xl md:text-4xl mb-2">{{ category.icon }}</div>
          <div class="font-medium text-sm md:text-base">{{ category.name }}</div>
          <div class="text-xs opacity-75 mt-1 hidden md:block">
            {{ category.formats.join('、') }}
          </div>
        </button>
      </div>
    </div>
    
    <div class="glass-card p-4 md:p-6">
      <h3 class="text-lg font-semibold text-gray-700 mb-4">
        上传文件 - {{ converterStore.currentCategoryData?.name }}
      </h3>
      
      <FileUploader 
        @files-selected="handleFilesSelected"
        :category="converterStore.currentCategory"
      />
      
      <transition-group name="file-list" tag="div" class="mt-6 space-y-3">
        <div
          v-for="fileItem in converterStore.files"
          :key="fileItem.id"
          class="glass-card glass-card-hover p-4 flex items-center gap-4"
        >
          <div class="flex-shrink-0">
            <FileIcon :file="fileItem.file" />
          </div>
          
          <div class="flex-grow min-w-0">
            <div class="font-medium text-gray-700 truncate" :title="fileItem.name">
              {{ fileItem.name }}
            </div>
            <div class="text-sm text-gray-500">
              {{ formatFileSize(fileItem.size) }}
            </div>
          </div>
          
          <button
            @click="converterStore.removeFile(fileItem.id)"
            class="flex-shrink-0 p-2 rounded-lg hover:bg-red-50 text-gray-400 hover:text-red-500 transition-colors"
          >
            <svg class="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24">
              <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
          </button>
        </div>
      </transition-group>
      
      <div
        v-if="converterStore.fileCount > 0"
        class="mt-4 text-center text-sm text-gray-500"
      >
        已选择 {{ converterStore.fileCount }} 个文件
        <button 
          @click="converterStore.clearFiles"
          class="ml-3 text-red-500 hover:text-red-600 underline"
        >
          清空全部
        </button>
      </div>
    </div>
    
    <div v-if="converterStore.fileCount > 0" class="glass-card p-4 md:p-6">
      <h3 class="text-lg font-semibold text-gray-700 mb-4">转换设置</h3>
      
      <div class="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 md:gap-6">
        <div>
          <label class="block text-sm font-medium text-gray-700 mb-2">
            目标格式
          </label>
          <select
            v-model="converterStore.targetFormat"
            class="select-field"
          >
            <option value="">请选择格式</option>
            <option
              v-for="format in converterStore.currentCategoryData?.formats"
              :key="format"
              :value="format"
            >
              {{ format }}
            </option>
          </select>
        </div>
        
        <FormatSettings 
          :category="converterStore.currentCategory"
          :settings="converterStore.settings[converterStore.currentCategory]"
          @update="(s) => converterStore.updateSettings(converterStore.currentCategory, s)"
        />
      </div>
      
      <div class="mt-6 flex justify-center">
        <button
          @click="startConversion"
          :disabled="!converterStore.targetFormat || converterStore.isConverting"
          class="btn-primary text-lg px-8 py-4"
        >
          <span v-if="converterStore.isConverting" class="flex items-center gap-2">
            <svg class="animate-spin h-5 w-5" viewBox="0 0 24 24">
              <circle class="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" stroke-width="4" fill="none" />
              <path class="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z" />
            </svg>
            转换中...
          </span>
          <span v-else>开始转换</span>
        </button>
      </div>
    </div>
    
    <div v-if="converterStore.isConverting" class="glass-card p-4 md:p-6">
      <h3 class="text-lg font-semibold text-gray-700 mb-4">转换进度</h3>
      
      <div class="space-y-4">
        <div class="progress-bar">
          <div 
            class="progress-bar-fill"
            :style="{ width: converterStore.conversionProgress + '%' }"
          />
        </div>
        <div class="text-center text-sm text-gray-600">
          {{ Math.round(converterStore.conversionProgress) }}%
        </div>
      </div>
    </div>
    
    <div v-if="converterStore.convertedFiles.length > 0" class="glass-card p-4 md:p-6">
      <h3 class="text-lg font-semibold text-gray-700 mb-4">转换结果</h3>
      
      <div class="space-y-3">
        <div
          v-for="(converted, index) in converterStore.convertedFiles"
          :key="index"
          class="glass-card glass-card-hover p-4 flex items-center gap-4"
        >
          <div class="flex-shrink-0">
            <div class="file-icon bg-gradient-to-br from-accent-400 to-primary-500">
              ✓
            </div>
          </div>
          
          <div class="flex-grow min-w-0">
            <div class="font-medium text-gray-700 truncate">
              {{ converted.name }}
            </div>
            <div class="text-sm text-gray-500">
              {{ formatFileSize(converted.size) }}
            </div>
          </div>
          
          <div class="flex gap-2">
            <button
              @click="downloadFile(converted)"
              class="btn-primary px-4 py-2 text-sm"
            >
              下载
            </button>
            
            <button
              v-if="converterStore.currentCategory === 'image'"
              @click="copyToClipboard(converted)"
              class="btn-secondary px-4 py-2 text-sm"
            >
              复制
            </button>
          </div>
        </div>
      </div>
      
      <div v-if="converterStore.convertedFiles.length > 1" class="mt-4 text-center">
        <button
          @click="downloadAll"
          class="btn-primary"
        >
          批量打包下载
        </button>
      </div>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue'
import { useConverterStore } from '../stores/converter'
import { useHistoryStore } from '../stores/history'
import FileUploader from '../components/FileUploader.vue'
import FileIcon from '../components/FileIcon.vue'
import FormatSettings from '../components/FormatSettings.vue'
import { convertFiles } from '../utils/converter'
import { downloadBlob, formatFileSize, showToast } from '../utils/helpers'

const converterStore = useConverterStore()
const historyStore = useHistoryStore()

const handleFilesSelected = (files) => {
  converterStore.addFiles(files)
}

const startConversion = async () => {
  if (!converterStore.targetFormat || converterStore.isConverting) return
  
  converterStore.isConverting = true
  converterStore.conversionProgress = 0
  converterStore.convertedFiles = []
  
  try {
    const results = await convertFiles(
      converterStore.files.map(f => f.file),
      converterStore.currentCategory,
      converterStore.targetFormat,
      converterStore.settings[converterStore.currentCategory],
      (progress) => {
        converterStore.conversionProgress = progress
      }
    )
    
    let successCount = 0
    let firstError = null
    
    results.forEach(result => {
      if (result.success) {
        converterStore.addConvertedFile({
          originalId: result.originalId,
          name: result.outputName,
          blob: result.blob,
          url: URL.createObjectURL(result.blob),
          size: result.blob.size,
          format: result.targetFormat
        })
        
        historyStore.addHistory({
          originalName: result.originalName,
          targetFormat: result.targetFormat,
          category: converterStore.currentCategory,
          timestamp: Date.now(),
          fileSize: result.blob.size
        })
        
        successCount++
      } else {
        if (!firstError) {
          firstError = result.error || '转换失败'
        }
      }
    })
    
    if (successCount > 0) {
      if (successCount === results.length) {
        showToast(`转换完成！成功转换 ${successCount} 个文件`, 'success')
      } else {
        showToast(`部分完成：成功 ${successCount}/${results.length} 个文件`, 'warning')
      }
    } else {
      showToast(firstError || '转换失败，请检查文件格式是否支持', 'error')
    }
  } catch (error) {
    console.error('Conversion error:', error)
    showToast('转换失败：' + error.message, 'error')
  } finally {
    converterStore.isConverting = false
  }
}

const downloadFile = (converted) => {
  downloadBlob(converted.blob, converted.name)
}

const downloadAll = () => {
  converterStore.convertedFiles.forEach((converted, index) => {
    setTimeout(() => {
      downloadBlob(converted.blob, converted.name)
    }, index * 500)
  })
}

const copyToClipboard = async (converted) => {
  try {
    const response = await fetch(converted.url)
    const blob = await response.blob()
    
    if (navigator.clipboard && window.ClipboardItem) {
      const item = new ClipboardItem({ [blob.type]: blob })
      await navigator.clipboard.write([item])
      showToast('已复制到剪贴板！', 'success')
    } else {
      showToast('您的浏览器不支持复制图片', 'error')
    }
  } catch (error) {
    console.error('Copy error:', error)
    showToast('复制失败', 'error')
  }
}
</script>

<style scoped>
.file-list-enter-active,
.file-list-leave-active {
  transition: all 0.3s ease;
}

.file-list-enter-from {
  opacity: 0;
  transform: translateX(-20px);
}

.file-list-leave-to {
  opacity: 0;
  transform: translateX(20px);
}
</style>
