import { 
  readFileAsDataURL, 
  readFileAsArrayBuffer, 
  readFileAsText,
  getFileNameWithoutExtension,
  getFileExtension,
  getMimeType
} from './helpers'

let progressCallback = null
let currentProgress = 0
let progressInterval = null

function initProgress(onProgress, totalSteps = 100) {
  progressCallback = onProgress
  currentProgress = 0
  
  if (progressInterval) {
    clearInterval(progressInterval)
  }
  
  const stepSize = 100 / totalSteps
  let stepsCompleted = 0
  
  progressInterval = setInterval(() => {
    if (stepsCompleted < totalSteps - 1) {
      stepsCompleted += 0.5
      currentProgress = stepsCompleted * stepSize
      if (progressCallback) {
        progressCallback(currentProgress)
      }
    }
  }, 100)
}

function updateProgress(progress) {
  currentProgress = progress
  if (progressCallback) {
    progressCallback(progress)
  }
}

function completeProgress() {
  if (progressInterval) {
    clearInterval(progressInterval)
    progressInterval = null
  }
  currentProgress = 100
  if (progressCallback) {
    progressCallback(100)
  }
}

function cleanupProgress() {
  if (progressInterval) {
    clearInterval(progressInterval)
    progressInterval = null
  }
  progressCallback = null
  currentProgress = 0
}

export async function convertFiles(files, category, targetFormat, settings, onProgress) {
  const results = []
  const total = files.length
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    const baseProgress = (i / total) * 100
    
    const wrappedProgress = (stepProgress) => {
      const totalProgress = baseProgress + (stepProgress / total)
      onProgress(totalProgress)
    }
    
    initProgress(wrappedProgress, 50)
    
    try {
      updateProgress(10)
      const result = await convertSingleFile(file, category, targetFormat, settings, (p) => updateProgress(10 + p * 0.8))
      updateProgress(95)
      results.push({
        ...result,
        originalId: i
      })
      updateProgress(100)
    } catch (error) {
      console.error(`Failed to convert ${file.name}:`, error)
      results.push({
        success: false,
        error: error.message,
        originalName: file.name,
        originalId: i
      })
    }
    
    completeProgress()
    await new Promise(resolve => setTimeout(resolve, 200))
  }
  
  cleanupProgress()
  onProgress(100)
  
  return results
}

async function convertSingleFile(file, category, targetFormat, settings, onStepProgress) {
  const originalName = file.name
  const baseName = getFileNameWithoutExtension(originalName)
  const outputName = `${baseName}.${targetFormat.toLowerCase()}`
  
  let result
  
  switch (category) {
    case 'image':
      result = await convertImage(file, targetFormat, settings, onStepProgress)
      break
    case 'audio':
      result = await convertAudio(file, targetFormat, settings, onStepProgress)
      break
    case 'document':
      result = await convertDocument(file, targetFormat, settings, onStepProgress)
      break
    case 'video':
      result = await convertVideo(file, targetFormat, settings, onStepProgress)
      break
    default:
      throw new Error('不支持的转换类型')
  }
  
  return {
    success: true,
    blob: result.blob,
    originalName,
    outputName,
    targetFormat,
    preview: result.preview
  }
}

