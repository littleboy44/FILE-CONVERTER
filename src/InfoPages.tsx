import { useEffect, useState } from 'react'

function InfoPages() {
  const [page, setPage] = useState('')

  useEffect(() => {
    const syncPage = () => {
      const hash = window.location.hash.replace('#', '')
      setPage(['terms', 'privacy', 'help'].includes(hash) ? hash : '')
    }
    syncPage()
    window.addEventListener('hashchange', syncPage)
    return () => window.removeEventListener('hashchange', syncPage)
  }, [])

  function closePage() {
    window.history.replaceState(null, '', window.location.pathname + window.location.search)
    setPage('')
  }

  if (!page) return null

  const titles: Record<string, string> = {
    terms: '이용약관',
    privacy: '개인정보처리방침',
    help: '도움말',
  }

  return (
    <div onClick={closePage} style={{
      position: 'fixed', inset: 0, zIndex: 9999,
      background: 'rgba(0,0,0,.7)', display: 'flex',
      alignItems: 'center', justifyContent: 'center',
      padding: 20
    }}>
      <section
        role="dialog"
        aria-modal="true"
        aria-labelledby="info-title"
        onClick={(e) => e.stopPropagation()}
        style={{
          background: '#fff', color: '#222', width: '100%',
          maxWidth: 720, maxHeight: '85vh', overflowY: 'auto',
          borderRadius: 16, padding: '28px',
          boxShadow: '0 20px 60px rgba(0,0,0,.3)'
        }}
      >
        <div style={{
          display: 'flex', justifyContent: 'space-between',
          alignItems: 'center', marginBottom: 24
        }}>
          <h2 id="info-title" style={{ margin: 0 }}>{titles[page]}</h2>
          <button onClick={closePage} aria-label="닫기"
            style={{ border: 0, background: '#eee', borderRadius: 8, padding: '8px 14px', cursor: 'pointer' }}>
            닫기 ✕
          </button>
        </div>

        {page === 'terms' && <>
          <h3>서비스 이용</h3>
          <p>FileConverter는 다양한 파일 형식을 편리하게 변환할 수 있도록 제공하는 서비스입니다. 사용자는 관련 법률과 본 약관을 준수해야 합니다.</p>
          <h3>이용자의 책임</h3>
          <p>불법 파일이나 타인의 권리를 침해하는 파일의 이용을 금지합니다. 변환 결과의 정확성과 호환성은 사용자가 직접 확인해야 합니다.</p>
          <h3>서비스 제한</h3>
          <p>파일 형식, 파일 크기, 브라우저 환경에 따라 일부 기능이 제한될 수 있으며 서비스 기능은 변경될 수 있습니다.</p>
        </>}

        {page === 'privacy' && <>
          <h3>파일 처리</h3>
          <p>이미지 변환은 사용자의 브라우저에서 처리됩니다. PDF 및 문서 변환은 기능별 처리 방식에 따라 다를 수 있습니다.</p>
          <h3>수집 및 처리 정보</h3>
          <p>서비스 운영 과정에서 접속 기록, 브라우저 및 기기 정보 등 기술 정보가 호스팅 및 서비스 운영 업체를 통해 처리될 수 있습니다.</p>
          <h3>쿠키 및 광고</h3>
          <p>서비스 운영과 광고 제공을 위해 쿠키 또는 유사 기술이 사용될 수 있습니다. 제3자 광고 서비스는 자체 개인정보처리방침에 따라 정보를 처리할 수 있습니다.</p>
          <h3>문의</h3>
          <p><a href="mailto:Pinout6@gmail.com">Pinout6@gmail.com</a></p>
        </>}

        {page === 'help' && <>
          <h3>파일 변환 방법</h3>
          <p>1. 이미지, PDF 또는 문서 카테고리를 선택합니다.</p>
          <p>2. 변환할 파일을 선택하거나 파일 영역에 끌어다 놓습니다.</p>
          <p>3. 화면의 변환 옵션을 설정하고 변환 버튼을 누릅니다.</p>
          <p>4. 변환이 완료되면 다운로드 버튼으로 파일을 저장합니다.</p>
          <h3>변환이 되지 않는 경우</h3>
          <p>지원 형식인지 확인하고 파일을 다시 선택하거나 최신 브라우저에서 이용해 주세요.</p>
          <h3>고객 문의</h3>
          <p><a href="mailto:Pinout6@gmail.com">Pinout6@gmail.com</a></p>
        </>}
      </section>
    </div>
  )
}

export default InfoPages