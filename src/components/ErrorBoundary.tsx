import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<{ children: React.ReactNode }, State> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return { hasError: true, message: error.message || 'Unexpected error' };
  }

  componentDidCatch(error: Error) {
    console.error('Application Error:', error);
  }

  render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen bg-[#FFFDF7] flex items-center justify-center px-6 py-16">
          <div className="max-w-lg w-full bg-white border border-[#E3D6C3] rounded-xl p-8 text-center shadow-[0_8px_30px_rgba(53,16,23,0.06)]">
            <h1 className="text-2xl font-display font-semibold text-[#351017]">
              कुछ त्रुटि हो गई है / Something went wrong
            </h1>
            <p className="mt-3 text-sm text-[#6A5255] leading-relaxed">
              कृपया पृष्ठ को पुनः लोड करें। यदि समस्या बनी रहे तो मंदिर प्रशासन से संपर्क करें।
            </p>
            <button
              type="button"
              onClick={() => window.location.assign('/')}
              className="mt-6 px-6 py-2.5 bg-[#581C24] text-[#FFFDF7] text-sm font-medium rounded-md hover:bg-[#351017] transition-colors cursor-pointer"
            >
              मुख्य पृष्ठ पर लौटें
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}