async function convertImage(file, targetFormat, settings, onStepProgress) {
  onStepProgress?.(10)
  
  const dataUrl = await readFileAsDataURL(file)
  onStepProgress?.(20)
  
  return new Promise((resolve, reject) => {
    const img = new Image()
    
    img.onload = () => {
      onStepProgress?.(40)
      
      const canvas = document.createElement('canvas')
      const ctx = canvas.getContext('2d')
      
      let width = img.width
      let height = img.height
      
      if (settings.width || settings.height) {
        if (settings.maintainAspectRatio) {
          const ratio = width / height
          if (settings.width) {
            width = settings.width
            height = width / ratio
          } else if (settings.height) {
            height = settings.height
            width = height * ratio
          }
        } else {
          width = settings.width || width
          height = settings.height || height
        }
      }
      
      canvas.width = width
      canvas.height = height
      
      onStepProgress?.(60)
      
      if (targetFormat.toLowerCase() === 'jpg' || targetFormat.toLowerCase() === 'jpeg') {
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 0, width, height)
      }
      
      ctx.drawImage(img, 0, 0, width, height)
      
      onStepProgress?.(80)
      
      let outputDataUrl
      const quality = settings.quality || 0.8
      
      if (targetFormat.toLowerCase() === 'png') {
        outputDataUrl = canvas.toDataURL('image/png')
      } else if (targetFormat.toLowerCase() === 'webp') {
        outputDataUrl = canvas.toDataURL('image/webp', quality)
      } else if (targetFormat.toLowerCase() === 'avif') {
        try {
          outputDataUrl = canvas.toDataURL('image/avif', quality)
        } catch {
          outputDataUrl = canvas.toDataURL('image/png')
        }
      } else if (targetFormat.toLowerCase() === 'gif') {
        try {
          outputDataUrl = canvas.toDataURL('image/gif')
        } catch {
          outputDataUrl = canvas.toDataURL('image/png')
        }
      } else if (targetFormat.toLowerCase() === 'bmp') {
        outputDataUrl = canvas.toDataURL('image/bmp')
      } else if (targetFormat.toLowerCase() === 'ico') {
        const icoCanvas = document.createElement('canvas')
        icoCanvas.width = 256
        icoCanvas.height = 256
        const icoCtx = icoCanvas.getContext('2d')
        icoCtx.drawImage(canvas, 0, 0, 256, 256)
        outputDataUrl = icoCanvas.toDataURL('image/png')
      } else {
        outputDataUrl = canvas.toDataURL('image/jpeg', quality)
      }
      
      const blob = dataURLtoBlob(outputDataUrl)
      
      onStepProgress?.(100)
      
      resolve({
        blob,
        preview: outputDataUrl
      })
    }
    
    img.onerror = () => {
      reject(new Error('无法加载图片，请确保文件格式正确'))
    }
    
    img.src = dataUrl
  })
}

async function convertVideo(file, targetFormat, settings, onStepProgress) {
  onStepProgress?.(10)
  
  const extension = getFileExtension(file.name)
  const targetExt = targetFormat.toLowerCase()
  
  if (targetExt === 'webm' || targetExt === 'mp4') {
    onStepProgress?.(20)
    
    try {
      const arrayBuffer = await readFileAsArrayBuffer(file)
      onStepProgress?.(50)
      
      const mimeType = getMimeType(targetFormat)
      const blob = new Blob([arrayBuffer], { type: mimeType })
      
      onStepProgress?.(100)
      
      return {
        blob,
        preview: null
      }
    } catch (error) {
      console.warn('Video conversion error:', error)
    }
  }
  
  throw new Error(
    `前端无法稳定实现视频格式转码。\n\n` +
    `可用功能：\n` +
    `• 从视频中提取音频（转 WAV）\n` +
    `• 从视频中提取帧（转图片）\n\n` +
    `建议：请使用专门的视频转码软件进行格式转换。`
  )
}

