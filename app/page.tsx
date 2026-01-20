'use client';

import React, { useState, useRef, useCallback } from 'react';

interface Subscore {
  score: number;
  max: number;
  label: string;
  reason: string;
}

interface AnalysisResult {
  totalScore: number;
  subscores: Record<string, Subscore>;
  hardFails: string[];
  recommendations: string[];
  platformNote: string;
  platform: string;
  imageSize: number;
  elapsed: number;
}

export default function VisualGraderPro() {
  const [currentImage, setCurrentImage] = useState<string | null>(null);
  const [analysisResults, setAnalysisResults] = useState<AnalysisResult | null>(null);
  const [selectedRecommendations, setSelectedRecommendations] = useState<Set<number>>(new Set());
  const [selectedPlatform, setSelectedPlatform] = useState('meta');
  const [isAnalyzing, setIsAnalyzing] = useState(false);
  const [showSafeZones, setShowSafeZones] = useState(false);
  const [toast, setToast] = useState<{ message: string; type: string } | null>(null);
  const [imageInfo, setImageInfo] = useState({ width: 0, height: 0, format: '', ratio: '', size: 0 });
  const [hasBeenAnalyzed, setHasBeenAnalyzed] = useState(false);
  
  const fileInputRef = useRef<HTMLInputElement>(null);

  const platforms = [
    { id: 'meta', label: 'Meta Ads', icon: '📘' },
    { id: 'google-display', label: 'Google Display', icon: '🎯' },
    { id: 'google-search', label: 'Google Search', icon: '🔍' },
    { id: 'tiktok', label: 'TikTok', icon: '🎵' },
    { id: 'pinterest', label: 'Pinterest', icon: '📌' }
  ];

  const showToast = (message: string, type = 'info') => {
    setToast({ message, type });
    setTimeout(() => setToast(null), 4000);
  };

  const getAspectRatioLabel = (ratio: number) => {
    if (Math.abs(ratio - 1) < 0.05) return '1:1';
    if (Math.abs(ratio - 0.8) < 0.05) return '4:5';
    if (Math.abs(ratio - 0.5625) < 0.05) return '9:16';
    if (Math.abs(ratio - 1.778) < 0.05) return '16:9';
    return ratio.toFixed(2);
  };

  const compressImage = (dataUrl: string, maxWidth = 600, quality = 0.6): Promise<string> => {
    return new Promise((resolve) => {
      const img = new Image();
      img.onload = () => {
        const canvas = document.createElement('canvas');
        let width = img.width;
        let height = img.height;
        
        if (width > maxWidth) {
          height = (height * maxWidth) / width;
          width = maxWidth;
        }
        
        canvas.width = width;
        canvas.height = height;
        const ctx = canvas.getContext('2d');
        ctx?.drawImage(img, 0, 0, width, height);
        resolve(canvas.toDataURL('image/jpeg', quality));
      };
      img.src = dataUrl;
    });
  };

  const handleFile = useCallback(async (file: File | undefined) => {
    if (!file || !file.type.startsWith('image/')) return;
    
    const reader = new FileReader();
    reader.onload = async (e) => {
      const dataUrl = e.target?.result as string;
      const compressedImage = await compressImage(dataUrl);
      setCurrentImage(compressedImage);
      
      const img = new Image();
      img.onload = () => {
        setImageInfo({
          width: img.width,
          height: img.height,
          format: file.type.split('/')[1].toUpperCase(),
          ratio: getAspectRatioLabel(img.width / img.height),
          size: Math.round(file.size / 1024)
        });
      };
      img.src = dataUrl;
      
      setAnalysisResults(null);
      setSelectedRecommendations(new Set());
      setHasBeenAnalyzed(false);
    };
    reader.readAsDataURL(file);
  }, []);

  const handleDrop = useCallback((e: React.DragEvent) => {
    e.preventDefault();
    const file = e.dataTransfer.files[0];
    handleFile(file);
  }, [handleFile]);

  const clearImage = () => {
    setCurrentImage(null);
    setAnalysisResults(null);
    setSelectedRecommendations(new Set());
    setImageInfo({ width: 0, height: 0, format: '', ratio: '', size: 0 });
    setHasBeenAnalyzed(false);
    if (fileInputRef.current) fileInputRef.current.value = '';
  };

  const getScore = (obj: any, defaultValue = 0) => {
    if (!obj) return defaultValue;
    if (typeof obj === 'number') return obj;
    if (typeof obj.score === 'number') return obj.score;
    return defaultValue;
  };

  const getReason = (obj: any, defaultValue = '') => {
    if (!obj) return defaultValue;
    if (typeof obj === 'string') return obj;
    if (typeof obj.reason === 'string') return obj.reason;
    return defaultValue;
  };

  const analyzeImage = useCallback(async (platform: string) => {
    if (!currentImage) return;
    
    setIsAnalyzing(true);
    const startTime = Date.now();
    
    try {
      const base64Image = currentImage.split(',')[1];
      const mediaType = currentImage.split(';')[0].split(':')[1];
      
      const response = await fetch('/api/analyze', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          image: base64Image,
          mediaType,
          platform
        })
      });

      if (!response.ok) {
        const errorData = await response.json().catch(() => ({}));
        throw new Error(errorData.error || `API error: ${response.status}`);
      }

      const aiResults = await response.json();
      
      if (aiResults.error) {
        throw new Error(aiResults.error);
      }
      
      const subscores: Record<string, Subscore> = {
        productFocus: { 
          score: getScore(aiResults.productFocus), 
          max: 30, 
          label: 'Фокус върху продукта',
          reason: getReason(aiResults.productFocus)
        },
        realism: { 
          score: getScore(aiResults.realism), 
          max: 20, 
          label: 'Реализъм и контекст',
          reason: getReason(aiResults.realism)
        },
        textCompliance: { 
          score: getScore(aiResults.textCompliance), 
          max: 15, 
          label: 'Текст и съответствие',
          reason: getReason(aiResults.textCompliance)
        },
        formatReadiness: { 
          score: getScore(aiResults.formatReadiness), 
          max: 15, 
          label: 'Готовност за платформата',
          reason: getReason(aiResults.formatReadiness)
        },
        functionProof: { 
          score: getScore(aiResults.functionProof), 
          max: 10, 
          label: 'Функционалност',
          reason: getReason(aiResults.functionProof)
        },
        brandHygiene: { 
          score: getScore(aiResults.brandHygiene), 
          max: 10, 
          label: 'Бранд хигиена',
          reason: getReason(aiResults.brandHygiene)
        }
      };
      
      const totalScore = Object.values(subscores).reduce((sum, s) => sum + (s.score || 0), 0);
      const elapsed = Date.now() - startTime;
      
      setAnalysisResults({
        totalScore,
        subscores,
        hardFails: aiResults.hardFails || [],
        recommendations: aiResults.recommendations || [],
        platformNote: aiResults.platformNote || '',
        platform,
        imageSize: Math.round(base64Image.length * 0.75 / 1024),
        elapsed
      });
      
      setHasBeenAnalyzed(true);
      setSelectedRecommendations(new Set());
      showToast(`Готово! Оценка: ${totalScore}/100`, 'success');
    } catch (error: any) {
      console.error('Analysis error:', error);
      showToast('Грешка: ' + error.message, 'error');
    } finally {
      setIsAnalyzing(false);
    }
  }, [currentImage]);

  const handlePlatformChange = (newPlatform: string) => {
    setSelectedPlatform(newPlatform);
    if (currentImage && hasBeenAnalyzed) {
      analyzeImage(newPlatform);
    }
  };

  const toggleRecommendation = (index: number) => {
    const newSelected = new Set(selectedRecommendations);
    if (newSelected.has(index)) {
      newSelected.delete(index);
    } else {
      newSelected.add(index);
    }
    setSelectedRecommendations(newSelected);
  };

  const getScoreColor = (score: number) => {
    if (score >= 75) return '#22c55e';
    if (score >= 50) return '#eab308';
    return '#ef4444';
  };

  const getBarColor = (percentage: number) => {
    if (percentage >= 70) return '#22c55e';
    if (percentage >= 50) return '#eab308';
    return '#ef4444';
  };

  return (
    <div style={{ minHeight: '100vh', backgroundColor: '#09090b', color: '#fafafa', padding: '16px', fontFamily: 'system-ui, -apple-system, sans-serif' }}>
      {/* Header */}
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: '16px', paddingBottom: '12px', borderBottom: '1px solid #27272a' }}>
        <div style={{ display: 'flex', alignItems: 'center', gap: '12px' }}>
          <div style={{ width: '36px', height: '36px', background: 'linear-gradient(135deg, #f97316, #ea580c)', borderRadius: '8px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '16px' }}>
            📊
          </div>
          <div style={{ fontSize: '18px', fontWeight: '600' }}>
            Visual<span style={{ color: '#f97316' }}>Grader</span> Pro
          </div>
        </div>
        <div style={{ fontSize: '10px', padding: '4px 10px', backgroundColor: '#27272a', border: '1px solid #3f3f46', borderRadius: '100px', color: '#71717a' }}>
          v2.5 • Мебели
        </div>
      </header>

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(300px, 1fr))', gap: '16px' }}>
        {/* Upload Panel */}
        <div style={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '16px', padding: '16px' }}>
          <h2 style={{ fontSize: '14px', fontWeight: '600', marginBottom: '12px', display: 'flex', alignItems: 'center', gap: '8px' }}>
            <span style={{ width: '24px', height: '24px', backgroundColor: 'rgba(249,115,22,0.2)', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '12px' }}>🖼️</span>
            Качи визия
          </h2>

          {/* Platform Selector */}
          <div style={{ marginBottom: '12px' }}>
            <div style={{ fontSize: '10px', color: '#71717a', marginBottom: '6px', display: 'flex', alignItems: 'center', gap: '8px' }}>
              Платформа 
              {hasBeenAnalyzed && <span style={{ color: '#22c55e', fontSize: '9px' }}>• Авто-анализ</span>}
            </div>
            <div style={{ display: 'flex', flexWrap: 'wrap', gap: '4px' }}>
              {platforms.map(p => (
                <button
                  key={p.id}
                  onClick={() => handlePlatformChange(p.id)}
                  disabled={isAnalyzing}
                  style={{
                    fontSize: '10px',
                    fontWeight: '500',
                    padding: '6px 8px',
                    borderRadius: '6px',
                    border: selectedPlatform === p.id ? '1px solid #f97316' : '1px solid #3f3f46',
                    backgroundColor: selectedPlatform === p.id ? 'rgba(249,115,22,0.2)' : '#27272a',
                    color: selectedPlatform === p.id ? '#f97316' : '#a1a1aa',
                    cursor: isAnalyzing ? 'not-allowed' : 'pointer',
                    opacity: isAnalyzing ? 0.5 : 1,
                    display: 'flex',
                    alignItems: 'center',
                    gap: '4px'
                  }}
                >
                  <span>{p.icon}</span>
                  {p.label}
                </button>
              ))}
            </div>
          </div>

          {/* Dropzone */}
          {!currentImage ? (
            <div
              onClick={() => fileInputRef.current?.click()}
              onDrop={handleDrop}
              onDragOver={(e) => e.preventDefault()}
              style={{
                border: '2px dashed #3f3f46',
                borderRadius: '12px',
                padding: '32px 16px',
                textAlign: 'center',
                cursor: 'pointer'
              }}
            >
              <div style={{ fontSize: '24px', marginBottom: '8px' }}>📤</div>
              <div style={{ fontWeight: '500', fontSize: '13px', marginBottom: '4px' }}>Пусни изображение тук</div>
              <div style={{ color: '#71717a', fontSize: '11px' }}>или кликни за избор</div>
              <input
                ref={fileInputRef}
                type="file"
                accept="image/*"
                onChange={(e) => handleFile(e.target.files?.[0])}
                style={{ display: 'none' }}
              />
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '8px' }}>
              <div style={{ position: 'relative', borderRadius: '12px', overflow: 'hidden', backgroundColor: '#27272a', border: '1px solid #3f3f46' }}>
                <img src={currentImage} alt="Preview" style={{ width: '100%', height: 'auto', display: 'block' }} />
                {showSafeZones && (
                  <div style={{ position: 'absolute', inset: 0, pointerEvents: 'none' }}>
                    <div style={{ position: 'absolute', top: 0, left: 0, right: 0, height: '14%', backgroundColor: 'rgba(239,68,68,0.2)', borderBottom: '2px dashed #ef4444' }} />
                    <div style={{ position: 'absolute', bottom: 0, left: 0, right: 0, height: '20%', backgroundColor: 'rgba(239,68,68,0.2)', borderTop: '2px dashed #ef4444' }} />
                  </div>
                )}
                {isAnalyzing && (
                  <div style={{ position: 'absolute', inset: 0, backgroundColor: 'rgba(0,0,0,0.7)', display: 'flex', alignItems: 'center', justifyContent: 'center' }}>
                    <div style={{ textAlign: 'center' }}>
                      <div className="spinner" />
                      <div style={{ fontSize: '11px', marginTop: '8px' }}>Анализиране...</div>
                    </div>
                  </div>
                )}
              </div>
              
              <div style={{ display: 'flex', gap: '6px' }}>
                <button onClick={() => setShowSafeZones(!showSafeZones)} style={{ fontSize: '9px', padding: '4px 8px', borderRadius: '6px', border: showSafeZones ? '1px solid #3b82f6' : '1px solid #3f3f46', backgroundColor: showSafeZones ? 'rgba(59,130,246,0.2)' : '#27272a', color: showSafeZones ? '#3b82f6' : '#a1a1aa', cursor: 'pointer' }}>
                  🔲 Safe zones
                </button>
                <button onClick={clearImage} style={{ fontSize: '9px', padding: '4px 8px', borderRadius: '6px', border: '1px solid #3f3f46', backgroundColor: '#27272a', color: '#a1a1aa', cursor: 'pointer' }}>
                  🗑️ Изчисти
                </button>
              </div>

              <div style={{ display: 'flex', gap: '12px', padding: '8px', backgroundColor: '#27272a', borderRadius: '8px', fontSize: '9px' }}>
                <div><span style={{ color: '#71717a' }}>Размер: </span><span style={{ fontFamily: 'monospace' }}>{imageInfo.size}KB</span></div>
                <div><span style={{ color: '#71717a' }}>Ratio: </span><span style={{ fontFamily: 'monospace' }}>{imageInfo.ratio}</span></div>
              </div>
            </div>
          )}

          <button
            onClick={() => analyzeImage(selectedPlatform)}
            disabled={!currentImage || isAnalyzing}
            style={{
              width: '100%',
              marginTop: '12px',
              padding: '10px 16px',
              background: 'linear-gradient(135deg, #f97316, #ea580c)',
              border: 'none',
              borderRadius: '10px',
              fontWeight: '600',
              color: 'white',
              fontSize: '13px',
              cursor: !currentImage || isAnalyzing ? 'not-allowed' : 'pointer',
              opacity: !currentImage || isAnalyzing ? 0.5 : 1
            }}
          >
            🔍 Анализирай
          </button>
        </div>

        {/* Results Panel */}
        <div style={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '16px', padding: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ width: '28px', height: '28px', backgroundColor: 'rgba(249,115,22,0.2)', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>📈</span>
            Резултати
            {analysisResults && (
              <span style={{ marginLeft: 'auto', fontSize: '12px', backgroundColor: '#27272a', padding: '4px 10px', borderRadius: '100px', color: '#a1a1aa' }}>
                {platforms.find(p => p.id === analysisResults.platform)?.icon} {platforms.find(p => p.id === analysisResults.platform)?.label}
              </span>
            )}
          </h2>

          {!analysisResults ? (
            <div style={{ textAlign: 'center', padding: '40px 16px', color: '#71717a' }}>
              <div style={{ fontSize: '32px', marginBottom: '10px', opacity: 0.5 }}>🎯</div>
              <div style={{ fontSize: '14px' }}>Качи изображение и анализирай</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '12px' }}>
              {analysisResults.platformNote && (
                <div style={{ padding: '12px', backgroundColor: 'rgba(59,130,246,0.1)', border: '1px solid rgba(59,130,246,0.3)', borderRadius: '10px', fontSize: '13px', color: '#93c5fd', lineHeight: '1.5' }}>
                  💡 {analysisResults.platformNote}
                </div>
              )}

              <div style={{ textAlign: 'center', padding: '16px', backgroundColor: '#27272a', borderRadius: '12px', borderTop: `4px solid ${getScoreColor(analysisResults.totalScore)}` }}>
                <div style={{ fontSize: '40px', fontWeight: '700', color: getScoreColor(analysisResults.totalScore) }}>
                  {analysisResults.totalScore}
                </div>
                <div style={{ fontSize: '9px', color: '#71717a', textTransform: 'uppercase', letterSpacing: '1px', marginTop: '4px' }}>от 100</div>
              </div>

              <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
                {Object.entries(analysisResults.subscores).map(([key, data]) => {
                  const percentage = (data.score / data.max) * 100;
                  return (
                    <div key={key} style={{ padding: '12px', backgroundColor: '#27272a', borderRadius: '10px' }}>
                      <div style={{ display: 'flex', justifyContent: 'space-between', alignItems: 'center', marginBottom: '6px' }}>
                        <div style={{ fontSize: '14px', fontWeight: '600' }}>{data.label}</div>
                        <div style={{ fontSize: '14px', fontFamily: 'monospace', fontWeight: '700', color: getBarColor(percentage) }}>{data.score}/{data.max}</div>
                      </div>
                      <div style={{ height: '6px', backgroundColor: '#3f3f46', borderRadius: '3px', overflow: 'hidden' }}>
                        <div style={{ height: '100%', borderRadius: '3px', backgroundColor: getBarColor(percentage), width: `${percentage}%`, transition: 'width 0.5s' }} />
                      </div>
                      {data.reason && <div style={{ fontSize: '12px', color: '#a1a1aa', marginTop: '8px', lineHeight: '1.5' }}>{data.reason}</div>}
                    </div>
                  );
                })}
              </div>

              {analysisResults.hardFails?.length > 0 && (
                <div style={{ paddingTop: '12px', borderTop: '1px solid #3f3f46' }}>
                  <div style={{ fontSize: '14px', fontWeight: '600', color: '#ef4444', marginBottom: '10px' }}>⛔ Критични проблеми</div>
                  {analysisResults.hardFails.map((fail, i) => (
                    <div key={i} style={{ padding: '10px', backgroundColor: 'rgba(239,68,68,0.1)', border: '1px solid rgba(239,68,68,0.3)', borderRadius: '8px', fontSize: '13px', marginBottom: '8px', lineHeight: '1.5' }}>
                      {fail}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>

        {/* Recommendations Panel */}
        <div style={{ backgroundColor: '#18181b', border: '1px solid #27272a', borderRadius: '16px', padding: '20px' }}>
          <h2 style={{ fontSize: '18px', fontWeight: '600', marginBottom: '16px', display: 'flex', alignItems: 'center', gap: '10px' }}>
            <span style={{ width: '28px', height: '28px', backgroundColor: 'rgba(168,85,247,0.2)', borderRadius: '6px', display: 'flex', alignItems: 'center', justifyContent: 'center', fontSize: '14px' }}>✨</span>
            Препоръки
          </h2>

          {!analysisResults ? (
            <div style={{ textAlign: 'center', padding: '40px 16px', color: '#71717a' }}>
              <div style={{ fontSize: '32px', marginBottom: '10px', opacity: 0.5 }}>💡</div>
              <div style={{ fontSize: '14px' }}>Първо анализирай визията</div>
            </div>
          ) : (
            <div style={{ display: 'flex', flexDirection: 'column', gap: '10px' }}>
              {analysisResults.recommendations.map((rec, index) => (
                <div
                  key={index}
                  onClick={() => toggleRecommendation(index)}
                  style={{
                    padding: '12px',
                    borderRadius: '10px',
                    cursor: 'pointer',
                    display: 'flex',
                    gap: '10px',
                    backgroundColor: selectedRecommendations.has(index) ? 'rgba(168,85,247,0.2)' : '#27272a',
                    border: selectedRecommendations.has(index) ? '1px solid #a855f7' : '1px solid #3f3f46'
                  }}
                >
                  <div style={{
                    width: '20px',
                    height: '20px',
                    borderRadius: '5px',
                    flexShrink: 0,
                    marginTop: '2px',
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    fontSize: '12px',
                    backgroundColor: selectedRecommendations.has(index) ? '#a855f7' : 'transparent',
                    border: selectedRecommendations.has(index) ? '1px solid #a855f7' : '1px solid #52525b',
                    color: 'white'
                  }}>
                    {selectedRecommendations.has(index) && '✓'}
                  </div>
                  <div style={{ fontSize: '14px', lineHeight: '1.6' }}>{rec}</div>
                </div>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Toast */}
      {toast && (
        <div style={{
          position: 'fixed',
          bottom: '16px',
          right: '16px',
          padding: '10px 14px',
          borderRadius: '10px',
          boxShadow: '0 10px 40px rgba(0,0,0,0.4)',
          fontSize: '12px',
          zIndex: 50,
          backgroundColor: toast.type === 'success' ? 'rgba(34,197,94,0.2)' : toast.type === 'error' ? 'rgba(239,68,68,0.2)' : '#27272a',
          border: toast.type === 'success' ? '1px solid #22c55e' : toast.type === 'error' ? '1px solid #ef4444' : '1px solid #3f3f46',
          color: toast.type === 'success' ? '#22c55e' : toast.type === 'error' ? '#ef4444' : '#a1a1aa'
        }}>
          {toast.message}
        </div>
      )}

      <style jsx>{`
        .spinner {
          width: 24px;
          height: 24px;
          border: 2px solid rgba(249,115,22,0.3);
          border-top-color: #f97316;
          border-radius: 50%;
          animation: spin 0.8s linear infinite;
          margin: 0 auto;
        }
        @keyframes spin {
          to { transform: rotate(360deg); }
        }
      `}</style>
    </div>
  );
}
