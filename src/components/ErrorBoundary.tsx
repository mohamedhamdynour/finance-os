import { Component, type ErrorInfo, type ReactNode } from 'react'

interface Props { children: ReactNode }
interface State { hasError: boolean; error: Error | null; errorInfo: ErrorInfo | null }

export class ErrorBoundary extends Component<Props, State> {
  state: State = { hasError: false, error: null, errorInfo: null }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, error, errorInfo: null }
  }

  componentDidCatch(error: Error, errorInfo: ErrorInfo) {
    console.error('💥 ErrorBoundary:', error, errorInfo)
  }

  render() {
    if (this.state.hasError) {
      return (
        <div style={{ padding: 24, fontFamily: 'system-ui', direction: 'rtl', background: '#fef2f2', minHeight: '100vh' }}>
          <div style={{ maxWidth: 900, margin: '0 auto' }}>
            <h1 style={{ color: '#dc2626', fontSize: 22, marginBottom: 8 }}>⚠️ حدث خطأ في التطبيق</h1>
            <p style={{ color: '#64748b', marginBottom: 16, fontSize: 14 }}>
              التقطنا الخطأ بدل الشاشة البيضاء. أرسل هذا النص للمطور لإصلاحه:
            </p>
            <div style={{ background: 'white', border: '1px solid #fecaca', borderRadius: 12, padding: 16, marginBottom: 12 }}>
              <p style={{ fontWeight: 700, color: '#dc2626', marginBottom: 6, fontSize: 14 }}>
                {this.state.error?.name}: {this.state.error?.message}
              </p>
              <pre style={{ background: '#f8fafc', padding: 12, borderRadius: 8, fontSize: 11, overflow: 'auto', maxHeight: 300, direction: 'ltr', textAlign: 'left', color: '#334155' }}>
                {this.state.error?.stack}
              </pre>
            </div>
            {this.state.errorInfo?.componentStack && (
              <div style={{ background: 'white', border: '1px solid #e2e8f0', borderRadius: 12, padding: 16, marginBottom: 12 }}>
                <p style={{ fontWeight: 700, marginBottom: 6, fontSize: 13 }}>مكان الخطأ في المكونات:</p>
                <pre style={{ fontSize: 11, overflow: 'auto', maxHeight: 200, direction: 'ltr', textAlign: 'left', color: '#64748b' }}>
                  {this.state.errorInfo.componentStack}
                </pre>
              </div>
            )}
            <div style={{ display: 'flex', gap: 8 }}>
              <button
                onClick={() => window.location.reload()}
                style={{ padding: '10px 18px', background: '#3b82f6', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>
                إعادة تحميل
              </button>
              <button
                onClick={() => {
                  if (confirm('سيتم مسح كل بيانات تسجيل الدخول من المتصفح (وليس من Supabase). متابعة؟')) {
                    Object.keys(localStorage).forEach(k => { if (k.startsWith('sb-')) localStorage.removeItem(k) })
                    window.location.href = window.location.pathname
                  }
                }}
                style={{ padding: '10px 18px', background: '#ef4444', color: 'white', border: 'none', borderRadius: 8, cursor: 'pointer', fontWeight: 600 }}>
                مسح الجلسة والعودة للدخول
              </button>
            </div>
          </div>
        </div>
      )
    }
    return this.props.children
  }
}
