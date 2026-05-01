<template>
  <div v-if="category === 'image'" class="space-y-4">
    <div>
      <label class="block text-sm font-medium text-gray-700 mb-2">
        清晰度/质量
      </label>
      <div class="flex items-center gap-3">
        <input
          type="range"
          v-model.number="localSettings.quality"
          min="0.1"
          max="1"
          step="0.1"
          class="flex-grow h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-500"
          @input="emitUpdate"
        />
        <span class="w-12 text-center text-sm font-medium text-gray-700">
          {{ Math.round(localSettings.quality * 100) }}%
        </span>
      </div>
      <div class="flex justify-between text-xs text-gray-400 mt-1">
        <span>低质量</span>
        <span>高质量</span>
      </div>
    </div>
    
    <div>
      <label class="block text-sm font-medium text-gray-700 mb-2">
        分辨率压缩
      </label>
      <div class="grid grid-cols-2 gap-3">
        <div>
          <label class="block text-xs text-gray-500 mb-1">宽度 (px)</label>
          <input
            type="number"
            v-model.number="localSettings.width"
            placeholder="自动"
            class="input-field text-sm py-2"
            @input="emitUpdate"
          />
        </div>
        <div>
          <label class="block text-xs text-gray-500 mb-1">高度 (px)</label>
          <input
            type="number"
            v-model.number="localSettings.height"
            placeholder="自动"
            class="input-field text-sm py-2"
            @input="emitUpdate"
          />
        </div>
      </div>
      <label class="flex items-center gap-2 mt-3 cursor-pointer">
        <input
          type="checkbox"
          v-model="localSettings.maintainAspectRatio"
          class="w-4 h-4 rounded border-gray-300 text-primary-500 focus:ring-primary-500"
          @change="emitUpdate"
        />
        <span class="text-sm text-gray-600">保持宽高比</span>
      </label>
    </div>
  </div>
  
  <div v-else-if="category === 'video'" class="space-y-4">
    <div>
      <label class="block text-sm font-medium text-gray-700 mb-2">
        画质档位
      </label>
      <select
        v-model="localSettings.quality"
        class="select-field"
        @change="emitUpdate"
      >
        <option value="low">低画质 (小体积)</option>
        <option value="medium">中等画质 (推荐)</option>
        <option value="high">高画质</option>
        <option value="very_high">极高画质</option>
      </select>
    </div>
    
    <div>
      <label class="block text-sm font-medium text-gray-700 mb-2">
        码率 (可选)
      </label>
      <input
        type="number"
        v-model.number="localSettings.bitrate"
        placeholder="例如: 2000 (kbps)"
        class="input-field"
        @input="emitUpdate"
      />
    </div>
    
    <div>
      <label class="block text-sm font-medium text-gray-700 mb-2">
        帧率 (可选)
      </label>
      <input
        type="number"
        v-model.number="localSettings.fps"
        placeholder="例如: 30"
        class="input-field"
        @input="emitUpdate"
      />
    </div>
  </div>
  
  <div v-else-if="category === 'audio'" class="space-y-4">
    <div>
      <label class="block text-sm font-medium text-gray-700 mb-2">
        音质档位
      </label>
      <select
        v-model="localSettings.quality"
        class="select-field"
        @change="emitUpdate"
      >
        <option value="low">低音质 (64kbps)</option>
        <option value="medium">中等音质 (128kbps)</option>
        <option value="high">高音质 (192kbps)</option>
        <option value="very_high">极高音质 (320kbps)</option>
        <option value="lossless">无损音质</option>
      </select>
    </div>
    
    <div>
      <label class="block text-sm font-medium text-gray-700 mb-2">
        音量调节
      </label>
      <div class="flex items-center gap-3">
        <input
          type="range"
          v-model.number="localSettings.volume"
          min="0"
          max="2"
          step="0.1"
          class="flex-grow h-2 bg-gray-200 rounded-lg appearance-none cursor-pointer accent-primary-500"
          @input="emitUpdate"
        />
        <span class="w-12 text-center text-sm font-medium text-gray-700">
          {{ Math.round(localSettings.volume * 100) }}%
        </span>
      </div>
      <div class="flex justify-between text-xs text-gray-400 mt-1">
        <span>静音</span>
        <span>正常</span>
        <span>双倍</span>
      </div>
    </div>
  </div>
  
  <div v-else-if="category === 'document'" class="space-y-4">
    <div>
      <label class="flex items-center gap-2 cursor-pointer">
        <input
          type="checkbox"
          v-model="localSettings.preserveFormatting"
          class="w-4 h-4 rounded border-gray-300 text-primary-500 focus:ring-primary-500"
          @change="emitUpdate"
        />
        <span class="text-sm text-gray-700">保留格式样式</span>
      </label>
      <p class="text-xs text-gray-400 mt-1">
        转换时尽可能保留原文档的格式、字体和样式
      </p>
    </div>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue'

const props = defineProps({
  category: {
    type: String,
    required: true
  },
  settings: {
    type: Object,
    required: true
  }
})

const emit = defineEmits(['update'])

const localSettings = ref({ ...props.settings })

watch(() => props.settings, (newSettings) => {
  localSettings.value = { ...newSettings }
}, { deep: true })

const emitUpdate = () => {
  emit('update', { ...localSettings.value })
}
</script>
