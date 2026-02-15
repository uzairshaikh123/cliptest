
import React from 'react';
import { AnalysisResult, TestCase } from '../types';

interface ResultsViewProps {
  result: AnalysisResult | null;
  testCases: TestCase[];
  videoUrl: string;
}

const SeverityBadge: React.FC<{ status: string }> = ({ status }) => {
  const configs = {
    Pass: { color: 'bg-emerald-500', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100' },
    Warning: { color: 'bg-amber-500', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-100' },
    Fail: { color: 'bg-rose-500', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-100' },
    Low: { color: 'bg-emerald-500', bg: 'bg-emerald-50', text: 'text-emerald-700', border: 'border-emerald-100' },
    Medium: { color: 'bg-amber-500', bg: 'bg-amber-50', text: 'text-amber-700', border: 'border-amber-100' },
    High: { color: 'bg-rose-500', bg: 'bg-rose-50', text: 'text-rose-700', border: 'border-rose-100' },
  };
  const config = configs[status as keyof typeof configs] || configs.Warning;
  
  return (
    <div className={`inline-flex items-center gap-2 px-3.5 py-1.5 rounded-full border ${config.bg} ${config.border}`}>
      <span className={`w-1.5 h-1.5 rounded-full ${config.color}`}></span>
      <span className={`text-[10px] font-black uppercase tracking-widest ${config.text}`}>{status}</span>
    </div>
  );
};

const formatToIST = (dateStr: string) => {
  if (!dateStr) return "N/A";
  try {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return dateStr;
    return new Intl.DateTimeFormat('en-IN', {
      timeZone: 'Asia/Kolkata',
      day: '2-digit',
      month: 'long',
      year: 'numeric',
      hour: '2-digit',
      minute: '2-digit',
      second: '2-digit',
      hour12: true,
    }).format(date) + " IST";
  } catch (e) {
    return dateStr;
  }
};

const ResultsView: React.FC<ResultsViewProps> = ({ result, testCases, videoUrl }) => {
  // Enhanced defense
  if (!result || !result.videoMetadata) {
    return (
      <div className="p-12 bg-white rounded-[3rem] border-2 border-slate-100 text-center shadow-2xl animate-pulse">
        <p className="text-slate-400 font-bold uppercase tracking-[0.2em] text-sm">Processing verified stream data...</p>
      </div>
    );
  }

  const extractVideoId = (url: string) => {
    try {
      const match = url.match(/(?:youtube\.com\/(?:[^\/]+\/.+\/|(?:v|e(?:mbed)?)\/|.*[?&]v=|shorts\/)|youtu\.be\/)([^"&?\/\s]{11})/i);
      return (match && match[1]) ? match[1] : null;
    } catch (e) {
      return null;
    }
  };

  const videoId = extractVideoId(videoUrl);

  const downloadCSV = () => {
    const headers = ["Category", "Test/Issue", "Status/Severity", "Timestamp", "Finding/Issue", "Recommendation"];
    const rows = [
      ...(result.testResults || []).map(r => {
        const original = testCases.find(tc => tc.id === r.testId);
        return [
          original?.category || "Test",
          original?.description || r.testId,
          r.status,
          r.timestamp,
          `"${(r.finding || '').replace(/"/g, '""')}"`,
          `"${(r.recommendation || '').replace(/"/g, '""')}"`
        ];
      }),
      ...(result.additionalFindings || []).map(f => [
        `Additional: ${f.category}`,
        f.issue,
        f.severity,
        f.timestamp,
        `"${(f.issue || '').replace(/"/g, '""')}"`,
        `"${(f.recommendation || '').replace(/"/g, '""')}"`
      ])
    ];
    const csvContent = [headers, ...rows].map(e => e.join(",")).join("\n");
    const blob = new Blob([csvContent], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement("a");
    link.setAttribute("href", url);
    link.setAttribute("download", `ClipTest-Audit-${videoId || 'report'}.csv`);
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  return (
    <div id="results" className="space-y-16 animate-in fade-in slide-in-from-bottom-12 duration-1000">
      <div className="flex flex-col md:flex-row items-end justify-between gap-8 border-b border-slate-100 pb-8">
        <div>
          <h2 className="text-5xl md:text-6xl font-black tracking-tighter text-slate-900 mb-4">Verified Audit</h2>
          <div className="flex items-center gap-3">
             <div className="flex items-center gap-2 bg-rose-50 border border-rose-100 px-4 py-1.5 rounded-full">
                <span className="w-2 h-2 rounded-full bg-rose-500"></span>
                <span className="text-[10px] font-black uppercase tracking-widest text-rose-600">ID: {videoId || 'N/A'}</span>
             </div>
             <span className="text-slate-400 text-xs font-bold">SafeTube Engine v2.4</span>
          </div>
        </div>
        <button 
          onClick={downloadCSV}
          className="group flex items-center gap-4 bg-slate-900 hover:bg-rose-600 text-white px-10 py-5 rounded-3xl text-sm font-black transition-all shadow-2xl shadow-slate-200 active:scale-95 uppercase tracking-widest"
        >
          <svg className="w-5 h-5 group-hover:bounce" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M4 16v1a3 3 0 003 3h10a3 3 0 003-3v-1m-4-4l-4 4m0 0l-4-4m4 4V4" /></svg>
          Download PDF Report
        </button>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-2 gap-12">
        <div className="flex flex-col gap-8">
          <div className="aspect-video w-full bg-slate-950 rounded-[3rem] overflow-hidden shadow-[0_32px_64px_-16px_rgba(0,0,0,0.2)] relative border-[6px] border-white ring-1 ring-slate-100">
            {videoId ? (
              <iframe 
                width="100%" 
                height="100%" 
                src={`https://www.youtube-nocookie.com/embed/${videoId}?rel=0&modestbranding=1&autoplay=0`} 
                title="Verified Content Stream"
                frameBorder="0" 
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture" 
                allowFullScreen
                className="w-full h-full"
              ></iframe>
            ) : (
              <div className="w-full h-full flex flex-col items-center justify-center text-slate-500 font-bold bg-slate-100 p-8 text-center">
                <svg className="w-16 h-16 mb-4 opacity-10" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>
                <p className="uppercase tracking-[0.2em] text-xs">Stream Not Accessible</p>
              </div>
            )}
          </div>
          <div className="p-8 bg-white border border-slate-100 rounded-[2.5rem] shadow-xl shadow-slate-100/40">
            <h4 className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-4">Direct Link Proof</h4>
            <div className="bg-slate-50 p-4 rounded-xl border border-slate-100 overflow-hidden">
               <code className="text-[10px] text-rose-500 font-bold break-all">{videoUrl}</code>
            </div>
          </div>
        </div>
        
        <div className="bg-white p-12 rounded-[3.5rem] border border-slate-100 shadow-[0_24px_48px_-12px_rgba(0,0,0,0.05)] flex flex-col">
          <div className="mb-10">
            <span className="text-[10px] font-black text-rose-500 uppercase tracking-widest mb-4 block">Grounding Metadata</span>
            <h3 className="text-4xl font-black text-slate-900 mb-6 tracking-tighter leading-[1.1]">{result.videoMetadata.title}</h3>
            <div className="space-y-4">
               <div className="flex items-center justify-between p-5 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Channel Name</span>
                  <span className="text-sm font-bold text-slate-800">{result.videoMetadata.creator}</span>
               </div>
               <div className="flex items-center justify-between p-5 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Video Duration</span>
                  <span className="text-sm font-bold text-slate-800">{result.videoMetadata.duration}</span>
               </div>
               <div className="flex flex-col gap-2 p-5 bg-slate-50 rounded-2xl border border-slate-100">
                  <span className="text-xs font-black text-slate-400 uppercase tracking-widest">Published On (IST)</span>
                  <span className="text-xs font-bold text-slate-800">{formatToIST(result.videoMetadata.publishedAt)}</span>
               </div>
            </div>
          </div>
          
          <div className="mt-auto pt-8 border-t border-slate-50">
             <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-3">Auditor Summary</p>
             <p className="text-sm text-slate-600 leading-relaxed font-medium bg-slate-50/50 p-6 rounded-2xl border border-slate-100 italic">
               "{result.summary}"
             </p>
          </div>
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-8">
        {[
          { label: 'Risk Score', value: `${result.riskScore}%`, sub: 'Calculated Exposure', color: result.riskScore > 50 ? 'text-rose-600' : result.riskScore > 20 ? 'text-amber-600' : 'text-emerald-600' },
          { label: 'Verdict', value: result.overallStatus, sub: 'Safety Classification', color: result.overallStatus === 'Safe' ? 'text-emerald-600' : 'text-rose-600' },
          { label: 'Compliance Checks', value: result.testResults?.length || 0, sub: 'Tests Passed/Failed', color: 'text-slate-900' },
          { label: 'AI Anomalies', value: result.additionalFindings?.length || 0, sub: 'Unmapped Findings', color: 'text-slate-400' }
        ].map((card, idx) => (
          <div key={idx} className="bg-white p-10 rounded-[3rem] border border-slate-100 shadow-xl shadow-slate-100/50 group transition-all hover:scale-[1.02] hover:border-rose-100">
            <span className="text-slate-400 text-[10px] font-black uppercase tracking-[0.25em] mb-5 block">{card.label}</span>
            <div className={`text-4xl font-black tracking-tighter ${card.color} mb-2`}>{card.value}</div>
            <p className="text-slate-400 text-[11px] font-bold uppercase tracking-widest">{card.sub}</p>
          </div>
        ))}
      </div>

      <div className="bg-white rounded-[4rem] overflow-hidden border border-slate-100 shadow-2xl shadow-slate-200/40">
        <div className="p-12 border-b border-slate-50 bg-slate-50/30">
          <h3 className="text-3xl font-black text-slate-900 mb-2">Audit Traceability</h3>
          <p className="text-slate-500 font-medium">Granular breakdown of every safety check performed on the stream.</p>
        </div>
        <div className="overflow-x-auto">
          <table className="w-full text-left border-collapse">
            <thead>
              <tr className="bg-white border-b border-slate-100">
                <th className="px-12 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.25em]">Timestamp</th>
                <th className="px-12 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.25em]">Compliance Check</th>
                <th className="px-12 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.25em] text-center">Status</th>
                <th className="px-12 py-8 text-[11px] font-black text-slate-400 uppercase tracking-[0.25em]">Findings & Proof</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-50">
              {(result.testResults || []).map((res, idx) => {
                const original = testCases.find(tc => tc.id === res.testId);
                return (
                  <tr key={idx} className="hover:bg-slate-50/50 transition-all group">
                    <td className="px-12 py-10 whitespace-nowrap">
                       <span className="text-xs font-mono font-black text-slate-400 bg-slate-100 px-3 py-1 rounded-lg">{res.timestamp}</span>
                    </td>
                    <td className="px-12 py-10">
                      <p className="text-base font-bold text-slate-900 leading-tight mb-1">{original?.description || res.testId}</p>
                      <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest">{original?.category || "System Guard"}</p>
                    </td>
                    <td className="px-12 py-10 text-center">
                      <SeverityBadge status={res.status} />
                    </td>
                    <td className="px-12 py-10 min-w-[350px]">
                      <div className="space-y-4">
                        <p className="text-sm text-slate-600 leading-relaxed font-medium">"{res.finding}"</p>
                        <div className="p-5 bg-slate-50 border border-slate-100 rounded-2xl">
                          <p className="text-[11px] text-slate-400 font-black uppercase tracking-widest mb-2">Remediation Action</p>
                          <p className="text-xs text-slate-800 font-bold leading-relaxed">{res.recommendation}</p>
                        </div>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>
      </div>
    </div>
  );
};

export default ResultsView;
