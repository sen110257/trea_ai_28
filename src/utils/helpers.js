export function formatFileSize(bytes) {
  if (bytes === 0) return '0 B'
  
  const k = 1024
  const sizes = ['B', 'KB', 'MB', 'GB']
  const i = Math.floor(Math.log(bytes) / Math.log(k))
  
  return parseFloat((bytes / Math.pow(k, i)).toFixed(2)) + ' ' + sizes[i]
}

export function downloadBlob(blob, filename) {
  const url = URL.createObjectURL(blob)
  const link = document.createElement('a')
  link.href = url
  link.download = filename
  document.body.appendChild(link)
  link.click()
  document.body.removeChild(link)
  setTimeout(() => {
    URL.revokeObjectURL(url)
  }, 100)
}

export function readFileAsText(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsText(file)
  })
}

export function readFileAsDataURL(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsDataURL(file)
  })
}

export function readFileAsArrayBuffer(file) {
  return new Promise((resolve, reject) => {
    const reader = new FileReader()
    reader.onload = () => resolve(reader.result)
    reader.onerror = () => reject(reader.error)
    reader.readAsArrayBuffer(file)
  })
}

export function getFileExtension(filename) {
  return filename.split('.').pop()?.toLowerCase() || ''
}

export function getFileNameWithoutExtension(filename) {
  const parts = filename.split('.')
  if (parts.length > 1) {
    parts.pop()
    return parts.join('.')
  }
  return filename
}

const toastContainer = {
  element: null,
  init() {
    if (!this.element) {
      this.element = document.createElement('div')
      this.element.className = 'fixed top-4 right-4 z-50 flex flex-col gap-2 pointer-events-none'
      document.body.appendChild(this.element)
    }
  }
}

export function showToast(message, type = 'info') {
  toastContainer.init()
  
  const typeStyles = {
    success: 'bg-green-500',
    error: 'bg-red-500',
    warning: 'bg-yellow-500',
    info: 'bg-primary-500'
  }
  
  const toast = document.createElement('div')
  toast.className = `${typeStyles[type] || typeStyles.info} text-white px-6 py-3 rounded-xl shadow-lg pointer-events-auto animate-slide-up`
  toast.textContent = message
  
  toastContainer.element.appendChild(toast)
  
  setTimeout(() => {
    toast.style.transition = 'all 0.3s ease'
    toast.style.opacity = '0'
    toast.style.transform = 'translateY(-10px)'
    setTimeout(() => {
      toast.remove()
    }, 300)
  }, 3000)
}

export async function createImageThumbnail(file, maxWidth = 200, maxHeight = 200) {
  return new Promise((resolve, reject) => {
    const img = new Image()
    const url = URL.createObjectURL(file)
    
    img.onload = () => {
      const canvas = document.createElement('canvas')
      let width = img.width
      let height = img.height
      
      if (width > maxWidth || height > maxHeight) {
        const ratio = Math.min(maxWidth / width, maxHeight / height)
        width *= ratio
        height *= ratio
      }
      
      canvas.width = width
      canvas.height = height
      
      const ctx = canvas.getContext('2d')
      ctx.drawImage(img, 0, 0, width, height)
      
      const thumbnail = canvas.toDataURL('image/jpeg', 0.7)
      URL.revokeObjectURL(url)
      resolve(thumbnail)
    }
    
    img.onerror = () => {
      URL.revokeObjectURL(url)
      resolve(null)
    }
    
    img.src = url
  })
}

export function getMimeType(format) {
  const mimeTypes = {
    jpg: 'image/jpeg',
    jpeg: 'image/jpeg',
    png: 'image/png',
    webp: 'image/webp',
    gif: 'image/gif',
    avif: 'image/avif',
    bmp: 'image/bmp',
    ico: 'image/x-icon',
    mp4: 'video/mp4',
    mov: 'video/quicktime',
    avi: 'video/x-msvideo',
    mkv: 'video/webm',
    flv: 'video/x-flv',
    wmv: 'video/x-ms-wmv',
    webm: 'video/webm',
    mp3: 'audio/mpeg',
    wav: 'audio/wav',
    flac: 'audio/flac',
    aac: 'audio/aac',
    ogg: 'audio/ogg',
    m4a: 'audio/mp4',
    pdf: 'application/pdf',
    docx: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
    txt: 'text/plain',
    markdown: 'text/markdown',
    md: 'text/markdown',
    html: 'text/html',
    htm: 'text/html'
  }
  
  return mimeTypes[format.toLowerCase()] || 'application/octet-stream'
}
