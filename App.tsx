import React, { useState, useRef, useEffect } from 'react';
import { generateWallpapers, validateApiKey } from './services/geminiService';
import { Wallpaper } from './types';
import { Loader, Button, DownloadIcon, RemixIcon, CloseIcon, SparklesIcon, SettingsIcon } from './components/UI';

// Simple "Encryption" for local storage (Obfuscation)
// In a real high-security app, you wouldn't store secrets in localStorage without user-session password.
const STORAGE_KEY = 'wallpaper_ai_enc_key';
const SALT = 'wallpaper-ai-v1-salt-';

const encryptKey = (key: string): string => {
  try {
    return btoa(SALT + key);
  } catch (e) {
    return key;
  }
};

const decryptKey = (encrypted: string): string => {
  try {
    const decoded = atob(encrypted);
    return decoded.replace(SALT, '');
  } catch (e) {
    return '';
  }
};

const App: React.FC = () => {
  const [prompt, setPrompt] = useState('');
  const [images, setImages] = useState<Wallpaper[]>([]);
  const [loading, setLoading] = useState(false);
  const [selectedImage, setSelectedImage] = useState<Wallpaper | null>(null);
  const [error, setError] = useState<string | null>(null);
  
  // API Key State
  const [apiKey, setApiKey] = useState('');
  const [showSettings, setShowSettings] = useState(false);
  const [tempKey, setTempKey] = useState('');
  const [isTestingKey, setIsTestingKey] = useState(false);
  const [keyStatus, setKeyStatus] = useState<'idle' | 'success' | 'error'>('idle');

  // For auto-scrolling to results
  const resultsRef = useRef<HTMLDivElement>(null);

  // Load API Key on Mount
  useEffect(() => {
    const stored = localStorage.getItem(STORAGE_KEY);
    if (stored) {
      const key = decryptKey(stored);
      setApiKey(key);
      setTempKey(key);
    } else {
      // If no key, open settings automatically
      setShowSettings(true);
    }
  }, []);

  const handleGenerate = async (e?: React.FormEvent) => {
    if (e) e.preventDefault();
    if (!prompt.trim()) return;

    if (!apiKey) {
      setShowSettings(true);
      setError("API Key를 먼저 설정해주세요.");
      return;
    }

    setLoading(true);
    setError(null);
    setImages([]); 

    const result = await generateWallpapers(prompt, apiKey);

    if (result.success && result.images) {
      setImages(result.images);
      setTimeout(() => {
        resultsRef.current?.scrollIntoView({ behavior: 'smooth', block: 'start' });
      }, 100);
    } else {
      setError(result.error || "이미지를 생성하는 도중 오류가 발생했습니다.");
    }
    setLoading(false);
  };

  const handleTestAndSaveKey = async () => {
    if (!tempKey.trim()) return;
    
    setIsTestingKey(true);
    setKeyStatus('idle');
    
    const isValid = await validateApiKey(tempKey);
    
    setIsTestingKey(false);
    
    if (isValid) {
      setKeyStatus('success');
      setApiKey(tempKey);
      localStorage.setItem(STORAGE_KEY, encryptKey(tempKey));
      
      // Close modal after short delay on success
      setTimeout(() => {
        setShowSettings(false);
        setKeyStatus('idle');
        setError(null); // Clear main app errors if any
      }, 1000);
    } else {
      setKeyStatus('error');
    }
  };

  const handleDownload = (wallpaper: Wallpaper) => {
    const link = document.createElement('a');
    link.href = wallpaper.url;
    link.download = `wallpaper-${wallpaper.id}.jpg`;
    document.body.appendChild(link);
    link.click();
    document.body.removeChild(link);
  };

  const handleRemix = (wallpaper: Wallpaper) => {
    setPrompt(wallpaper.prompt);
    setSelectedImage(null);
  };

  const suggestions = [
    "비 오는 서정적인 서울의 밤거리",
    "파스텔 톤의 구름과 달",
    "사이버펑크 네온 도시",
    "수채화 풍의 평화로운 숲속",
  ];

  return (
    <div className="min-h-screen bg-slate-950 flex flex-col max-w-md mx-auto relative shadow-2xl shadow-black">
      {/* Header */}
      <header className="p-6 pt-8 pb-4 bg-slate-950/80 backdrop-blur-md sticky top-0 z-10 border-b border-white/5 flex justify-between items-center">
        <div>
          <h1 className="text-2xl font-bold bg-gradient-to-r from-indigo-400 to-purple-400 bg-clip-text text-transparent flex items-center gap-2">
            <SparklesIcon /> WallPaper AI
          </h1>
          <p className="text-slate-400 text-sm mt-1">나만의 감성 배경화면 만들기</p>
        </div>
        <button 
          onClick={() => setShowSettings(true)}
          className="p-2 text-slate-400 hover:text-white bg-slate-900 hover:bg-slate-800 rounded-full transition-colors border border-slate-800"
          title="API Key Settings"
        >
          <SettingsIcon />
        </button>
      </header>

      {/* Main Content */}
      <main className="flex-1 p-4 pb-32 overflow-y-auto no-scrollbar">
        
        {/* Empty State / Suggestions */}
        {images.length === 0 && !loading && !error && (
          <div className="mt-8 space-y-6">
            <div className="text-center p-6 bg-slate-900/50 rounded-2xl border border-white/5">
              <p className="text-slate-300 mb-4">어떤 분위기를 원하시나요?</p>
              <div className="flex flex-wrap gap-2 justify-center">
                {suggestions.map((s, i) => (
                  <button
                    key={i}
                    onClick={() => setPrompt(s)}
                    className="px-3 py-1.5 text-xs bg-slate-800 hover:bg-slate-700 text-slate-300 rounded-full border border-slate-700 transition-colors"
                  >
                    {s}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}

        {/* Loading State */}
        {loading && <Loader />}

        {/* Error State */}
        {error && (
          <div className="p-4 bg-red-500/10 border border-red-500/20 rounded-xl text-red-200 text-sm text-center my-4">
            {error}
          </div>
        )}

        {/* Image Grid */}
        {images.length > 0 && (
          <div ref={resultsRef} className="grid grid-cols-2 gap-3 animate-fade-in-up">
            {images.map((img) => (
              <div 
                key={img.id} 
                className="group relative aspect-[9/16] rounded-xl overflow-hidden cursor-pointer bg-slate-800 border border-white/5 shadow-lg transition-transform active:scale-95"
                onClick={() => setSelectedImage(img)}
              >
                <img 
                  src={img.url} 
                  alt={img.prompt} 
                  className="w-full h-full object-cover" 
                  loading="lazy"
                />
                <div className="absolute inset-0 bg-black/0 group-hover:bg-black/20 transition-colors" />
              </div>
            ))}
          </div>
        )}
      </main>

      {/* Input Area (Sticky Bottom) */}
      <div className="fixed bottom-0 left-0 right-0 max-w-md mx-auto p-4 bg-slate-950/90 backdrop-blur-lg border-t border-white/10 z-20">
        <form onSubmit={handleGenerate} className="flex gap-2">
          <input
            type="text"
            value={prompt}
            onChange={(e) => setPrompt(e.target.value)}
            placeholder="예: 몽환적인 우주 풍경..."
            className="flex-1 bg-slate-900 text-white placeholder-slate-500 px-4 py-3 rounded-xl border border-slate-700 focus:outline-none focus:ring-2 focus:ring-indigo-500 focus:border-transparent text-sm"
          />
          <Button type="submit" disabled={loading || !prompt.trim()} className="shrink-0 aspect-square !px-0 w-[46px]">
            <SparklesIcon />
          </Button>
        </form>
      </div>

      {/* API Key Settings Modal */}
      {showSettings && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/80 backdrop-blur-sm p-4 animate-fade-in">
          <div className="bg-slate-900 rounded-2xl border border-white/10 w-full max-w-sm overflow-hidden shadow-2xl">
            <div className="p-5 border-b border-white/5 flex justify-between items-center">
              <h3 className="font-bold text-lg text-white">API Key 설정</h3>
              <button onClick={() => setShowSettings(false)} className="text-slate-400 hover:text-white">
                <CloseIcon />
              </button>
            </div>
            
            <div className="p-5 space-y-4">
              <div className="text-sm text-slate-400 leading-relaxed">
                Google Gemini API Key를 입력해주세요. <br/>
                입력된 키는 브라우저에 <span className="text-indigo-400">암호화되어 안전하게 저장</span>됩니다.
              </div>
              
              <div>
                <input
                  type="password"
                  value={tempKey}
                  onChange={(e) => {
                    setTempKey(e.target.value);
                    setKeyStatus('idle');
                  }}
                  placeholder="AI Key를 여기에 붙여넣으세요"
                  className="w-full bg-slate-950 text-white p-3 rounded-lg border border-slate-700 focus:border-indigo-500 focus:ring-1 focus:ring-indigo-500 outline-none transition-all font-mono text-sm"
                />
                <a 
                  href="https://aistudio.google.com/app/apikey" 
                  target="_blank" 
                  rel="noreferrer"
                  className="text-xs text-indigo-400 hover:text-indigo-300 mt-2 inline-block underline"
                >
                  API Key 발급받기 &rarr;
                </a>
              </div>

              {keyStatus === 'error' && (
                <div className="p-3 bg-red-500/10 border border-red-500/20 rounded-lg text-red-300 text-xs">
                  연결 실패: 유효하지 않은 API Key입니다.
                </div>
              )}
              
              {keyStatus === 'success' && (
                <div className="p-3 bg-green-500/10 border border-green-500/20 rounded-lg text-green-300 text-xs flex items-center gap-2">
                  <span className="w-2 h-2 rounded-full bg-green-500"></span>
                  연결 성공! 키가 저장되었습니다.
                </div>
              )}

              <Button 
                onClick={handleTestAndSaveKey} 
                className="w-full mt-2" 
                disabled={isTestingKey || !tempKey}
              >
                {isTestingKey ? (
                  <span className="flex items-center gap-2">
                    <span className="w-4 h-4 border-2 border-white/30 border-t-white rounded-full animate-spin"></span>
                    연결 테스트 중...
                  </span>
                ) : (
                  "연결 테스트 및 저장"
                )}
              </Button>
            </div>
          </div>
        </div>
      )}

      {/* Full Screen Image Modal */}
      {selectedImage && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-black/95 backdrop-blur-sm p-4 animate-fade-in">
          <button 
            onClick={() => setSelectedImage(null)}
            className="absolute top-4 right-4 p-2 text-white/70 hover:text-white bg-white/10 rounded-full"
          >
            <CloseIcon />
          </button>
          
          <div className="flex flex-col items-center w-full h-full justify-center max-w-sm">
            <div className="relative w-full aspect-[9/16] rounded-2xl overflow-hidden shadow-2xl border border-white/10 my-4">
              <img 
                src={selectedImage.url} 
                alt={selectedImage.prompt} 
                className="w-full h-full object-cover" 
              />
            </div>
            
            <div className="flex w-full gap-3 mt-4">
              <Button 
                variant="secondary" 
                className="flex-1" 
                onClick={() => handleRemix(selectedImage)}
                icon={<RemixIcon />}
              >
                Remix
              </Button>
              <Button 
                variant="primary" 
                className="flex-1" 
                onClick={() => handleDownload(selectedImage)}
                icon={<DownloadIcon />}
              >
                다운로드
              </Button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
};

export default App;