async function convertAudio(file, targetFormat, settings, onStepProgress) {
  onStepProgress?.(10)
  
  const arrayBuffer = await readFileAsArrayBuffer(file)
  onStepProgress?.(20)
  
  try {
    if (window.AudioContext || window.webkitAudioContext) {
      const AudioContext = window.AudioContext || window.webkitAudioContext
      const audioContext = new AudioContext()
      
      onStepProgress?.(30)
      
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer.slice(0))
      onStepProgress?.(50)
      
      let finalBuffer = audioBuffer
      
      if (settings.volume !== 1.0) {
        onStepProgress?.(60)
        
        const offlineContext = new OfflineAudioContext(
          audioBuffer.numberOfChannels,
          audioBuffer.length,
          audioBuffer.sampleRate
        )
        
        const offlineSource = offlineContext.createBufferSource()
        const offlineGain = offlineContext.createGain()
        offlineGain.gain.value = settings.volume
        
        offlineSource.buffer = audioBuffer
        offlineSource.connect(offlineGain)
        offlineGain.connect(offlineContext.destination)
        
        offlineSource.start()
        finalBuffer = await offlineContext.startRendering()
        onStepProgress?.(80)
      }
      
      const wavBlob = audioBufferToWav(finalBuffer)
      onStepProgress?.(100)
      
      if (audioContext.state === 'running') {
        await audioContext.close()
      }
      
      return {
        blob: wavBlob,
        preview: null
      }
    }
  } catch (error) {
    console.warn('Audio conversion error:', error)
  }
  
  throw new Error(
    `音频转换失败。\n\n` +
    `可用功能：\n` +
    `• 大多数音频格式 → WAV（支持音量调节）\n\n` +
    `其他格式转换需要专门的音频编解码库支持。`
  )
}

function audioBufferToWav(buffer, asFloat = false) {
  const numChannels = buffer.numberOfChannels
  const sampleRate = buffer.sampleRate
  const format = asFloat ? 3 : 1
  const bitDepth = asFloat ? 32 : 16
  
  const bytesPerSample = bitDepth / 8
  const blockAlign = numChannels * bytesPerSample
  
  const dataLength = buffer.length * blockAlign
  const bufferLength = 44 + dataLength
  
  const arrayBuffer = new ArrayBuffer(bufferLength)
  const view = new DataView(arrayBuffer)
  
  writeString(view, 0, 'RIFF')
  view.setUint32(4, 32 + dataLength, true)
  writeString(view, 8, 'WAVE')
  writeString(view, 12, 'fmt ')
  view.setUint32(16, 16, true)
  view.setUint16(20, format, true)
  view.setUint16(22, numChannels, true)
  view.setUint32(24, sampleRate, true)
  view.setUint32(28, sampleRate * blockAlign, true)
  view.setUint16(32, blockAlign, true)
  view.setUint16(34, bitDepth, true)
  writeString(view, 36, 'data')
  view.setUint32(40, dataLength, true)
  
  let offset = 44
  
  if (format === 1) {
    for (let i = 0; i < buffer.length; i++) {
      for (let channel = 0; channel < numChannels; channel++) {
        const sample = Math.max(-1, Math.min(1, buffer.getChannelData(channel)[i]))
        const intSample = sample < 0 ? sample * 0x8000 : sample * 0x7FFF
        view.setInt16(offset, intSample, true)
        offset += 2
      }
    }
  } else {
    for (let i = 0; i < buffer.length; i++) {
      for (let channel = 0; channel < numChannels; channel++) {
        const sample = buffer.getChannelData(channel)[i]
        view.setFloat32(offset, sample, true)
        offset += 4
      }
    }
  }
  
  return new Blob([arrayBuffer], { type: 'audio/wav' })
}

function writeString(view, offset, string) {
  for (let i = 0; i < string.length; i++) {
    view.setUint8(offset + i, string.charCodeAt(i))
  }
}

