
import React, { useState, useRef, useEffect } from 'react';
import { DEFAULT_TEST_CASES } from './constants';
import { TestCase, AnalysisResult, GeminiConfig } from './types';
import { analyzeVideoWithGemini } from './services/geminiService';
import TestManager from './components/TestManager';
import ResultsView from './components/ResultsView';

const GuardLogo = ({ className = "w-8 h-8" }: { className?: string }) => (
  <div className={`${className} bg-rose-600 rounded-xl flex items-center justify-center shadow-lg shadow-rose-200/50 relative overflow-hidden group`}>
    <svg className="w-5 h-5 text-white relative z-10" fill="none" stroke="currentColor" viewBox="0 0 24 24">
      <path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" />
    </svg>
    <div className="absolute inset-0 bg-gradient-to-tr from-rose-700 to-transparent opacity-0 group-hover:opacity-100 transition-opacity"></div>
  </div>
);

const RiskMeterLegend = () => (
  <div className="mt-12 p-8 bg-slate-50 rounded-[2.5rem] border border-slate-200">
    <h4 className="text-xs font-black text-slate-400 uppercase tracking-widest mb-6 px-2">Risk Score Legend</h4>
    <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
      <div className="flex items-start gap-4 p-4 bg-white rounded-2xl border border-emerald-100">
        <div className="w-3 h-3 rounded-full bg-emerald-500 mt-1 shrink-0"></div>
        <div>
          <p className="text-xs font-black text-emerald-700 uppercase tracking-widest">0% - 20% Safe</p>
          <p className="text-[10px] text-slate-500 font-medium leading-relaxed">Content is highly compliant with standard ad guidelines.</p>
        </div>
      </div>
      <div className="flex items-start gap-4 p-4 bg-white rounded-2xl border border-amber-100">
        <div className="w-3 h-3 rounded-full bg-amber-500 mt-1 shrink-0"></div>
        <div>
          <p className="text-xs font-black text-amber-700 uppercase tracking-widest">21% - 50% Review</p>
          <p className="text-[10px] text-slate-500 font-medium leading-relaxed">Minor issues detected. Human verification is recommended.</p>
        </div>
      </div>
      <div className="flex items-start gap-4 p-4 bg-white rounded-2xl border border-rose-100">
        <div className="w-3 h-3 rounded-full bg-rose-500 mt-1 shrink-0"></div>
        <div>
          <p className="text-xs font-black text-rose-700 uppercase tracking-widest">51% - 100% Danger</p>
          <p className="text-[10px] text-slate-500 font-medium leading-relaxed">Critical policy violations or extreme brand risks detected.</p>
        </div>
      </div>
    </div>
  </div>
);

