
import React, { useState, useEffect } from 'react';

interface CoinTossModalProps {
  isOpen: boolean;
  onClose: () => void;
}

const CoinTossModal: React.FC<CoinTossModalProps> = ({ isOpen, onClose }) => {
  const [result, setResult] = useState<string | null>(null);
  const [isFlipping, setIsFlipping] = useState(false);

  useEffect(() => {
    if (!isOpen) {
      setResult(null);
      setIsFlipping(false);
    }
  }, [isOpen]);

  const handleToss = () => {
    setIsFlipping(true);
    setResult(null);
    setTimeout(() => {
      setResult(Math.random() < 0.5 ? '表' : '裏');
      setIsFlipping(false);
    }, 1000);
  };

  if (!isOpen) {
    return null;
  }

  return (
    <div className="fixed inset-0 bg-black bg-opacity-75 flex items-center justify-center z-50" onClick={onClose}>
      <div className="bg-secondary p-8 rounded-lg shadow-2xl w-full max-w-sm text-center" onClick={e => e.stopPropagation()}>
        <h2 className="text-3xl font-bold mb-6">コイントス</h2>
        <div className="relative w-40 h-40 mx-auto mb-6 flex items-center justify-center">
          <div className={`w-full h-full rounded-full transition-transform duration-1000 ${isFlipping ? 'animate-spin' : ''}`} style={{ transformStyle: 'preserve-3d' }}>
            <div className="absolute w-full h-full bg-yellow-400 rounded-full flex items-center justify-center text-2xl font-bold text-gray-800" style={{ backfaceVisibility: 'hidden' }}>
              {result === '表' ? '表' : '?'}
            </div>
            <div className="absolute w-full h-full bg-gray-400 rounded-full flex items-center justify-center text-2xl font-bold text-gray-800" style={{ transform: 'rotateY(180deg)', backfaceVisibility: 'hidden' }}>
              {result === '裏' ? '裏' : '?'}
            </div>
          </div>
        </div>

        {result && !isFlipping && (
          <p className="text-4xl font-bold mb-6 animate-pulse">{result}</p>
        )}

        <button 
          onClick={handleToss} 
          disabled={isFlipping}
          className="w-full bg-blue-600 hover:bg-blue-700 text-white font-bold py-3 px-4 rounded-lg transition-colors disabled:bg-gray-500 disabled:cursor-wait"
        >
          {isFlipping ? 'トス中...' : 'トス！'}
        </button>
        <button onClick={onClose} className="mt-4 text-highlight hover:text-white w-full">閉じる</button>
      </div>
    </div>
  );
};

export default CoinTossModal;
