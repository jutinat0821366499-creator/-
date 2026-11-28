import React from 'react';

interface ErrorBoundaryState {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  ErrorBoundaryState
> {
  public state: ErrorBoundaryState = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): ErrorBoundaryState {
    return {
      hasError: true,
      message: error.message || 'เกิดข้อผิดพลาดที่ไม่คาดคิด',
    };
  }

  public componentDidCatch(error: Error): void {
    console.error('App ErrorBoundary caught:', error);
  }

  public render(): React.ReactNode {
    if (this.state.hasError) {
      return (
        <div className="min-h-dvh bg-[#FAF6F1] text-[#2B3245] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#2B3245]/15 rounded-2xl p-6 shadow-lg space-y-4 text-center">
            <h1 className="text-xl font-bold font-display">
              เกิดข้อผิดพลาดในการเชื่อมต่อ
            </h1>
            <p className="text-xs text-[#6C7286] break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="h-10 px-5 rounded-xl bg-[#3E455B] text-white text-sm font-semibold hover:bg-[#2B3245] cursor-pointer"
            >
              โหลดหน้าใหม่
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