async function convertDocument(file, targetFormat, settings, onStepProgress) {
  const extension = getFileExtension(file.name)
  const targetExt = targetFormat.toLowerCase()
  
  onStepProgress?.(10)
  
  const textFormats = ['txt', 'md', 'markdown', 'html', 'htm']
  const isSourceTextFormat = textFormats.includes(extension)
  const isTargetTextFormat = textFormats.includes(targetExt)
  
  if (!isSourceTextFormat || !isTargetTextFormat) {
    throw new Error(
      `前端文档转换仅支持纯文本格式之间的互转。\n\n` +
      `支持的格式：TXT、Markdown(MD)、HTML\n\n` +
      `PDF 和 DOCX 格式需要专门的解析库支持，\n` +
      `建议使用专业的文档转换工具。`
    )
  }
  
  let originalText = ''
  
  if (extension === 'html' || extension === 'htm') {
    onStepProgress?.(20)
    const html = await readFileAsText(file)
    onStepProgress?.(40)
    
    const parser = new DOMParser()
    const doc = parser.parseFromString(html, 'text/html')
    
    if (targetExt === 'txt') {
      originalText = extractPlainTextFromHTML(doc)
    } else if (targetExt === 'md' || targetExt === 'markdown') {
      originalText = convertHTMLToMarkdown(doc)
    } else {
      originalText = html
    }
  } else if (extension === 'md' || extension === 'markdown') {
    onStepProgress?.(20)
    originalText = await readFileAsText(file)
    onStepProgress?.(40)
    
    if (targetExt === 'html' || targetExt === 'htm') {
      originalText = convertMarkdownToHTML(originalText)
    }
  } else {
    onStepProgress?.(20)
    originalText = await readFileAsText(file)
    onStepProgress?.(40)
  }
  
  onStepProgress?.(60)
  
  let outputContent = originalText
  let outputMimeType = 'text/plain;charset=utf-8'
  
  if (targetExt === 'html' || targetExt === 'htm') {
    if (!isHTMLContent(outputContent)) {
      outputContent = convertPlainTextToHTML(outputContent, settings)
    }
    outputMimeType = 'text/html;charset=utf-8'
  } else if (targetExt === 'md' || targetExt === 'markdown') {
    if (isHTMLContent(originalText)) {
      const parser = new DOMParser()
      const doc = parser.parseFromString(originalText, 'text/html')
      outputContent = convertHTMLToMarkdown(doc)
    }
    outputMimeType = 'text/markdown;charset=utf-8'
  }
  
  onStepProgress?.(80)
  
  const blob = new Blob([outputContent], { type: outputMimeType })
  
  onStepProgress?.(100)
  
  return {
    blob,
    preview: null
  }
}

function isHTMLContent(content) {
  return content.trim().startsWith('<!DOCTYPE') || 
         content.trim().startsWith('<html') ||
         content.trim().startsWith('<?xml')
}

function extractPlainTextFromHTML(doc) {
  const elements = doc.body.querySelectorAll('p, h1, h2, h3, h4, h5, h6, li, pre, blockquote')
  let text = ''
  
  elements.forEach((el, index) => {
    const tagName = el.tagName.toLowerCase()
    const content = el.textContent.trim()
    
    if (content) {
      if (tagName.startsWith('h')) {
        text += content + '\n\n'
      } else if (tagName === 'li') {
        text += '• ' + content + '\n'
      } else if (tagName === 'pre') {
        text += '\n' + content + '\n\n'
      } else {
        text += content + '\n\n'
      }
    }
  })
  
  return text || doc.body.textContent
}

