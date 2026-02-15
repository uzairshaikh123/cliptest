
import React, { useState, useEffect } from 'react';
import { TestCase } from '../types';

interface TestManagerProps {
  testCases: TestCase[];
  setTestCases: React.Dispatch<React.SetStateAction<TestCase[]>>;
}

interface LibraryItem {
  desc: string;
  cat: string;
  id: string;
}

const DEFAULT_LIBRARY: LibraryItem[] = [
  { id: 'lib-1', desc: "Check for medical claims without expert citations", cat: "Compliance" },
  { id: 'lib-2', desc: "Identify sensitive political content or bias", cat: "Brand Safety" },
  { id: 'lib-3', desc: "Verify appropriate use of flashing lights (Epilepsy Safety)", cat: "Safety" },
  { id: 'lib-4', desc: "Scan for background alcohol or tobacco products", cat: "Safety" },
  { id: 'lib-5', desc: "Ensure no identifiable home addresses are visible", cat: "Privacy" }
];

const TestManager: React.FC<TestManagerProps> = ({ testCases, setTestCases }) => {
  const [newDesc, setNewDesc] = useState('');
  const [newCat, setNewCat] = useState('Custom');
  const [editingId, setEditingId] = useState<string | null>(null);
  const [library, setLibrary] = useState<LibraryItem[]>(() => {
    const savedLib = localStorage.getItem('cliptest_user_library');
    const parsed = savedLib ? JSON.parse(savedLib) : [];
    // Merge defaults with user library, avoiding description duplicates
    const combined = [...DEFAULT_LIBRARY];
    parsed.forEach((item: LibraryItem) => {
      if (!combined.some(c => c.desc.toLowerCase() === item.desc.toLowerCase())) {
        combined.push(item);
      }
    });
    return combined;
  });

  // Sync custom tests (active) to local storage
  useEffect(() => {
    const customOnly = testCases.filter(t => t.id.startsWith('custom-'));
    localStorage.setItem('cliptest_custom_tests', JSON.stringify(customOnly));
  }, [testCases]);

  // Sync user library to local storage
  useEffect(() => {
    const userLib = library.filter(item => !DEFAULT_LIBRARY.some(d => d.id === item.id));
    localStorage.setItem('cliptest_user_library', JSON.stringify(userLib));
  }, [library]);

  const toggleTest = (id: string) => {
    setTestCases(prev => prev.map(t => t.id === id ? { ...t, enabled: !t.enabled } : t));
  };

  const handleAddOrEditTest = () => {
    if (!newDesc.trim()) return;

    if (editingId) {
      setTestCases(prev => prev.map(t => t.id === editingId ? { ...t, description: newDesc, category: newCat } : t));
      setEditingId(null);
    } else {
      const newTest: TestCase = {
        id: `custom-${Date.now()}`,
        category: newCat,
        description: newDesc,
        enabled: true
      };
      setTestCases(prev => [...prev, newTest]);
    }
    setNewDesc('');
    setNewCat('Custom');
  };

  const saveToLibrary = (e: React.MouseEvent, test: TestCase) => {
    e.stopPropagation();
    const exists = library.some(l => l.desc.toLowerCase() === test.description.toLowerCase());
    if (!exists) {
      const newItem: LibraryItem = {
        id: `lib-user-${Date.now()}`,
        desc: test.description,
        cat: test.category
      };
      setLibrary(prev => [...prev, newItem]);
    }
  };

  const removeFromLibrary = (id: string) => {
    setLibrary(prev => prev.filter(l => l.id !== id));
  };

  const startEdit = (e: React.MouseEvent, test: TestCase) => {
    e.stopPropagation();
    setEditingId(test.id);
    setNewDesc(test.description);
    setNewCat(test.category);
    const formElement = document.getElementById('new-test-form');
    if (formElement) {
      window.scrollTo({ top: formElement.offsetTop - 100, behavior: 'smooth' });
    }
  };

  const removeTest = (e: React.MouseEvent, id: string) => {
    e.stopPropagation();
    setTestCases(prev => prev.filter(t => t.id !== id));
  };

  const addFromLibrary = (libTest: LibraryItem) => {
    const exists = testCases.some(t => t.description.toLowerCase() === libTest.desc.toLowerCase());
    if (!exists) {
      const newTest: TestCase = {
        id: `custom-lib-${Date.now()}`,
        category: libTest.cat,
        description: libTest.desc,
        enabled: true
      };
      setTestCases(prev => [...prev, newTest]);
    }
  };

  return (
    <div className="space-y-12">
      <div id="new-test-form" className="space-y-10">
        <div className="flex items-end justify-between px-2">
          <div>
            <h3 className="text-2xl font-extrabold text-slate-900 mb-1">Audit Tests</h3>
            <p className="text-slate-400 text-sm font-medium">Enable or configure your specific scanning requirements.</p>
          </div>
          <div className="hidden sm:block">
             <span className="bg-slate-100 text-slate-600 px-4 py-2 rounded-xl text-xs font-black tracking-widest border border-slate-200 uppercase">
               {testCases.filter(t => t.enabled).length} Enabled
             </span>
          </div>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
          {testCases.map((test) => (
            <div 
              key={test.id} 
              onClick={() => toggleTest(test.id)}
              className={`p-7 rounded-[2rem] border transition-all cursor-pointer group relative overflow-hidden ${
                test.enabled 
                  ? 'bg-white border-rose-200 shadow-xl shadow-rose-100/30' 
                  : 'bg-slate-50 border-slate-200 opacity-60 grayscale-[0.8]'
              }`}
            >
              <div className="relative z-10">
                <div className="flex items-center justify-between mb-5">
                  <span className={`text-[10px] uppercase font-black px-3.5 py-1.5 rounded-full tracking-widest border ${
                    test.category === 'Custom' || test.category === 'Brand Safety'
                    ? 'bg-amber-50 text-amber-600 border-amber-100' 
                    : 'bg-rose-50 text-rose-600 border-rose-100'
                  }`}>
                    {test.category}
                  </span>
                  <div className={`w-6 h-6 rounded-full border-2 flex items-center justify-center transition-all ${test.enabled ? 'border-rose-500 bg-rose-500' : 'border-slate-300 bg-white'}`}>
                     {test.enabled && <svg className="w-3.5 h-3.5 text-white" fill="currentColor" viewBox="0 0 20 20"><path fillRule="evenodd" d="M16.707 5.293a1 1 0 010 1.414l-8 8a1 1 0 01-1.414 0l-4-4a1 1 0 011.414-1.414L8 12.586l7.293-7.293a1 1 0 011.414 0z" clipRule="evenodd" /></svg>}
                  </div>
                </div>
                <p className="text-[15px] text-slate-700 font-semibold leading-relaxed group-hover:text-slate-900 transition-colors">{test.description}</p>
                
                <div className="mt-5 flex items-center gap-3 opacity-0 group-hover:opacity-100 transition-opacity">
                  <button 
                    onClick={(e) => startEdit(e, test)}
                    className="text-slate-400 hover:text-rose-500 transition-colors text-[9px] font-black uppercase tracking-widest flex items-center gap-1"
                  >
                    Edit
                  </button>
                  <button 
                    onClick={(e) => saveToLibrary(e, test)}
                    className="text-slate-400 hover:text-amber-500 transition-colors text-[9px] font-black uppercase tracking-widest flex items-center gap-1"
                  >
                    Save to Library
                  </button>
                  {test.id.includes('custom') && (
                    <button 
                      onClick={(e) => removeTest(e, test.id)}
                      className="text-slate-400 hover:text-rose-500 transition-colors text-[9px] font-black uppercase tracking-widest flex items-center gap-1"
                    >
                      Remove
                    </button>
                  )}
                </div>
              </div>
            </div>
          ))}
          
          <div className="relative p-7 rounded-[2.5rem] border-2 border-dashed border-slate-200 bg-white hover:border-rose-200 transition-all group flex flex-col justify-between">
            <div className="mb-6">
               <span className="text-[10px] uppercase font-black px-3.5 py-1.5 rounded-full tracking-widest bg-slate-100 text-slate-500 border border-slate-200">
                 {editingId ? 'Edit Test' : 'New Test'}
               </span>
               <div className="mt-5 space-y-4">
                 <textarea 
                    placeholder="Define your audit rule..."
                    value={newDesc}
                    onChange={(e) => setNewDesc(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl px-4 py-3 text-sm text-slate-900 placeholder-slate-400 focus:outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-50 transition-all min-h-[80px] resize-none"
                 />
                 <div className="relative group/select">
                   <select 
                    value={newCat}
                    onChange={(e) => setNewCat(e.target.value)}
                    className="w-full bg-slate-50 border border-slate-200 rounded-xl pl-4 pr-10 py-3 text-xs font-bold text-slate-600 focus:outline-none focus:border-rose-400 focus:ring-2 focus:ring-rose-50 appearance-none cursor-pointer"
                   >
                    <option value="Custom">Custom Category</option>
                    <option value="Brand Safety">Brand Safety</option>
                    <option value="Monetization">Monetization</option>
                    <option value="FTC / Legal">FTC / Legal</option>
                    <option value="Safety">Safety</option>
                    <option value="Compliance">Compliance</option>
                   </select>
                   <div className="absolute right-3 top-1/2 -translate-y-1/2 pointer-events-none text-slate-400">
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2.5" d="M19 9l-7 7-7-7" /></svg>
                   </div>
                 </div>
               </div>
            </div>
            <button 
              onClick={handleAddOrEditTest}
              className="w-full py-4 bg-slate-900 hover:bg-rose-600 text-white rounded-2xl text-xs font-black uppercase tracking-[0.2em] transition-all"
            >
              {editingId ? 'Update Test' : 'Add Test'}
            </button>
          </div>
        </div>
      </div>

      <div className="pt-10 border-t border-slate-100">
        <h4 className="text-sm font-black text-slate-400 uppercase tracking-widest mb-6 px-2">Your Test Library</h4>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-4">
          {library.map((libTest) => (
            <div 
              key={libTest.id}
              className="bg-white border border-slate-200 rounded-2xl p-5 hover:border-rose-400 hover:bg-rose-50/10 transition-all group flex flex-col justify-between"
            >
              <div>
                <div className="flex items-center justify-between mb-2">
                  <span className="text-[9px] font-black text-slate-400 uppercase tracking-widest">{libTest.cat}</span>
                  {!DEFAULT_LIBRARY.some(d => d.id === libTest.id) && (
                    <button 
                      onClick={() => removeFromLibrary(libTest.id)}
                      className="opacity-0 group-hover:opacity-100 text-slate-300 hover:text-rose-500 transition-all"
                    >
                      <svg className="w-4 h-4" fill="none" stroke="currentColor" viewBox="0 0 24 24"><path strokeLinecap="round" strokeLinejoin="round" strokeWidth="2" d="M6 18L18 6M6 6l12 12"/></svg>
                    </button>
                  )}
                </div>
                <p className="text-xs font-bold text-slate-700 leading-snug">{libTest.desc}</p>
              </div>
              <button 
                onClick={() => addFromLibrary(libTest)}
                disabled={testCases.some(t => t.description.toLowerCase() === libTest.desc.toLowerCase())}
                className={`mt-4 w-full py-2 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all ${
                  testCases.some(t => t.description.toLowerCase() === libTest.desc.toLowerCase())
                  ? 'bg-slate-100 text-slate-400 cursor-not-allowed'
                  : 'bg-rose-50 text-rose-600 hover:bg-rose-600 hover:text-white'
                }`}
              >
                {testCases.some(t => t.description.toLowerCase() === libTest.desc.toLowerCase()) ? 'Active' : '+ Add to Audit'}
              </button>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
};

export default TestManager;
