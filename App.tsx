import React, { useEffect, useRef, useState } from 'react';
import { QRCodeSVG } from 'qrcode.react';
import { Share2, Trophy, Smartphone, Recycle } from 'lucide-react';
import { motion, AnimatePresence } from 'motion/react';

// --- GAME CONSTANTS ---
const GRAVITY = 0.25;
const JUMP_STRENGTH = -5;
const PIPE_SPEED = 2.5;
const PIPE_SPAWN_RATE = 1500;
const PIPE_WIDTH = 60;
const PIPE_GAP = 180;
const PAPER_SIZE = 30;
const WIN_SCORE = 15;

// --- GAME COMPONENT ---
interface GameProps {
  onGameOver: (score: number) => void;
  onWin: () => void;
}

const Game: React.FC<GameProps> = ({ onGameOver, onWin }) => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'START' | 'PLAYING' | 'GAMEOVER' | 'WIN'>('START');
  const [score, setScore] = useState(0);
  
  const paperY = useRef(250);
  const paperVelocity = useRef(0);
  const pipes = useRef<{ x: number; topHeight: number; passed: boolean }[]>([]);
  const lastPipeTime = useRef(0);
  const trashcanX = useRef<number | null>(null);
  const frameId = useRef<number>(0);

  const resetGame = () => {
    paperY.current = 250;
    paperVelocity.current = 0;
    pipes.current = [];
    lastPipeTime.current = 0;
    trashcanX.current = null;
    setScore(0);
    setGameState('PLAYING');
  };

  const jump = () => {
    if (gameState === 'START' || gameState === 'GAMEOVER' || gameState === 'WIN') {
      resetGame();
    } else if (gameState === 'PLAYING') {
      paperVelocity.current = JUMP_STRENGTH;
    }
  };

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const update = (time: number) => {
      if (gameState === 'PLAYING') {
        paperVelocity.current += GRAVITY;
        paperY.current += paperVelocity.current;

        if (paperY.current + PAPER_SIZE > canvas.height || paperY.current < 0) {
          setGameState('GAMEOVER');
          onGameOver(score);
        }

        if (time - lastPipeTime.current > PIPE_SPAWN_RATE && score < WIN_SCORE) {
          const minHeight = 50;
          const maxHeight = canvas.height - PIPE_GAP - minHeight;
          const topHeight = Math.floor(Math.random() * (maxHeight - minHeight + 1)) + minHeight;
          pipes.current.push({ x: canvas.width, topHeight, passed: false });
          lastPipeTime.current = time;
        }

        if (score >= WIN_SCORE && trashcanX.current === null && pipes.current.length === 0) {
           trashcanX.current = canvas.width;
        }

        pipes.current.forEach((pipe) => {
          pipe.x -= PIPE_SPEED;
          const paperRect = { x: 50, y: paperY.current, w: PAPER_SIZE, h: PAPER_SIZE };
          if (
            (paperRect.x < pipe.x + PIPE_WIDTH && paperRect.x + paperRect.w > pipe.x && paperRect.y < pipe.topHeight) ||
            (paperRect.x < pipe.x + PIPE_WIDTH && paperRect.x + paperRect.w > pipe.x && paperRect.y + paperRect.h > pipe.topHeight + PIPE_GAP)
          ) {
            setGameState('GAMEOVER');
            onGameOver(score);
          }
          if (!pipe.passed && pipe.x + PIPE_WIDTH < 50) {
            pipe.passed = true;
            setScore(s => s + 1);
          }
        });

        pipes.current = pipes.current.filter(p => p.x + PIPE_WIDTH > 0);

        if (trashcanX.current !== null) {
          trashcanX.current -= PIPE_SPEED;
          const paperRect = { x: 50, y: paperY.current, w: PAPER_SIZE, h: PAPER_SIZE };
          const trashRect = { x: trashcanX.current, y: canvas.height - 100, w: 80, h: 100 };
          if (paperRect.x < trashRect.x + trashRect.w && paperRect.x + paperRect.w > trashRect.x && paperRect.y + paperRect.h > trashRect.y) {
            setGameState('WIN');
            onWin();
          }
          if (trashcanX.current + 80 < 0) {
            setGameState('GAMEOVER');
            onGameOver(score);
          }
        }
      }
      draw(ctx, canvas);
      frameId.current = requestAnimationFrame(update);
    };

    const draw = (ctx: CanvasRenderingContext2D, canvas: HTMLCanvasElement) => {
      ctx.clearRect(0, 0, canvas.width, canvas.height);
      ctx.fillStyle = '#f3f4f6';
      ctx.fillRect(0, 0, canvas.width, canvas.height);
      
      // Grid lines
      ctx.strokeStyle = '#e5e7eb';
      ctx.lineWidth = 1;
      for (let i = 0; i < canvas.width; i += 40) { ctx.beginPath(); ctx.moveTo(i, 0); ctx.lineTo(i, canvas.height); ctx.stroke(); }
      for (let i = 0; i < canvas.height; i += 40) { ctx.beginPath(); ctx.moveTo(0, i); ctx.lineTo(canvas.width, i); ctx.stroke(); }

      pipes.current.forEach(pipe => {
        ctx.fillStyle = '#4b5563';
        ctx.fillRect(pipe.x, 0, PIPE_WIDTH, pipe.topHeight);
        ctx.fillRect(pipe.x, pipe.topHeight + PIPE_GAP, PIPE_WIDTH, canvas.height);
        ctx.strokeStyle = '#1f2937';
        ctx.strokeRect(pipe.x, 0, PIPE_WIDTH, pipe.topHeight);
        ctx.strokeRect(pipe.x, pipe.topHeight + PIPE_GAP, PIPE_WIDTH, canvas.height);
      });

      if (trashcanX.current !== null) {
        const tx = trashcanX.current;
        const ty = canvas.height - 100;
        ctx.fillStyle = '#9ca3af';
        ctx.beginPath(); ctx.moveTo(tx, ty); ctx.lineTo(tx + 80, ty); ctx.lineTo(tx + 70, ty + 100); ctx.lineTo(tx + 10, ty + 100); ctx.closePath(); ctx.fill();
        ctx.strokeStyle = '#4b5563'; ctx.stroke();
      }

      // Draw Paper
      ctx.save();
      ctx.translate(50 + PAPER_SIZE / 2, paperY.current + PAPER_SIZE / 2);
      ctx.rotate(paperVelocity.current * 0.1);
      ctx.fillStyle = 'white';
      ctx.strokeStyle = '#d1d5db';
      ctx.beginPath(); ctx.moveTo(-PAPER_SIZE/2, -PAPER_SIZE/2); ctx.lineTo(PAPER_SIZE/2, -PAPER_SIZE/3); ctx.lineTo(PAPER_SIZE/3, PAPER_SIZE/2); ctx.lineTo(-PAPER_SIZE/2, PAPER_SIZE/4); ctx.closePath(); ctx.fill(); ctx.stroke();
      ctx.restore();

      // UI Overlays
      if (gameState === 'START') {
        ctx.fillStyle = 'rgba(0,0,0,0.5)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'white'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('PAPER TOSS ESCAPE', canvas.width / 2, canvas.height / 2 - 20);
        ctx.font = '16px sans-serif'; ctx.fillText('Click to Jump', canvas.width / 2, canvas.height / 2 + 20);
      } else if (gameState === 'GAMEOVER') {
        ctx.fillStyle = 'rgba(239, 68, 68, 0.5)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'white'; ctx.font = 'bold 32px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('GAME OVER', canvas.width / 2, canvas.height / 2 - 20);
        ctx.font = '18px sans-serif'; ctx.fillText(`Score: ${score}`, canvas.width / 2, canvas.height / 2 + 20);
      } else if (gameState === 'WIN') {
        ctx.fillStyle = 'rgba(34, 197, 94, 0.5)'; ctx.fillRect(0, 0, canvas.width, canvas.height);
        ctx.fillStyle = 'white'; ctx.font = 'bold 32px sans-serif'; ctx.textAlign = 'center';
        ctx.fillText('YOU MADE IT!', canvas.width / 2, canvas.height / 2 - 20);
      }

      if (gameState === 'PLAYING') {
        ctx.fillStyle = '#1f2937'; ctx.font = 'bold 24px sans-serif'; ctx.textAlign = 'left';
        ctx.fillText(`Score: ${score}`, 20, 40);
      }
    };

    frameId.current = requestAnimationFrame(update);
    return () => cancelAnimationFrame(frameId.current);
  }, [gameState, score]);

  return (
    <div className="relative w-full max-w-md mx-auto aspect-[3/4] bg-white rounded-2xl overflow-hidden shadow-2xl border-4 border-slate-800 cursor-pointer" onClick={jump}>
      <canvas ref={canvasRef} width={400} height={533} className="w-full h-full" />
    </div>
  );
};

