
import { useEffect, useState } from 'react'
import mammoth from 'mammoth'
import * as XLSX from 'xlsx'
import { Document, Packer, Paragraph } from 'docx'
import PptxGenJS from 'pptxgenjs'
import { PDFDocument, degrees } from 'pdf-lib'
import html2pdf from 'html2pdf.js'
import { getDocument, GlobalWorkerOptions } from 'pdfjs-dist'
import pdfWorker from 'pdfjs-dist/build/pdf.worker.min.mjs?url'
import { createConverter } from 'reamkit'

const reamConverter = createConverter()

GlobalWorkerOptions.workerSrc = pdfWorker

type Props = {
  file: File
  category: 'document' | 'pdf'
}

export default function DocumentPdfTools({ file, category }: Props) {
  const [format, setFormat] = useState('')
  const [pageRange, setPageRange] = useState('1')
  const [rotation, setRotation] = useState('90')
  const [compressionQuality, setCompressionQuality] = useState('0.65')
  const [mergeFiles, setMergeFiles] = useState<File[]>([])
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState('')
  const [outputUrl, setOutputUrl] = useState<string | null>(null)
  const [outputName, setOutputName] = useState('')

  useEffect(() => {
    return () => {
      if (outputUrl) URL.revokeObjectURL(outputUrl)
    }
  }, [outputUrl])

  useEffect(() => {
    setError('')
    setOutputUrl(null)
    setOutputName('')
    setFormat('')
    setMergeFiles([])
  }, [file])

  function saveResult(blob: Blob, name: string) {
    setOutputUrl(URL.createObjectURL(blob))
    setOutputName(name)
  }

  async function convert() {
    if (busy || !format) return

    const loadingStartedAt = Date.now()
    setBusy(true)
    setError('')
    setOutputUrl(null)

    const baseName = file.name.replace(/\.[^/.]+$/, '')
    const extension = file.name.split('.').pop()?.toLowerCase()

    try {
      if (category === 'document') {
        if (extension === 'docx' && format === 'txt') {
          const result = await mammoth.extractRawText({
            arrayBuffer: await file.arrayBuffer(),
          })
          saveResult(
            new Blob([result.value], { type: 'text/plain;charset=utf-8' }),
            `${baseName}.txt`,
          )
        } else if (extension === 'docx' && format === 'html') {
          const result = await mammoth.convertToHtml({
            arrayBuffer: await file.arrayBuffer(),
          })
          const html = `<!DOCTYPE html><html lang="ko"><head><meta charset="UTF-8"><title>${baseName}</title></head><body>${result.value}</body></html>`
          saveResult(
            new Blob([html], { type: 'text/html;charset=utf-8' }),
            `${baseName}.html`,
          )
        } else if (extension === 'docx' && format === 'pdf') {
          const result = await mammoth.convertToHtml({
            arrayBuffer: await file.arrayBuffer(),
          })

          const container = document.createElement('div')
          container.innerHTML = result.value
          container.style.width = '794px'
          container.style.padding = '30px'
          container.style.background = '#ffffff'
          container.style.color = '#000000'
          container.style.fontFamily = 'Arial, sans-serif'
          document.body.appendChild(container)

          try {
            const output = await html2pdf()
              .set({
                margin: 10,
                image: { type: 'jpeg', quality: 0.95 },
                html2canvas: { scale: 2, useCORS: true },
                jsPDF: {
                  unit: 'mm',
                  format: 'a4',
                  orientation: 'portrait',
                },
              })
              .from(container)
              .outputPdf('blob')

            saveResult(output, `${baseName}.pdf`)
          } finally {
            document.body.removeChild(container)
          }
        } else if (['xlsx', 'xls'].includes(extension || '') && format === 'csv') {
          const workbook = XLSX.read(await file.arrayBuffer(), { type: 'array' })
          const firstSheet = workbook.Sheets[workbook.SheetNames[0]]
          const csv = XLSX.utils.sheet_to_csv(firstSheet)

          saveResult(
            new Blob(['\uFEFF', csv], { type: 'text/csv;charset=utf-8' }),
            `${baseName}.csv`,
          )
        } else if (extension === 'csv' && format === 'xlsx') {
          const workbook = XLSX.read(await file.text(), { type: 'string' })
          const output = XLSX.write(workbook, {
            bookType: 'xlsx',
            type: 'array',
          })

          saveResult(
            new Blob([output], {
              type: 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            }),
            `${baseName}.xlsx`,
          )
        } else if (extension === 'txt' && format === 'docx') {
          const text = await file.text()
          const paragraphs = text.split(/\r?\n/).map(
            (line) => new Paragraph({ text: line }),
          )

          const documentFile = new Document({
            sections: [{ children: paragraphs }],
          })

          saveResult(
            await Packer.toBlob(documentFile),
            `${baseName}.docx`,
          )
        } else if (extension === 'txt' && format === 'pptx') {
          const text = await file.text()
          const pptx = new PptxGenJS()
          pptx.layout = 'LAYOUT_WIDE'

          const lines = text.split(/\r?\n/)

          for (let i = 0; i < lines.length; i += 18) {
            const slide = pptx.addSlide()
            slide.addText(lines.slice(i, i + 18).join('\n'), {
              x: 0.6,
              y: 0.5,
              w: 12,
              h: 6.3,
              fontFace: 'Arial',
              fontSize: 18,
              valign: 'top',
              color: '333333',
              margin: 0.15,
            })
          }

          const output = await pptx.write({ outputType: 'blob' })
          saveResult(output as Blob, `${baseName}.pptx`)
                } else if (
  ['doc', 'ppt', 'pptx'].includes(extension || '') &&
  format === 'pptx-pdf'
) {
          const inputBytes = new Uint8Array(await file.arrayBuffer())

          const result = await reamConverter.convert(inputBytes, {
            to: 'pdf',
          })

          saveResult(
            new Blob([result.bytes.slice().buffer as ArrayBuffer], {
              type: 'application/pdf',
            }),
            `${baseName}.pdf`,
          )
        } else {
          throw new Error('선택한 파일과 변환 형식의 조합은 지원하지 않습니다.')
        }
      } else if (category === 'pdf') {
        if (format === 'pdf-pages') {
          const source = await PDFDocument.load(await file.arrayBuffer())
          const total = source.getPageCount()
          const match = pageRange.trim().match(/^(\d+)(?:\s*-\s*(\d+))?$/)

          if (!match) {
            throw new Error('페이지 범위를 입력해 주세요. 예: 1 또는 2-5')
          }

          const start = Number(match[1])
          const end = Number(match[2] || match[1])

          if (start < 1 || end < start || end > total) {
            throw new Error(`페이지 범위는 1~${total} 사이여야 합니다.`)
          }

          const result = await PDFDocument.create()
          const indices = Array.from(
            { length: end - start + 1 },
            (_, index) => start - 1 + index,
          )

          const pages = await result.copyPages(source, indices)
          pages.forEach((page) => result.addPage(page))

          const bytes = await result.save()

          saveResult(
            new Blob([Uint8Array.from(bytes).buffer as ArrayBuffer], {
              type: 'application/pdf',
            }),
            `${baseName}_pages_${start}-${end}.pdf`,
          )
        } else if (format === 'pdf-merge') {
          if (mergeFiles.length === 0) {
            throw new Error('합칠 PDF 파일을 추가해 주세요.')
          }

          const result = await PDFDocument.create()
          const allFiles = [file, ...mergeFiles]

          for (const pdfFile of allFiles) {
            const source = await PDFDocument.load(await pdfFile.arrayBuffer())
            const pages = await result.copyPages(
              source,
              source.getPageIndices(),
            )
            pages.forEach((page) => result.addPage(page))
          }

          const bytes = await result.save()

          saveResult(
            new Blob([Uint8Array.from(bytes).buffer as ArrayBuffer], {
              type: 'application/pdf',
            }),
            `${baseName}_merged.pdf`,
          )
        } else if (format === 'pdf-rotate') {
          const pdf = await PDFDocument.load(await file.arrayBuffer())
          const angle = Number(rotation)

          pdf.getPages().forEach((page) => {
            page.setRotation(
              degrees((page.getRotation().angle + angle) % 360),
            )
          })

          const bytes = await pdf.save()

          saveResult(
            new Blob([Uint8Array.from(bytes).buffer as ArrayBuffer], {
              type: 'application/pdf',
            }),
            `${baseName}_rotated.pdf`,
          )
        } else if (format === 'pdf-compress') {
          const source = await getDocument({
            data: new Uint8Array(await file.arrayBuffer()),
          }).promise

          const result = await PDFDocument.create()
          const quality = Number(compressionQuality)

          for (let i = 1; i <= source.numPages; i++) {
            const page = await source.getPage(i)
            const originalViewport = page.getViewport({ scale: 1 })
            const renderViewport = page.getViewport({ scale: 1.3 })

            const canvas = document.createElement('canvas')
            const context = canvas.getContext('2d')

            if (!context) {
              throw new Error('PDF 페이지를 이미지로 변환할 수 없습니다.')
            }

            canvas.width = Math.ceil(renderViewport.width)
            canvas.height = Math.ceil(renderViewport.height)

            await page.render({
              canvas,
              canvasContext: context,
              viewport: renderViewport,
            }).promise

            const imageBlob = await new Promise<Blob>((resolve, reject) => {
              canvas.toBlob(
                (blob) => {
                  if (blob) resolve(blob)
                  else reject(new Error('이미지 압축에 실패했습니다.'))
                },
                'image/jpeg',
                quality,
              )
            })

            const image = await result.embedJpg(
              await imageBlob.arrayBuffer(),
            )

            const outputPage = result.addPage([
              originalViewport.width,
              originalViewport.height,
            ])

            outputPage.drawImage(image, {
              x: 0,
              y: 0,
              width: originalViewport.width,
              height: originalViewport.height,
            })

            canvas.width = 0
            canvas.height = 0
            page.cleanup()
          }

          const bytes = await result.save({ useObjectStreams: true })

          saveResult(
            new Blob([Uint8Array.from(bytes).buffer as ArrayBuffer], {
              type: 'application/pdf',
            }),
            `${baseName}_compressed.pdf`,
          )
        } else if (format === 'pdf-docx') {
          const pdf = await getDocument({
            data: new Uint8Array(await file.arrayBuffer()),
          }).promise

          const paragraphs: Paragraph[] = []

          for (let i = 1; i <= pdf.numPages; i++) {
            const page = await pdf.getPage(i)
            const content = await page.getTextContent()
            const text = content.items
              .map((item) => ('str' in item ? item.str : ''))
              .join(' ')

            paragraphs.push(new Paragraph({ text }))
          }

          const documentFile = new Document({
            sections: [{ children: paragraphs }],
          })

          saveResult(
            await Packer.toBlob(documentFile),
            `${baseName}.docx`,
          )
        } else if (format === 'pdf-jpg' || format === 'pdf-png') {
          const pdf = await getDocument({
            data: new Uint8Array(await file.arrayBuffer()),
          }).promise

          const page = await pdf.getPage(1)
          const viewport = page.getViewport({ scale: 1.5 })
          const canvas = document.createElement('canvas')
          const context = canvas.getContext('2d')

          if (!context) throw new Error('이미지를 생성할 수 없습니다.')

          canvas.width = viewport.width
          canvas.height = viewport.height

          await page.render({
            canvas,
            canvasContext: context,
            viewport,
          }).promise

          const mime = format === 'pdf-jpg' ? 'image/jpeg' : 'image/png'

          const blob = await new Promise<Blob>((resolve, reject) => {
            canvas.toBlob(
              (result) => {
                if (result) resolve(result)
                else reject(new Error('이미지 변환에 실패했습니다.'))
              },
              mime,
              0.92,
            )
          })

          saveResult(
            blob,
            `${baseName}.${format === 'pdf-jpg' ? 'jpg' : 'png'}`,
          )

          canvas.width = 0
          canvas.height = 0
        } else {
          throw new Error('지원하지 않는 PDF 변환 형식입니다.')
        }

      }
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

  setBusy(false)
}
  }

  const extension = file.name.split('.').pop()?.toLowerCase()

  const options =
    category === 'pdf'
      ? [
          { value: 'pdf-pages', label: 'PDF 페이지 추출' },
          { value: 'pdf-merge', label: 'PDF 병합' },
          { value: 'pdf-rotate', label: 'PDF 페이지 회전' },
          { value: 'pdf-compress', label: 'PDF 압축' },
          { value: 'pdf-jpg', label: 'PDF → JPG (첫 페이지)' },
          { value: 'pdf-png', label: 'PDF → PNG (첫 페이지)' },
          { value: 'pdf-docx', label: 'PDF → Word DOCX (텍스트)' },
        ]
      : ['doc', 'ppt', 'pptx'].includes(extension || '')
        ? [{ value: 'pptx-pdf', label: 'PDF 문서로 변환' }]
        : extension === 'docx'
          ? [
              { value: 'txt', label: 'TXT 텍스트로 변환' },
              { value: 'html', label: 'HTML 문서로 변환' },
              { value: 'pdf', label: 'PDF 문서로 변환' },
            ]
          : ['xlsx', 'xls'].includes(extension || '')
            ? [{ value: 'csv', label: 'CSV 스프레드시트로 변환' }]
            : extension === 'csv'
              ? [{ value: 'xlsx', label: 'Excel XLSX로 변환' }]
              : extension === 'txt'
                ? [
                    { value: 'docx', label: 'Word DOCX로 변환' },
                    { value: 'pptx', label: 'PowerPoint PPTX로 변환' },
                  ]
                : []


  return (
    <div className="conversion-controls">
      <label htmlFor="document-format">변환할 형식</label>

      <select
        id="document-format"
        value={format}
        onChange={(event) => {
          setFormat(event.target.value)
          setError('')
          setOutputUrl(null)
        }}
      >
        <option value="">변환 형식을 선택하세요</option>
        {options.map((option) => (
          <option key={option.value} value={option.value}>
            {option.label}
          </option>
        ))}
      </select>

      {category === 'pdf' && format === 'pdf-pages' && (
        <>
          <label htmlFor="pdf-pages">추출할 페이지 범위</label>
          <input
            id="pdf-pages"
            value={pageRange}
            onChange={(event) => setPageRange(event.target.value)}
            placeholder="예: 1 또는 2-5"
          />
        </>
      )}

      {category === 'pdf' && format === 'pdf-merge' && (
        <>
          <label htmlFor="merge-files">추가할 PDF 파일</label>
          <input
            id="merge-files"
            type="file"
            accept=".pdf,application/pdf"
            multiple
            onChange={(event) =>
              setMergeFiles(Array.from(event.target.files || []))
            }
          />
          <p className="selection-note">
            현재 선택한 PDF 뒤에 추가 파일을 순서대로 합칩니다.
          </p>
        </>
      )}

      {category === 'pdf' && format === 'pdf-rotate' && (
        <>
          <label htmlFor="pdf-rotation">회전 각도</label>
          <select
            id="pdf-rotation"
            value={rotation}
            onChange={(event) => setRotation(event.target.value)}
          >
            <option value="90">90도 시계 방향</option>
            <option value="180">180도</option>
            <option value="270">270도 시계 방향</option>
          </select>
        </>
      )}
            {category === 'pdf' && format === 'pdf-compress' && (
        <>
          <label htmlFor="pdf-quality">압축 품질</label>
          <select
            id="pdf-quality"
            value={compressionQuality}
            onChange={(event) => setCompressionQuality(event.target.value)}
          >
            <option value="0.85">고품질 - 용량 감소 적음</option>
            <option value="0.65">균형 - 권장</option>
            <option value="0.45">고압축 - 화질 저하 가능</option>
          </select>
          <p className="selection-note">
            모든 페이지를 이미지로 변환해 PDF 용량을 줄입니다.
            텍스트 선택 및 검색 기능은 유지되지 않습니다.
          </p>
        </>
      )}

      {options.length === 0 && (
        <p className="selection-note">
          이 파일 형식은 아직 지원하지 않습니다.
        </p>
      )}

      <button
        className="primary-button convert-button"
        onClick={convert}
        disabled={busy || !format || options.length === 0}
      >
        {busy ? '변환 중...' : '파일 변환하기'}
      </button>

      {busy && (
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
          <a
            className="primary-button download-button"
            href={outputUrl}
            download={outputName}
          >
            변환 파일 다운로드
          </a>
        </div>
      )}

      <p className="selection-note">
        파일은 서버로 전송되지 않고 현재 브라우저에서 처리됩니다.
      </p>
    </div>
  )
}