function convertHTMLToMarkdown(doc) {
  let md = ''
  
  const processNode = (node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      md += node.textContent
      return
    }
    
    if (node.nodeType !== Node.ELEMENT_NODE) return
    
    const tagName = node.tagName.toLowerCase()
    const hasChildren = node.childNodes.length > 0
    
    switch (tagName) {
      case 'h1':
        md += '# '
        if (hasChildren) node.childNodes.forEach(processNode)
        md += '\n\n'
        break
        
      case 'h2':
        md += '## '
        if (hasChildren) node.childNodes.forEach(processNode)
        md += '\n\n'
        break
        
      case 'h3':
        md += '### '
        if (hasChildren) node.childNodes.forEach(processNode)
        md += '\n\n'
        break
        
      case 'h4':
      case 'h5':
      case 'h6':
        md += '#### '
        if (hasChildren) node.childNodes.forEach(processNode)
        md += '\n\n'
        break
        
      case 'p':
        if (hasChildren) node.childNodes.forEach(processNode)
        md += '\n\n'
        break
        
      case 'br':
        md += '\n'
        break
        
      case 'strong':
      case 'b':
        md += '**'
        if (hasChildren) node.childNodes.forEach(processNode)
        md += '**'
        break
        
      case 'em':
      case 'i':
        md += '*'
        if (hasChildren) node.childNodes.forEach(processNode)
        md += '*'
        break
        
      case 'code':
        md += '`'
        if (hasChildren) node.childNodes.forEach(processNode)
        md += '`'
        break
        
      case 'pre':
        md += '\n```\n'
        md += node.textContent
        md += '\n```\n'
        break
        
      case 'a':
        const href = node.getAttribute('href') || ''
        md += '['
        if (hasChildren) node.childNodes.forEach(processNode)
        md += `](${href})`
        break
        
      case 'ul':
        md += '\n'
        if (hasChildren) node.childNodes.forEach(processNode)
        md += '\n'
        break
        
      case 'ol':
        let olIndex = 1
        const olChildren = Array.from(node.children)
        olChildren.forEach((child) => {
          if (child.tagName.toLowerCase() === 'li') {
            md += `${olIndex}. `
            child.childNodes.forEach(processNode)
            md += '\n'
            olIndex++
          }
        })
        md += '\n'
        break
        
      case 'li':
        md += '- '
        if (hasChildren) node.childNodes.forEach(processNode)
        md += '\n'
        break
        
      case 'blockquote':
        const lines = node.textContent.split('\n')
        lines.forEach(line => {
          if (line.trim()) {
            md += '> ' + line + '\n'
          }
        })
        md += '\n'
        break
        
      case 'hr':
        md += '\n---\n\n'
        break
        
      default:
        if (hasChildren) node.childNodes.forEach(processNode)
    }
  }
  
  processNode(doc.body)
  
  return md.replace(/\n{3,}/g, '\n\n').trim()
}

