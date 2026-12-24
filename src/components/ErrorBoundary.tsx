import { Component, ErrorInfo, ReactNode } from 'react';

interface Props {
  children: ReactNode;
}

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends Component<Props, State> {
  public state: State = {
    hasError: false,
    message: '',
  };

  public static getDerivedStateFromError(error: Error): State {
    let parsedMessage = error.message || 'Une erreur inattendue est survenue.';
    try {
      const json = JSON.parse(error.message) as { error?: string; operationType?: string; path?: string };
      if (json && json.error) {
        parsedMessage = `${json.error}${json.path ? ` (${json.path})` : ''}`;
      }
    } catch {
      // Keep original message
    }
    return { hasError: true, message: parsedMessage };
  }

  public componentDidCatch(error: Error, info: ErrorInfo): void {
    console.error('ErrorBoundary caught:', error, info);
  }

  private handleReload = () => {
    this.setState({ hasError: false, message: '' });
    window.location.reload();
  };

  public render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#F8F8F6] flex items-center justify-center p-6">
          <div className="max-w-md w-full bg-white border border-[#E5E5E0] p-8 rounded-lg">
            <h1 className="font-display text-2xl text-[#161616] mb-3">
              Interruption temporaire
            </h1>
            <p className="text-sm text-[#5C5C57] leading-relaxed mb-6 break-words">
              {this.state.message}
            </p>
            <button
              onClick={this.handleReload}
              className="px-5 py-2.5 text-sm font-medium bg-[#1E4D3B] text-white rounded-md hover:bg-[#163A2C] transition-colors cursor-pointer"
            >
              Recharger l’application
            </button>
          </div>
        </div>
      );
    }

    return this.props.children;
  }
}
