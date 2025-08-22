import React, { createContext, useContext, useState, useEffect } from 'react';

const BackgroundContext = createContext();

export function BackgroundProvider({ children }) {
  const [isStaticBackground, setIsStaticBackground] = useState(() => {
    const saved = localStorage.getItem('backgroundType');
    console.log('🔍 Initial load - localStorage value:', saved);
    const result = saved === 'static';
    console.log('🔍 Initial state will be:', result ? 'STATIC' : 'GIF');
    return result;
  });

  // Aplicăm clasa pe html/body când se schimbă starea
  useEffect(() => {
    const html = document.documentElement;
    const body = document.body;
    const root = document.getElementById('root');
    
    console.log('🎨 Applying background class:', isStaticBackground ? 'STATIC' : 'GIF');
    
    if (isStaticBackground) {
      // Activează fundalul static
      html.classList.add('static-bg');
      body.classList.add('static-bg');
      if (root) root.classList.add('static-bg');
    } else {
      // Activează fundalul GIF
      html.classList.remove('static-bg');
      body.classList.remove('static-bg');
      if (root) root.classList.remove('static-bg');
    }
  }, [isStaticBackground]);

  const toggleBackground = () => {
    console.log('🔄 Toggle called! Current state:', isStaticBackground ? 'STATIC' : 'GIF');
        
    setIsStaticBackground(prev => {
      const newValue = !prev;
      console.log('🔄 New state will be:', newValue ? 'STATIC' : 'GIF');
            
      // Salvează în localStorage
      const typeToSave = newValue ? 'static' : 'gif';
      localStorage.setItem('backgroundType', typeToSave);
      console.log('💾 Saved to localStorage:', typeToSave);
            
      return newValue;
    });
  };

  const value = {
    isStaticBackground,
    toggleBackground
  };

  console.log('🎨 BackgroundProvider render - Current state:', isStaticBackground ? 'STATIC' : 'GIF');

  return (
    <BackgroundContext.Provider value={value}>
      {children}
    </BackgroundContext.Provider>
  );
}

export function useBackground() {
  const context = useContext(BackgroundContext);
  if (!context) {
    throw new Error('useBackground must be used within BackgroundProvider');
  }
    
  console.log('🎯 useBackground called - Current state:', context.isStaticBackground ? 'STATIC' : 'GIF');
    
  return context;
}