const App: React.FC = () => {
  const [videoUrl, setVideoUrl] = useState('');
  const [testCases, setTestCases] = useState<TestCase[]>(() => {
    const savedCustom = localStorage.getItem('cliptest_custom_tests');
    const parsed = savedCustom ? JSON.parse(savedCustom) : [];
    return [...DEFAULT_TEST_CASES, ...parsed];
  });
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [progress, setProgress] = useState(0);
  const [result, setResult] = useState<AnalysisResult | null>(null);
  const [error, setError] = useState<string | null>(null);
  const [credits, setCredits] = useState<number>(() => {
    const saved = localStorage.getItem('cliptest_credits');
    return saved ? parseInt(saved, 10) : 10;
  });

  const resultsRef = useRef<HTMLDivElement>(null);
  const progressInterval = useRef<number | null>(null);

  useEffect(() => {
    localStorage.setItem('cliptest_credits', credits.toString());
  }, [credits]);

  const simulateProgress = () => {
    setProgress(0);
    let current = 0;
    progressInterval.current = window.setInterval(() => {
      current += Math.random() * 5;
      if (current > 95) {
        if (progressInterval.current) clearInterval(progressInterval.current);
        setProgress(95);
      } else {
        setProgress(Math.floor(current));
      }
    }, 400);
  };

  const handleAnalyze = async () => {
    if (credits <= 0) return setError('Audit quota exceeded. You have 0 credits remaining.');
    if (!videoUrl) return setError('Please enter a YouTube Video URL');
    
    setIsAnalyzing(true);
    setProgress(0);
    setError(null);
    setResult(null);
    simulateProgress();

    try {
      const data = await analyzeVideoWithGemini({
        videoUrl,
        testCases
      });
      if (progressInterval.current) clearInterval(progressInterval.current);
      setProgress(100);
      setResult(data);
      setCredits(prev => prev - 1);
    } catch (err: any) {
      if (progressInterval.current) clearInterval(progressInterval.current);
      setError(err.message || 'An unexpected error occurred during analysis.');
    } finally {
      setIsAnalyzing(false);
    }
  };

  useEffect(() => {
    if (result && resultsRef.current) {
      resultsRef.current.scrollIntoView({ behavior: 'smooth', block: 'start' });
    }
  }, [result]);

  const scrollToAnalyze = (e: React.MouseEvent) => {
    e.preventDefault();
    const element = document.getElementById('analyze');
    if (element) {
      element.scrollIntoView({ behavior: 'smooth' });
    }
  };

  return (
    <div className="min-h-screen selection:bg-rose-100 selection:text-rose-900">
      {/* Transparent Navbar */}
      <nav className="fixed top-0 left-0 right-0 z-[100] navbar-glass">
        <div className="max-w-6xl mx-auto px-6 h-16 flex items-center justify-between">
          <div className="flex items-center gap-3">
            <GuardLogo />
            <span className="font-extrabold text-2xl tracking-tighter text-slate-900">cliptest</span>
          </div>
          <div className="hidden md:flex items-center gap-8">
            <div className="flex items-center gap-2 px-4 py-1.5 bg-slate-900 rounded-full border border-slate-800">
               <span className="text-[10px] font-black text-slate-400 uppercase tracking-widest">Credits:</span>
               <span className={`text-xs font-black ${credits > 0 ? 'text-emerald-400' : 'text-rose-500'}`}>{credits}/10</span>
            </div>
            <a 
              href="#analyze" 
              onClick={scrollToAnalyze}
              className="text-xs font-black uppercase tracking-widest text-slate-400 hover:text-rose-600 transition-colors"
            >
              Analyzer
            </a>
            <div className="w-px h-4 bg-slate-200"></div>
            <span className="text-[10px] font-black uppercase tracking-widest text-rose-500 bg-rose-50 px-3 py-1 rounded-full border border-rose-100">Beta</span>
          </div>
        </div>
      </nav>

      {/* Hero Section */}
      <header className="relative pt-48 pb-24 px-4 overflow-hidden bg-white">
        <div className="absolute top-0 left-1/2 -translate-x-1/2 w-[1200px] h-[600px] bg-rose-50/50 blur-[120px] rounded-full -z-10"></div>
        <div className="max-w-6xl mx-auto text-center">
          <div className="inline-flex items-center gap-2 bg-rose-50 border border-rose-100 px-4 py-1.5 rounded-full mb-10">
            <span className="w-2 h-2 bg-rose-500 rounded-full animate-pulse"></span>
            <span className="text-xs font-bold text-rose-600 uppercase tracking-[0.2em]">Video Integrity Guard</span>
          </div>
          <h1 className="text-6xl md:text-8xl font-extrabold tracking-tighter mb-8 leading-[0.95] text-slate-900 animate-slide-up">
            Shield Your Content. <br />
            <span className="gradient-text">Audit with Precision.</span>
          </h1>
          <p className="text-xl text-slate-500 max-w-3xl mx-auto mb-12 leading-relaxed animate-slide-up [animation-delay:200ms]">
            Advanced compliance auditing for content creators. Scan your YouTube content for monetization risks and safety triggers using our 24/7 AI guard.
          </p>
          <div className="flex flex-col sm:flex-row items-center justify-center gap-5 animate-slide-up [animation-delay:400ms]">
            <a 
              href="#analyze" 
              onClick={scrollToAnalyze}
              className="group w-full sm:w-auto px-10 py-5 bg-rose-600 hover:bg-rose-700 text-white font-bold rounded-2xl transition-all shadow-xl shadow-rose-200 text-lg flex items-center justify-center gap-2"
            >
              Launch Audit Studio
              <svg className="w-5 h-5 group-hover:translate-x-1 transition-transform" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M13 7l5 5m0 0l-5 5m5-5H6" /></svg>
            </a>
          </div>
        </div>
      </header>

      {/* Main Analysis Tool */}
      <section id="analyze" className="py-24 px-4 relative bg-[#fdfcfc]">
        <div className="max-w-5xl mx-auto">
          <div className="bg-white p-8 md:p-14 rounded-[3rem] border border-slate-200/60 shadow-2xl shadow-slate-200/40">
            <div className="mb-14 text-center">
              <h2 className="text-4xl font-extrabold mb-3 text-slate-900">Audit Studio</h2>
              <p className="text-slate-500 text-lg">Input your video URL and configure specific safety tests.</p>
              
              <div className="mt-8 flex items-center justify-center gap-4">
                 <div className="px-4 py-2 bg-slate-900 rounded-full text-[10px] font-black text-white uppercase tracking-widest flex items-center gap-2">
                    <span className={`w-2 h-2 rounded-full ${credits > 0 ? 'bg-emerald-400 animate-pulse' : 'bg-rose-500'}`}></span>
                    {credits} Credits Remaining
                 </div>
              </div>
            </div>

            <div className="mb-14">
              <label className="block text-xs font-black text-slate-400 uppercase tracking-widest mb-3 px-2">
                YouTube Video URL
              </label>
              <div className="relative group">
                <input 
                  type="text"
                  value={videoUrl}
                  onChange={(e) => setVideoUrl(e.target.value)}
                  placeholder="https://youtube.com/watch?v=..."
                  className="w-full bg-slate-50 border border-slate-200 rounded-2xl px-8 py-6 text-slate-900 placeholder-slate-400 focus:outline-none focus:border-rose-400 focus:ring-4 focus:ring-rose-50/50 transition-all text-xl font-medium shadow-sm"
                />
              </div>
            </div>

            <TestManager testCases={testCases} setTestCases={setTestCases} />

            <RiskMeterLegend />

            <div className="mt-14 pt-8 border-t border-slate-100">
              {isAnalyzing && (
                <div className="mb-10 space-y-4">
                  <div className="flex items-center justify-between text-[10px] font-black text-slate-400 uppercase tracking-[0.2em] px-2">
                    <span>Audit Status: Verifying Video</span>
                    <span>{progress}% Complete</span>
                  </div>
                  <div className="h-3 w-full bg-slate-100 rounded-full overflow-hidden p-0.5 border border-slate-200 shadow-inner">
                    <div 
                      className="h-full bg-gradient-to-r from-rose-500 to-rose-600 rounded-full transition-all duration-300 ease-out shadow-lg shadow-rose-200"
                      style={{ width: `${progress}%` }}
                    ></div>
                  </div>
                  <p className="text-center text-xs font-bold text-slate-500 italic">
                    {progress < 30 ? 'Connecting to content grounding tool...' : 
                     progress < 60 ? 'Scoping specific video metadata...' :
                     progress < 90 ? 'Auditing identified frames...' :
                     'Compiling final report...'}
                  </p>
                </div>
              )}

              {error && (
                <div className="mb-8 p-6 bg-rose-50 border border-rose-100 rounded-2xl text-rose-600 text-sm font-semibold flex items-center gap-4 animate-slide-up">
                  <div className="w-10 h-10 bg-rose-100 rounded-xl flex items-center justify-center shrink-0">
                    <svg className="w-5 h-5" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                  </div>
                  {error}
                </div>
              )}

              <button 
                onClick={handleAnalyze}
                disabled={isAnalyzing || credits <= 0}
                className={`w-full py-6 rounded-2xl text-xl font-black transition-all flex items-center justify-center gap-4 ${
                  isAnalyzing || credits <= 0
                    ? 'bg-slate-100 text-slate-400 cursor-not-allowed border border-slate-200' 
                    : 'bg-slate-900 hover:bg-slate-800 text-white shadow-xl shadow-slate-200 active:scale-[0.99]'
                }`}
              >
                {isAnalyzing ? (
                  <>
                    <svg className="animate-spin h-7 w-7" viewBox="0 0 24 24">
                      <circle className="opacity-25" cx="12" cy="12" r="10" stroke="currentColor" strokeWidth="4"></circle>
                      <path className="opacity-75" fill="currentColor" d="M4 12a8 8 0 018-8V0C5.373 0 0 5.373 0 12h4zm2 5.291A7.962 7.962 0 014 12H0c0 3.042 1.135 5.824 3 7.938l3-2.647z"></path>
                    </svg>
                    Analyzing Exact Stream...
                  </>
                ) : (
                  <>
                    <svg className="w-7 h-7" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M9 12l2 2 4-4m5.618-4.016A11.955 11.955 0 0112 2.944a11.955 11.955 0 01-8.618 3.04A12.02 12.02 0 003 9c0 5.591 3.824 10.29 9 11.622 5.176-1.332 9-6.03 9-11.622 0-1.042-.133-2.052-.382-3.016z" /></svg>
                    Run Full Compliance Audit
                  </>
                )}
              </button>
            </div>
          </div>
        </div>

        {/* Results Container */}
        <div ref={resultsRef} className="max-w-6xl mx-auto mt-24 px-4">
          {result && <ResultsView result={result} testCases={testCases} videoUrl={videoUrl} />}
        </div>
      </section>

      {/* Footer */}
      <footer className="py-24 px-4 bg-white border-t border-slate-100">
        <div className="max-w-6xl mx-auto flex flex-col items-center gap-12 text-center">
          <div className="flex flex-col items-center gap-5">
            <div className="flex items-center gap-3">
              <GuardLogo className="w-10 h-10" />
              <span className="font-extrabold text-3xl tracking-tighter text-slate-900">cliptest</span>
            </div>
            <p className="text-slate-400 max-w-sm font-medium">SafeContent verified environment. Your audit trail is private and local.</p>
          </div>
          
          <div className="text-slate-300 text-[10px] font-black uppercase tracking-[0.3em]">
            ClipTest AI • Video Defense • 2024
          </div>
        </div>
      </footer>
    </div>
  );
};

export default App;