// --- MAIN APP COMPONENT ---
export default function App() {
  const [highScore, setHighScore] = useState(0);
  const [showQR, setShowQR] = useState(false);
  const appUrl = window.location.href;

  const handleGameOver = (score: number) => {
    if (score > highScore) setHighScore(score);
  };

  return (
    <div className="min-h-screen bg-[#E4E3E0] text-[#141414] font-sans">
      <header className="border-b border-[#141414] p-6 flex justify-between items-center">
        <div>
          <h1 className="font-serif italic text-2xl tracking-tight">Paper Toss</h1>
          <p className="text-[10px] uppercase tracking-widest opacity-50">The Great Escape</p>
        </div>
        <div className="flex items-center gap-6">
          <div className="text-right">
            <p className="text-[10px] uppercase tracking-widest opacity-50">High Score</p>
            <p className="font-mono text-xl">{highScore}</p>
          </div>
          <button onClick={() => setShowQR(!showQR)} className="p-3 border border-[#141414] rounded-full hover:bg-[#141414] hover:text-[#E4E3E0] transition-colors cursor-pointer">
            <Share2 size={20} />
          </button>
        </div>
      </header>

      <main className="max-w-7xl mx-auto p-6 grid grid-cols-1 lg:grid-cols-12 gap-12 items-start">
        <div className="lg:col-span-7 xl:col-span-8 flex flex-col gap-6">
          <Game onGameOver={handleGameOver} onWin={() => setHighScore(h => Math.max(h, 15))} />
          <div className="grid grid-cols-1 md:grid-cols-3 gap-4">
            <div className="p-4 border border-[#141414] rounded-xl flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-widest opacity-50">Controls</span>
              <span className="text-sm font-medium">Space or Click to Jump</span>
            </div>
            <div className="p-4 border border-[#141414] rounded-xl flex flex-col gap-1">
              <span className="text-[10px] uppercase tracking-widest opacity-50">Goal</span>
              <span className="text-sm font-medium">Score 15 to find the bin</span>
            </div>
          </div>
        </div>

        <div className="lg:col-span-5 xl:col-span-4 flex flex-col gap-8">
          <section className="p-8 bg-[#141414] text-[#E4E3E0] rounded-2xl flex flex-col gap-6">
            <div className="flex items-center gap-3">
              <Smartphone size={24} />
              <h3 className="font-medium text-lg">Play on Mobile</h3>
            </div>
            <div className="bg-white p-4 rounded-xl self-center">
              <QRCodeSVG value={appUrl} size={180} />
            </div>
            <div className="p-3 bg-white/10 rounded-lg font-mono text-xs truncate text-center">
              {appUrl}
            </div>
          </section>
        </div>
      </main>

      <AnimatePresence>
        {showQR && (
          <motion.div initial={{ opacity: 0 }} animate={{ opacity: 1 }} exit={{ opacity: 0 }} className="fixed inset-0 z-50 bg-[#141414]/90 backdrop-blur-sm flex items-center justify-center p-6" onClick={() => setShowQR(false)}>
            <motion.div initial={{ scale: 0.9 }} animate={{ scale: 1 }} exit={{ scale: 0.9 }} className="bg-[#E4E3E0] p-12 rounded-3xl max-w-sm w-full flex flex-col items-center gap-8 text-center" onClick={e => e.stopPropagation()}>
              <h3 className="font-serif italic text-3xl">Scan to Play</h3>
              <div className="bg-white p-6 rounded-2xl shadow-xl">
                <QRCodeSVG value={appUrl} size={240} />
              </div>
              <button onClick={() => setShowQR(false)} className="w-full py-4 bg-[#141414] text-[#E4E3E0] rounded-xl font-medium cursor-pointer">Close</button>
            </motion.div>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