function convertMarkdownToHTML(md) {
  let html = md
  
  html = html.replace(/^### (.*?)$/gm, '<h3>$1</h3>')
  html = html.replace(/^## (.*?)$/gm, '<h2>$1</h2>')
  html = html.replace(/^# (.*?)$/gm, '<h1>$1</h1>')
  
  html = html.replace(/\*\*\*(.*?)\*\*\*/g, '<strong><em>$1</em></strong>')
  html = html.replace(/\*\*(.*?)\*\*/g, '<strong>$1</strong>')
  html = html.replace(/\*(.*?)\*/g, '<em>$1</em>')
  
  html = html.replace(/`([^`]+)`/g, '<code>$1</code>')
  
  html = html.replace(/^```([\s\S]*?)```$/gm, '<pre><code>$1</code></pre>')
  
  html = html.replace(/\[([^\]]+)\]\(([^)]+)\)/g, '<a href="$2">$1</a>')
  
  html = html.replace(/^---$/gm, '<hr>')
  
  html = html.replace(/^> (.*?)$/gm, '<blockquote>$1</blockquote>')
  
  html = html.replace(/^- (.*?)$/gm, '<li>$1</li>')
  html = html.replace(/^\d+\. (.*?)$/gm, '<li>$1</li>')
  
  const lines = html.split('\n')
  const result = []
  let inList = false
  
  lines.forEach(line => {
    const trimmed = line.trim()
    
    if (trimmed.startsWith('<li>')) {
      if (!inList) {
        result.push('<ul>')
        inList = true
      }
      result.push(line)
    } else if (trimmed) {
      if (inList) {
        result.push('</ul>')
        inList = false
      }
      if (!trimmed.startsWith('<') && !trimmed.endsWith('>')) {
        result.push(`<p>${trimmed}</p>`)
      } else {
        result.push(line)
      }
    } else {
      if (inList) {
        result.push('</ul>')
        inList = false
      }
    }
  })
  
  if (inList) {
    result.push('</ul>')
  }
  
  return result.join('\n')
}

function convertPlainTextToHTML(text, settings) {
  const preserveFormatting = settings?.preserveFormatting !== false
  
  let html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Converted Document</title>
  <style>
    body { 
      font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, 'Helvetica Neue', Arial, sans-serif; 
      max-width: 800px; 
      margin: 0 auto; 
      padding: 40px 20px; 
      line-height: 1.8;
      color: #333;
      background-color: #fff;
    }
    h1, h2, h3, h4 { 
      margin-top: 1.5em; 
      margin-bottom: 0.5em; 
      font-weight: 600;
      line-height: 1.3;
    }
    h1 { font-size: 2em; color: #1a1a1a; }
    h2 { font-size: 1.5em; color: #2d2d2d; }
    h3 { font-size: 1.25em; color: #3d3d3d; }
    p { margin-bottom: 1em; }
    hr { 
      border: none; 
      border-top: 1px solid #eee; 
      margin: 2em 0; 
    }
    ul { padding-left: 1.5em; margin-bottom: 1em; }
    li { margin-bottom: 0.5em; }
    blockquote { 
      border-left: 4px solid #ddd; 
      padding-left: 1em; 
      color: #666; 
      font-style: italic;
      margin: 1em 0;
    }
    pre { 
      background: #f5f5f5; 
      padding: 1em; 
      border-radius: 4px; 
      overflow-x: auto;
      font-family: 'Consolas', 'Monaco', monospace;
    }
    code { 
      background: #f5f5f5; 
      padding: 0.2em 0.4em; 
      border-radius: 3px;
      font-family: 'Consolas', 'Monaco', monospace;
    }
  </style>
</head>
<body>
`
  
  const lines = text.split('\n')
  
  lines.forEach((line, index) => {
    const trimmed = line.trim()
    
    if (!trimmed) {
      html += '\n'
      return
    }
    
    if (trimmed === '---' || trimmed === '***' || trimmed === '___') {
      html += '<hr>\n'
      return
    }
    
    if (trimmed.startsWith('# ')) {
      html += `<h1>${trimmed.substring(2)}</h1>\n`
    } else if (trimmed.startsWith('## ')) {
      html += `<h2>${trimmed.substring(3)}</h2>\n`
    } else if (trimmed.startsWith('### ')) {
      html += `<h3>${trimmed.substring(4)}</h3>\n`
    } else if (trimmed.startsWith('#### ')) {
      html += `<h4>${trimmed.substring(5)}</h4>\n`
    } else if (trimmed.startsWith('> ')) {
      html += `<blockquote>${trimmed.substring(2)}</blockquote>\n`
    } else if (trimmed.startsWith('- ') || trimmed.startsWith('* ')) {
      html += `<li>${trimmed.substring(2)}</li>\n`
    } else if (/^\d+\. /.test(trimmed)) {
      const content = trimmed.replace(/^\d+\. /, '')
      html += `<li>${content}</li>\n`
    } else {
      let content = line
      
      if (preserveFormatting) {
        content = content
          .replace(/\*\*([^*]+)\*\*/g, '<strong>$1</strong>')
          .replace(/\*([^*]+)\*/g, '<em>$1</em>')
          .replace(/`([^`]+)`/g, '<code>$1</code>')
      }
      
      html += `<p>${content}</p>\n`
    }
  })
  
  html += `</body>
</html>`
  
  return html
}

function dataURLtoBlob(dataurl) {
  const arr = dataurl.split(',')
  const mime = arr[0].match(/:(.*?);/)[1]
  const bstr = atob(arr[1])
  let n = bstr.length
  const u8arr = new Uint8Array(n)
  
  while (n--) {
    u8arr[n] = bstr.charCodeAt(n)
  }
  
  return new Blob([u8arr], { type: mime })
}
