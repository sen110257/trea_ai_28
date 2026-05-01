import { 
  readFileAsDataURL, 
  readFileAsArrayBuffer, 
  readFileAsText,
  getFileNameWithoutExtension,
  getFileExtension,
  getMimeType
} from './helpers'

export async function convertFiles(files, category, targetFormat, settings, onProgress) {
  const results = []
  const total = files.length
  
  for (let i = 0; i < files.length; i++) {
    const file = files[i]
    const progress = (i / total) * 100
    onProgress(progress)
    
    try {
      const result = await convertSingleFile(file, category, targetFormat, settings)
      results.push({
        ...result,
        originalId: i
      })
    } catch (error) {
      console.error(`Failed to convert ${file.name}:`, error)
      results.push({
        success: false,
        error: error.message,
        originalName: file.name,
        originalId: i
      })
    }
    
    onProgress(((i + 1) / total) * 100)
    await new Promise(resolve => setTimeout(resolve, 50))
  }
  
  return results
}

async function convertSingleFile(file, category, targetFormat, settings) {
  const originalName = file.name
  const baseName = getFileNameWithoutExtension(originalName)
  const outputName = `${baseName}.${targetFormat.toLowerCase()}`
  
  let result
  
  switch (category) {
    case 'image':
      result = await convertImage(file, targetFormat, settings)
      break
    case 'video':
      result = await convertVideo(file, targetFormat, settings)
      break
    case 'audio':
      result = await convertAudio(file, targetFormat, settings)
      break
    case 'document':
      result = await convertDocument(file, targetFormat, settings)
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

async function convertImage(file, targetFormat, settings) {
  const dataUrl = await readFileAsDataURL(file)
  
  return new Promise((resolve, reject) => {
    const img = new Image()
    
    img.onload = () => {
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
      
      const targetMime = getMimeType(targetFormat)
      
      if (targetFormat.toLowerCase() === 'jpg' || targetFormat.toLowerCase() === 'jpeg') {
        ctx.fillStyle = '#FFFFFF'
        ctx.fillRect(0, 0, width, height)
      }
      
      ctx.drawImage(img, 0, 0, width, height)
      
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
      } else {
        outputDataUrl = canvas.toDataURL('image/jpeg', quality)
      }
      
      const blob = dataURLtoBlob(outputDataUrl)
      
      resolve({
        blob,
        preview: outputDataUrl
      })
    }
    
    img.onerror = () => {
      reject(new Error('无法加载图片'))
    }
    
    img.src = dataUrl
  })
}

async function convertVideo(file, targetFormat, settings) {
  const arrayBuffer = await readFileAsArrayBuffer(file)
  
  const mimeType = getMimeType(targetFormat)
  
  try {
    if (window.MediaRecorder) {
      const videoBlob = new Blob([arrayBuffer], { type: file.type })
      const videoUrl = URL.createObjectURL(videoBlob)
      
      const video = document.createElement('video')
      video.src = videoUrl
      video.muted = true
      
      await new Promise((resolve, reject) => {
        video.onloadedmetadata = () => resolve()
        video.onerror = () => reject(new Error('无法加载视频'))
        video.load()
      })
      
      const canvas = document.createElement('canvas')
      canvas.width = video.videoWidth
      canvas.height = video.videoHeight
      const ctx = canvas.getContext('2d')
      
      const stream = canvas.captureStream(30)
      
      let audioStream = null
      try {
        const audioContext = new AudioContext()
        const mediaStreamDestination = audioContext.createMediaStreamDestination()
        audioStream = mediaStreamDestination.stream
      } catch (e) {
        console.log('Audio context not available')
      }
      
      const combinedStream = new MediaStream([
        ...stream.getVideoTracks(),
        ...(audioStream ? audioStream.getAudioTracks() : [])
      ])
      
      const recorderOptions = getRecorderOptions(targetFormat, settings)
      
      const chunks = []
      const mediaRecorder = new MediaRecorder(combinedStream, recorderOptions)
      
      mediaRecorder.ondataavailable = (e) => {
        if (e.data.size > 0) {
          chunks.push(e.data)
        }
      }
      
      return new Promise((resolve, reject) => {
        mediaRecorder.onstop = () => {
          const blob = new Blob(chunks, { type: recorderOptions.mimeType || 'video/webm' })
          URL.revokeObjectURL(videoUrl)
          
          resolve({
            blob,
            preview: null
          })
        }
        
        mediaRecorder.onerror = (e) => {
          URL.revokeObjectURL(videoUrl)
          reject(e.error || new Error('录制失败'))
        }
        
        video.currentTime = 0
        video.play()
        
        const drawFrame = () => {
          if (!video.paused && !video.ended) {
            ctx.drawImage(video, 0, 0, canvas.width, canvas.height)
            requestAnimationFrame(drawFrame)
          }
        }
        drawFrame()
        
        mediaRecorder.start()
        
        const duration = Math.min(video.duration * 1000, 10000)
        setTimeout(() => {
          mediaRecorder.stop()
          video.pause()
        }, duration)
      })
    }
  } catch (error) {
    console.warn('Video conversion fallback:', error)
  }
  
  const blob = new Blob([arrayBuffer], { type: mimeType })
  return {
    blob,
    preview: null
  }
}

function getRecorderOptions(targetFormat, settings) {
  const qualityBitrates = {
    low: 1000000,
    medium: 2500000,
    high: 5000000,
    very_high: 10000000
  }
  
  const bitrate = settings.bitrate ? settings.bitrate * 1000 : qualityBitrates[settings.quality] || 2500000
  
  const formatMimes = {
    mp4: 'video/mp4',
    webm: 'video/webm;codecs=vp9,opus',
    mkv: 'video/webm'
  }
  
  const preferredMime = formatMimes[targetFormat.toLowerCase()]
  
  const availableMimes = [
    'video/webm;codecs=vp9,opus',
    'video/webm;codecs=vp8,opus',
    'video/webm',
    'video/mp4',
    ''
  ]
  
  let selectedMime = preferredMime
  if (selectedMime && !MediaRecorder.isTypeSupported(selectedMime)) {
    for (const mime of availableMimes) {
      if (MediaRecorder.isTypeSupported(mime)) {
        selectedMime = mime
        break
      }
    }
  }
  
  const options = { videoBitsPerSecond: bitrate }
  if (selectedMime) {
    options.mimeType = selectedMime
  }
  
  return options
}

async function convertAudio(file, targetFormat, settings) {
  const arrayBuffer = await readFileAsArrayBuffer(file)
  
  try {
    if (window.AudioContext || window.webkitAudioContext) {
      const AudioContext = window.AudioContext || window.webkitAudioContext
      const audioContext = new AudioContext()
      
      const audioBuffer = await audioContext.decodeAudioData(arrayBuffer)
      
      if (settings.volume !== 1.0) {
        const gainNode = audioContext.createGain()
        gainNode.gain.value = settings.volume
        
        const source = audioContext.createBufferSource()
        source.buffer = audioBuffer
        source.connect(gainNode)
        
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
        const processedBuffer = await offlineContext.startRendering()
        
        const wavBlob = audioBufferToWav(processedBuffer)
        return {
          blob: wavBlob,
          preview: null
        }
      }
      
      const wavBlob = audioBufferToWav(audioBuffer)
      return {
        blob: wavBlob,
        preview: null
      }
    }
  } catch (error) {
    console.warn('Audio conversion fallback:', error)
  }
  
  const mimeType = getMimeType(targetFormat)
  const blob = new Blob([arrayBuffer], { type: mimeType })
  return {
    blob,
    preview: null
  }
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

async function convertDocument(file, targetFormat, settings) {
  const extension = getFileExtension(file.name)
  const targetExt = targetFormat.toLowerCase()
  
  try {
    if (targetExt === 'txt') {
      const text = await extractTextFromDocument(file, extension, settings)
      const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
      return { blob, preview: null }
    }
    
    if (targetExt === 'html' || targetExt === 'htm') {
      const text = await extractTextFromDocument(file, extension, settings)
      const html = `<!DOCTYPE html>
<html lang="zh-CN">
<head>
  <meta charset="UTF-8">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>Converted Document</title>
  <style>
    body { font-family: -apple-system, BlinkMacSystemFont, 'Segoe UI', Roboto, sans-serif; max-width: 800px; margin: 0 auto; padding: 20px; line-height: 1.6; }
  </style>
</head>
<body>
${text.split('\n').map(line => `<p>${line}</p>`).join('\n')}
</body>
</html>`
      const blob = new Blob([html], { type: 'text/html;charset=utf-8' })
      return { blob, preview: null }
    }
    
    if (targetExt === 'markdown' || targetExt === 'md') {
      const text = await extractTextFromDocument(file, extension, settings)
      const markdown = text
        .replace(/^(.+)$/gm, (match, p1) => {
          if (p1.trim() && p1.length < 100 && !p1.includes('.')) {
            return `## ${p1}`
          }
          return p1
        })
      
      const blob = new Blob([markdown], { type: 'text/markdown;charset=utf-8' })
      return { blob, preview: null }
    }
    
    const text = await extractTextFromDocument(file, extension, settings)
    const blob = new Blob([text], { type: 'text/plain;charset=utf-8' })
    return { blob, preview: null }
    
  } catch (error) {
    console.warn('Document conversion fallback:', error)
    const arrayBuffer = await readFileAsArrayBuffer(file)
    const blob = new Blob([arrayBuffer], { type: getMimeType(targetFormat) })
    return { blob, preview: null }
  }
}

async function extractTextFromDocument(file, extension, settings) {
  if (extension === 'txt' || extension === 'md' || extension === 'markdown') {
    return await readFileAsText(file)
  }
  
  if (extension === 'html' || extension === 'htm') {
    const html = await readFileAsText(file)
    const parser = new DOMParser()
    const doc = parser.parseFromString(html, 'text/html')
    return doc.body.textContent || html
  }
  
  try {
    if (extension === 'pdf') {
      const arrayBuffer = await readFileAsArrayBuffer(file)
      const text = await extractTextFromPDF(arrayBuffer)
      return text
    }
  } catch (e) {
    console.warn('PDF extraction failed:', e)
  }
  
  try {
    if (extension === 'docx' || extension === 'doc') {
      const arrayBuffer = await readFileAsArrayBuffer(file)
      const text = await extractTextFromDocx(arrayBuffer)
      return text
    }
  } catch (e) {
    console.warn('DOCX extraction failed:', e)
  }
  
  try {
    return await readFileAsText(file)
  } catch {
    return `[无法提取文本内容 - ${file.name}]`
  }
}

async function extractTextFromPDF(arrayBuffer) {
  const uint8Array = new Uint8Array(arrayBuffer)
  
  let text = ''
  const str = String.fromCharCode.apply(null, uint8Array)
  
  const textRegex = /\(([^)]+)\)/g
  const matches = str.match(textRegex)
  
  if (matches) {
    text = matches
      .map(m => m.slice(1, -1))
      .filter(t => t.length > 1 && !t.startsWith('/'))
      .join(' ')
  }
  
  return text || '[PDF文本提取需要pdf.js库支持]'
}

async function extractTextFromDocx(arrayBuffer) {
  try {
    const zip = await unzipDocx(arrayBuffer)
    
    if (zip['word/document.xml']) {
      const xmlContent = zip['word/document.xml']
      const parser = new DOMParser()
      const xmlDoc = parser.parseFromString(xmlContent, 'text/xml')
      
      const paragraphs = xmlDoc.getElementsByTagName('w:p')
      let text = ''
      
      for (const p of paragraphs) {
        const textNodes = p.getElementsByTagName('w:t')
        let pText = ''
        for (const t of textNodes) {
          pText += t.textContent
        }
        if (pText) {
          text += pText + '\n'
        }
      }
      
      return text || '[DOCX内容已成功解析但未找到文本]'
    }
    
    return '[无法解析DOCX文件结构]'
  } catch (error) {
    console.error('DOCX parsing error:', error)
    return '[DOCX解析失败，需要zip.js库支持]'
  }
}

async function unzipDocx(arrayBuffer) {
  const files = {}
  const view = new DataView(arrayBuffer)
  let offset = 0
  
  while (offset + 30 <= arrayBuffer.length) {
    const signature = view.getUint32(offset, true)
    
    if (signature === 0x04034b50) {
      const compressedSize = view.getUint32(offset + 18, true)
      const uncompressedSize = view.getUint32(offset + 22, true)
      const filenameLength = view.getUint16(offset + 26, true)
      const extraFieldLength = view.getUint16(offset + 28, true)
      
      const filenameBytes = new Uint8Array(arrayBuffer, offset + 30, filenameLength)
      const filename = new TextDecoder('utf-8').decode(filenameBytes)
      
      const dataOffset = offset + 30 + filenameLength + extraFieldLength
      
      if (uncompressedSize === compressedSize) {
        files[filename] = new TextDecoder('utf-8').decode(
          new Uint8Array(arrayBuffer, dataOffset, uncompressedSize)
        )
      }
      
      offset = dataOffset + compressedSize
    } else if (signature === 0x02014b50 || signature === 0x06054b50) {
      break
    } else {
      offset++
    }
  }
  
  return files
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
