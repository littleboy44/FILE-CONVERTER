import { useRef, useState, useEffect } from 'react'
import './App.css'
import DocumentPdfTools from './DocumentPdfTools'
import InfoPages from './InfoPages'

type Category = 'image' | 'pdf' | 'document'
type ImageFormat = 'image/png' | 'image/jpeg' | 'image/webp'

const categories: {
  id: Category
  label: string
  icon: string
  description: string
  accept: string
}[] = [
  {
    id: 'image',
    label: '이미지',
    icon: 'IMG',
    description: 'JPG, PNG, GIF, WebP, BMP 이미지 파일',
    accept: '.jpg,.jpeg,.png,.gif,.webp,.bmp',
  },
  {
    id: 'pdf',
    label: 'PDF',
    icon: 'PDF',
    description: 'PDF 파일을 선택해 주세요',
    accept: '.pdf',
  },
  {
    id: 'document',
    label: '문서',
    icon: 'DOC',
    description: 'DOC, DOCX, XLS, XLSX, PPT, PPTX, CSV, TXT 파일',
    accept: '.doc,.docx,.xls,.xlsx,.ppt,.pptx,.csv,.txt',
  },
]

function formatBytes(bytes: number) {
  if (bytes < 1024) return `${bytes} B`
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)} KB`
  return `${(bytes / (1024 * 1024)).toFixed(1)} MB`
}

function App() {
  const [category, setCategory] = useState<Category>('image')
  const [file, setFile] = useState<File | null>(null)
  const [dragging, setDragging] = useState(false)
  const [language, setLanguage] = useState('KO')
  const [targetFormat, setTargetFormat] = useState<ImageFormat>('image/webp')
  const [quality, setQuality] = useState(0.9)
  const [converting, setConverting] = useState(false)
  const [outputUrl, setOutputUrl] = useState<string | null>(null)
  const [outputName, setOutputName] = useState('')
  const [error, setError] = useState('')
  const fileInput = useRef<HTMLInputElement>(null)

  const activeCategory = categories.find((item) => item.id === category)!

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl)
    }
  }, [outputUrl])

  function clearResult() {
    if (outputUrl) URL.revokeObjectURL(outputUrl)
    setOutputUrl(null)
    setOutputName('')
    setError('')
  }

  function selectFile(selected: FileList | null) {
    if (selected && selected.length > 0) {
      clearResult()
      setFile(selected[0])
    }
  }

  function openFilePicker() {
    fileInput.current?.click()
  }

  function changeCategory(next: Category) {
    clearResult()
    setCategory(next)
    setFile(null)
  }


async function convertImage() {
  if (!file || converting) return

  if (!file.type.startsWith('image/')) {
    setError('이미지 파일만 변환할 수 있습니다.')
    return
  }

  const loadingStartedAt = Date.now()
  setConverting(true)
  clearResult()

  try {
    const image = await createImageBitmap(file)
    const canvas = document.createElement('canvas')
    canvas.width = image.width
    canvas.height = image.height

    const context = canvas.getContext('2d')
    if (!context) {
      image.close()
      throw new Error('이미지 처리 공간을 만들 수 없습니다.')
    }

    if (targetFormat === 'image/jpeg') {
      context.fillStyle = '#ffffff'
      context.fillRect(0, 0, canvas.width, canvas.height)
    }

    context.drawImage(image, 0, 0)
    image.close()

    const blob = await new Promise<Blob>((resolve, reject) => {
      canvas.toBlob(
        (result) =>
          result
            ? resolve(result)
            : reject(new Error('이미지 변환에 실패했습니다.')),
        targetFormat,
        quality,
      )
    })

    const extension =
      targetFormat === 'image/jpeg' ? 'jpg' : targetFormat.split('/')[1]
    const baseName = file.name.replace(/\.[^/.]+$/, '')
    const url = URL.createObjectURL(blob)

    setOutputName(`${baseName}.${extension}`)
    setOutputUrl(url)
  } catch (err) {
    setError(
      err instanceof Error ? err.message : '변환 중 오류가 발생했습니다.',
    )
  } finally {
    const elapsed = Date.now() - loadingStartedAt
    const remaining = Math.max(0, 650 - elapsed)

    if (remaining > 0) {
      await new Promise((resolve) => setTimeout(resolve, remaining))
    }

    setConverting(false)
  }
}


  return (
    <div className="site-shell">
      <header className="topbar">
      <a className="brand" href="#" aria-label="FileConverter 홈">
        <span className="brand-symbol">F</span>
        <span>File<span>Converter</span></span>
      </a>

<nav className="main-nav" aria-label="주요 메뉴">
  <a className="nav-link active" href="#">홈</a>
  <button className="nav-link" onClick={() => changeCategory('image')}>
    이미지 변환
  </button>
  <button className="nav-link" onClick={() => changeCategory('pdf')}>
    PDF 변환
  </button>
  <button className="nav-link" onClick={() => changeCategory('document')}>
    문서 변환
  </button>
</nav>

<div className="header-actions">
  <button
    className="language-button"
    onClick={() => setLanguage(language === 'KO' ? 'EN' : 'KO')}
  >
    {language} <span>⌄</span>
  </button>
  <button
    className="premium-button"
    onClick={() => alert('프리미엄 기능은 준비 중입니다.')}
  >
    프리미엄
  </button>
</div>
      </header>

      <main>

<section className="hero-section">
  <div className="hero-copy">
    <span className="eyebrow">SIMPLE · FAST · SECURE</span>
    <h1>
      필요한 파일 변환을<br />
      <span>더 쉽고 빠르게</span>
    </h1>
    <p>
      이미지, PDF, 문서 파일을 원하는 형식으로 변환하세요.
      <br className="desktop-break" />
      별도의 프로그램 설치 없이 간편하게 이용할 수 있습니다.
    </p>
    <div className="hero-buttons">
      <button className="primary-button" onClick={openFilePicker}>
        파일 변환 시작하기 <span>→</span>
      </button>
      <a className="secondary-button" href="#how-it-works">
        이용 방법
      </a>
    </div>
  </div>

  <div
    className="hero-art"
    aria-label="파일 변환 서비스 이미지"
  />
</section>


        <section className="converter-panel" id="upload">
          <div className="category-tabs" role="tablist" aria-label="변환 종류">
            {categories.map((item) => (
              <button
                key={item.id}
                role="tab"
                aria-selected={category === item.id}
                className={`category-tab ${category === item.id ? 'selected' : ''}`}
                onClick={() => changeCategory(item.id)}
              >
                <span className="tab-icon">{item.icon}</span>
                <span>{item.label}</span>
              </button>
            ))}
          </div>

          <input
            ref={fileInput}
            className="hidden-input"
            type="file"
            accept={activeCategory.accept}
            onChange={(event) => selectFile(event.target.files)}
          />

          <div
            className={`drop-zone ${dragging ? 'dragging' : ''} ${file ? 'has-file' : ''}`}
            onDragOver={(event) => { event.preventDefault(); setDragging(true) }}
            onDragLeave={() => setDragging(false)}
            onDrop={(event) => {
              event.preventDefault()
              setDragging(false)
              selectFile(event.dataTransfer.files)
            }}
          >
            {!file ? (
              <>
<div className="upload-icon" aria-hidden="true" />
                <h2>파일을 드래그 앤 드롭하거나 클릭하여 업로드하세요</h2>
                <p>{activeCategory.description}</p>
                <p className="file-limit">무료 파일 업로드 · 최대 용량은 추후 안내됩니다</p>
                <button className="primary-button file-button" onClick={openFilePicker}>
  파일 선택하기
</button>
              </>
            ) : (
              <div className="selected-file">
                <div className="selected-file-icon">FILE</div>
                <div className="selected-file-info">
                  <strong>{file.name}</strong>
                  <span>{formatBytes(file.size)} · 파일 선택 완료</span>
                </div>
                <button className="remove-file" onClick={() => { setFile(null); clearResult() }} aria-label="파일 제거">✕</button>

                {category === 'image' ? (
                  <div className="conversion-controls">
                    <label htmlFor="target-format">변환할 형식</label>
                    <select
                      id="target-format"
                      value={targetFormat}
                      onChange={(event) => { setTargetFormat(event.target.value as ImageFormat); clearResult() }}
                    >
                      <option value="image/webp">WebP</option>
                      <option value="image/jpeg">JPG</option>
                      <option value="image/png">PNG</option>
                    </select>

                    {targetFormat !== 'image/png' && (
                      <label className="quality-control">
                        이미지 품질: {Math.round(quality * 100)}%
                        <input
                          type="range"
                          min="0.5"
                          max="1"
                          step="0.05"
                          value={quality}
                          onChange={(event) => setQuality(Number(event.target.value))}
                        />
                      </label>
                    )}

                    <button className="primary-button convert-button" onClick={convertImage} disabled={converting}>
                      {converting ? '변환 중...' : '파일 변환하기'}
                    </button>


                    {converting && (
                      <div className="conversion-loading" role="status" aria-live="polite">
                        <div className="loading-files">
                          <div className="loading-file loading-file-source">FILE</div>
                          <div className="loading-arrow">→</div>
                          <div className="loading-file loading-file-target">FILE</div>
                        </div>
                        <strong>파일 형식을 변환하고 있습니다</strong>
                        <span>잠시만 기다려 주세요.</span>
                      </div>
                    )}


                    {error && <p className="conversion-error">{error}</p>}

                    {outputUrl && (
                      <div className="conversion-result">
                        <p>변환 완료: <strong>{outputName}</strong></p>
                        <a className="primary-button download-button" href={outputUrl} download={outputName}>
                          변환 파일 다운로드
                        </a>
                      </div>
                    )}
                    <p className="selection-note">파일은 서버로 전송되지 않고 현재 브라우저에서 처리됩니다.</p>
                  </div>
                ) : (
                  category === 'document' || category === 'pdf' ? (
                  <DocumentPdfTools file={file} category={category} />
                ) : (
                  <p className="selection-note">이 파일 형식의 변환 기능은 준비 중입니다.</p>
                )
                )}
              </div>
            )}
          </div>
        </section>


<section className="benefits" id="how-it-works">
  <article className="benefit-card benefit-speed">
    <span className="benefit-icon">01</span>
    <div>
      <h3>간편한 사용</h3>
      <p>복잡한 설치 없이 바로 이용</p>
    </div>
  </article>

  <article className="benefit-card benefit-safe">
    <span className="benefit-icon">02</span>
    <div>
      <h3>브라우저 내 처리</h3>
      <p>이미지 파일은 브라우저에서 변환</p>
    </div>
  </article>

  <article className="benefit-card benefit-free">
    <span className="benefit-icon">03</span>
    <div>
      <h3>다양한 파일 형식</h3>
      <p>이미지, PDF, 문서 변환 지원</p>
    </div>
  </article>
</section>

      </main>

      <InfoPages />`r`n`r`n      <footer className="site-footer">
        <a className="brand footer-brand" href="#"><span className="brand-symbol">F</span><span>File<span>Converter</span></span></a>
        <nav className="footer-links" aria-label="서비스 안내">
          <a href="#terms">이용약관</a><i>|</i>
          <a href="#privacy">개인정보처리방침</a><i>|</i>
          <a href="#help">도움말</a><i>|</i>
          <a href="mailto:Pinout6@gmail.com">문의하기</a>
        </nav>
        <p className="copyright">더 쉽고, 더 빠른 파일 변환의 시작　© 2026 FileConverter</p>
      </footer>
    </div>
  )
}


export default App