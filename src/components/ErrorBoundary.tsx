import React from 'react';
import { AlertTriangle, RotateCcw } from 'lucide-react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    let readable = error.message || 'เกิดข้อผิดพลาดในการเชื่อมต่อฐานข้อมูล';
    try {
      const parsed = JSON.parse(error.message);
      if (parsed && typeof parsed.error === 'string') {
        if (parsed.error.includes('Missing or insufficient permissions')) {
          readable =
            'ไม่มีสิทธิ์เข้าถึงข้อมูลในฐานข้อมูล กรุณาตรวจสอบการเข้าสู่ระบบหรือกฎความปลอดภัย (Firestore Rules)';
        } else if (parsed.error.includes('Quota exceeded')) {
          readable = 'ใช้งานเกินโควตาประจำวันของระบบฐานข้อมูล กรุณาลองใหม่อีกครั้งในวันถัดไป';
        } else {
          readable = parsed.error;
        }
      }
    } catch {
      // Not a JSON-encoded FirestoreErrorInfo
    }
    return { hasError: true, message: readable };
  }

  componentDidCatch(error: Error, info: React.ErrorInfo): void {
    console.error('Application error caught by ErrorBoundary:', error, info);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FAF7F2] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-[#FFFDF9] border border-[#EAE2D6] rounded-2xl p-6 text-center space-y-4">
            <div className="w-12 h-12 rounded-xl bg-[#FDF2F0] text-[#C03B2B] flex items-center justify-center mx-auto">
              <AlertTriangle className="w-6 h-6" />
            </div>
            <div className="space-y-1.5">
              <h2 className="text-lg font-semibold text-[#2C1E16]">
                ไม่สามารถโหลดข้อมูลได้ในขณะนี้
              </h2>
              <p className="text-sm text-[#786354] leading-relaxed">{this.state.message}</p>
            </div>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="inline-flex items-center justify-center gap-2 px-4 py-2.5 text-sm font-medium text-[#FAF7F2] bg-[#2C1E16] hover:bg-[#3E2B20] rounded-xl transition-colors whitespace-nowrap"
            >
              <RotateCcw className="w-4 h-4" />
              <span>โหลดหน้าใหม่</span>
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
