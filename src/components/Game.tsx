import React, { useEffect, useRef, useState } from 'react';
import { soundManager } from '../services/soundService';
import { Volume2, VolumeX, Sprout, ArrowLeft, ArrowRight, ArrowDown, RotateCw, Play, Trophy } from 'lucide-react';

type PotatoType = 'JAGA' | 'SATSUMA' | 'SATO' | 'NAGA' | 'DIRT';

const POTATO_TYPES: PotatoType[] = ['JAGA', 'SATSUMA', 'SATO', 'NAGA'];

const COLORS: Record<PotatoType, string> = {
  JAGA: '#E8BC7E',    // Softer Brown
  SATSUMA: '#B67CAC', // Soft Purple
  SATO: '#B4937C',    // Warm Brown
  NAGA: '#F3DEAB',    // Creamy Yellow
  DIRT: '#8D7357',    // Earthy Brown
};

const NAMES: Record<PotatoType, string> = {
  JAGA: 'じゃがいも',
  SATSUMA: 'さつまいも',
  SATO: 'さといも',
  NAGA: 'ながいも',
  DIRT: 'つち',
};

const DESCRIPTIONS: Record<PotatoType, string> = {
  JAGA: 'ホクホクでおいしい！いろんな料理に大活躍するよ。',
  SATSUMA: '甘くてしあわせ。焼きいもにすると最高だね。',
  SATO: 'ねっとり、つるり。煮物に入れると味がしみるよ。',
  NAGA: 'シャキシャキ、ネバネバ。とろろにしてもおいしいね。',
  DIRT: 'おじゃまな つち。となりの いもを つなげると きえるよ。',
};

// One silhouette for both the SVG previews and the canvas game pieces.
const NAGA_BODY = 'M18 3 Q14 3 14 8 L12 29 Q11 35 17 37 Q24 39 26 33 L28 10 Q29 4 23 3 Z';

const GRID_COLS = 6;
const GRID_ROWS = 12;
const CELL_SIZE = 40;
const CANVAS_WIDTH = GRID_COLS * CELL_SIZE;
const CANVAS_HEIGHT = GRID_ROWS * CELL_SIZE;

interface Piece {
  x: number;
  y: number;
  rotation: 0 | 1 | 2 | 3; // 0: up, 1: right, 2: down, 3: left
  type1: PotatoType;
  type2: PotatoType;
}

const PotatoIcon: React.FC<{ type: PotatoType; size?: number }> = ({ type, size = 40 }) => {
  const color = COLORS[type];
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className="drop-shadow-sm">
      {/* Body */}
      {type === 'JAGA' && (
        <ellipse cx="20" cy="22" rx="16" ry="14" fill={color} />
      )}
      {type === 'SATSUMA' && (
        <path d="M5,20 Q5,10 20,10 Q35,10 35,20 Q35,30 20,30 Q5,30 5,20" fill={color} transform="rotate(-15 20 20)" />
      )}
      {type === 'SATO' && (
        <circle cx="20" cy="22" r="13" fill={color} />
      )}
      {type === 'NAGA' && (
        <path d={NAGA_BODY} fill={color} />
      )}

      {type === 'NAGA' ? (
        <ellipse cx="18" cy="11" rx="2" ry="6" fill="white" opacity="0.3" transform="rotate(8 18 11)" />
      ) : (
        <ellipse cx="14" cy="15" rx="5" ry="2.5" fill="white" opacity="0.3" transform="rotate(-20 14 15)" />
      )}
      {/* Details/Spots */}
      <g opacity="0.3">
        {type === 'JAGA' && <><circle cx="12" cy="18" r="1" fill="black"/><circle cx="28" cy="26" r="1" fill="black"/></>}
        {type === 'SATO' && <><line x1="12" y1="18" x2="28" y2="18" stroke="white" strokeWidth="1"/><line x1="10" y1="23" x2="30" y2="23" stroke="white" strokeWidth="1"/></>}
        {type === 'NAGA' && <><circle cx="15" cy="15" r="0.8" fill="black"/><circle cx="25" cy="15" r="0.8" fill="black"/><circle cx="20" cy="25" r="0.8" fill="black"/></>}
      </g>

      {type === 'NAGA' && (
        <g fill="none" stroke="#AA885B" strokeWidth="0.7" strokeLinecap="round" opacity="0.6">
          <path d="M14 10 l-3 -1 M27 13 l3 -1 M13 28 l-3 1 M26 30 l3 2" />
          <path d="M19 7 h1 M24 28 h1 M17 32 h1" />
        </g>
      )}
      {/* Keep the face inside the slender nagaimo silhouette. */}
      <g transform={type === 'NAGA' ? 'translate(6 0) scale(0.7 1)' : undefined}>
      {/* Face - The "Cute" part */}
      <circle cx="16" cy="20" r="1.5" fill="#333" />
      <circle cx="24" cy="20" r="1.5" fill="#333" />
      <circle cx="15.6" cy="19.5" r="0.5" fill="white" />
      <circle cx="23.6" cy="19.5" r="0.5" fill="white" />
      <path d="M18,23 Q20,25 22,23" fill="none" stroke="#333" strokeWidth="1" strokeLinecap="round" />
      <circle cx="13" cy="22" r="2" fill="#ff9999" opacity="0.4" />
      <circle cx="27" cy="22" r="2" fill="#ff9999" opacity="0.4" />
      </g>
    </svg>
  );
};

const PotatoPuzzle: React.FC = () => {
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const [gameState, setGameState] = useState<'START' | 'PLAYING' | 'CLEARING' | 'DROPPING' | 'GAMEOVER'>('START');
  const [score, setScore] = useState(0);
  const [highScore, setHighScore] = useState(0);
  const [isMuted, setIsMuted] = useState(false);
  const [nextPiece, setNextPiece] = useState<{ type1: PotatoType; type2: PotatoType }>(generateRandomPiece());

  const gridRef = useRef<(PotatoType | null)[][]>(
    Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(null))
  );
  
  const currentPieceRef = useRef<Piece | null>(null);
  const frameCountRef = useRef(0);
  const totalFramesRef = useRef(0);
  const dirtFramesRef = useRef(0);
  const dropIntervalRef = useRef(60); // Frames per drop
  const comboRef = useRef(0);

  const DIRT_INTERVAL = 1800; // 30 seconds at 60fps

  function generateRandomPiece() {
    return {
      type1: POTATO_TYPES[Math.floor(Math.random() * POTATO_TYPES.length)],
      type2: POTATO_TYPES[Math.floor(Math.random() * POTATO_TYPES.length)],
    };
  }

  const initGame = () => {
    gridRef.current = Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(null));
    setScore(0);
    frameCountRef.current = 0;
    comboRef.current = 0;
    dropIntervalRef.current = 60;
    totalFramesRef.current = 0;
    dirtFramesRef.current = 0;
    spawnPiece();
  };

  const spawnPiece = () => {
    const p = {
      x: 2,
      y: 1,
      rotation: 0 as const,
      type1: nextPiece.type1,
      type2: nextPiece.type2,
    };

    // Check for game over
    if (gridRef.current[0][2] || gridRef.current[1][2]) {
      setGameState('GAMEOVER');
      return;
    }

    currentPieceRef.current = p;
    setNextPiece(generateRandomPiece());
    setGameState('PLAYING');
  };

  const addDirtRow = () => {
    // Check if top row has any blocks (Game Over if we shift up)
    if (gridRef.current[0].some(cell => cell !== null)) {
      setGameState('GAMEOVER');
      return;
    }

    // Shift everything up
    for (let y = 0; y < GRID_ROWS - 1; y++) {
      gridRef.current[y] = [...gridRef.current[y + 1]];
    }

    // Add new dirt row at bottom with one gap
    const gapIndex = Math.floor(Math.random() * GRID_COLS);
    gridRef.current[GRID_ROWS - 1] = Array(GRID_COLS).fill('DIRT');
    gridRef.current[GRID_ROWS - 1][gapIndex] = null;

    // If current piece exists, shift it up too if possible, or just let it be
    if (currentPieceRef.current) {
      currentPieceRef.current.y--;
      if (currentPieceRef.current.y < 0) {
        // If piece is pushed out, it's game over or we just lock it
        setGameState('GAMEOVER');
      }
    }
    
    soundManager.playLock(); // Reuse lock sound for dirt rising
  };

  const getPiecePositions = (p: Piece) => {
    const pos1 = { x: p.x, y: p.y };
    let pos2 = { x: p.x, y: p.y - 1 };

    if (p.rotation === 1) pos2 = { x: p.x + 1, y: p.y };
    else if (p.rotation === 2) pos2 = { x: p.x, y: p.y + 1 };
    else if (p.rotation === 3) pos2 = { x: p.x - 1, y: p.y };

    return [pos1, pos2];
  };

  const isValidMove = (p: Piece) => {
    const positions = getPiecePositions(p);
    return positions.every(pos => 
      pos.x >= 0 && pos.x < GRID_COLS && 
      pos.y >= 0 && pos.y < GRID_ROWS && 
      !gridRef.current[pos.y][pos.x]
    );
  };

  const moveLeft = () => {
    if (!currentPieceRef.current || gameState !== 'PLAYING') return;
    const next = { ...currentPieceRef.current, x: currentPieceRef.current.x - 1 };
    if (isValidMove(next)) {
      currentPieceRef.current = next;
      soundManager.playMove();
    }
  };

  const moveRight = () => {
    if (!currentPieceRef.current || gameState !== 'PLAYING') return;
    const next = { ...currentPieceRef.current, x: currentPieceRef.current.x + 1 };
    if (isValidMove(next)) {
      currentPieceRef.current = next;
      soundManager.playMove();
    }
  };

  const rotate = () => {
    if (!currentPieceRef.current || gameState !== 'PLAYING') return;
    const next = { ...currentPieceRef.current, rotation: ((currentPieceRef.current.rotation + 1) % 4) as Piece['rotation'] };
    if (isValidMove(next)) {
      currentPieceRef.current = next;
      soundManager.playRotate();
    } else {
      // Wall kick attempt
      const kicks = [ {dx: -1, dy: 0}, {dx: 1, dy: 0}, {dx: 0, dy: 1} ];
      for (const kick of kicks) {
        const kicked = { ...next, x: next.x + kick.dx, y: next.y + kick.dy };
        if (isValidMove(kicked)) {
          currentPieceRef.current = kicked;
          soundManager.playRotate();
          break;
        }
      }
    }
  };

  const drop = () => {
    if (!currentPieceRef.current || gameState !== 'PLAYING') return;
    const next = { ...currentPieceRef.current, y: currentPieceRef.current.y + 1 };
    if (isValidMove(next)) {
      currentPieceRef.current = next;
    } else {
      lockPiece();
    }
  };

  const lockPiece = () => {
    if (!currentPieceRef.current) return;
    const positions = getPiecePositions(currentPieceRef.current);
    const types = [currentPieceRef.current.type1, currentPieceRef.current.type2];
    
    positions.forEach((pos, i) => {
      if (pos.y >= 0) {
        gridRef.current[pos.y][pos.x] = types[i];
      }
    });

    currentPieceRef.current = null;
    comboRef.current = 0;
    soundManager.playLock();
    setGameState('DROPPING');
  };

  const applyGravity = () => {
    let changed = false;
    for (let x = 0; x < GRID_COLS; x++) {
      for (let y = GRID_ROWS - 2; y >= 0; y--) {
        if (gridRef.current[y][x] && !gridRef.current[y + 1][x]) {
          let targetY = y + 1;
          while (targetY + 1 < GRID_ROWS && !gridRef.current[targetY + 1][x]) {
            targetY++;
          }
          gridRef.current[targetY][x] = gridRef.current[y][x];
          gridRef.current[y][x] = null;
          changed = true;
        }
      }
    }
    return changed;
  };

  const findMatches = () => {
    const visited = Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(false));
    const toClear: { x: number; y: number }[] = [];

    for (let y = 0; y < GRID_ROWS; y++) {
      for (let x = 0; x < GRID_COLS; x++) {
        const type = gridRef.current[y][x];
        if (type && type !== 'DIRT' && !visited[y][x]) {
          const group: { x: number; y: number }[] = [];
          const queue = [{ x, y }];
          visited[y][x] = true;

          while (queue.length > 0) {
            const curr = queue.shift()!;
            group.push(curr);

            const neighbors = [
              { x: curr.x + 1, y: curr.y },
              { x: curr.x - 1, y: curr.y },
              { x: curr.x, y: curr.y + 1 },
              { x: curr.x, y: curr.y - 1 },
            ];

            neighbors.forEach(n => {
              if (
                n.x >= 0 && n.x < GRID_COLS && 
                n.y >= 0 && n.y < GRID_ROWS && 
                !visited[n.y][n.x] && 
                gridRef.current[n.y][n.x] === type
              ) {
                visited[n.y][n.x] = true;
                queue.push(n);
              }
            });
          }

          if (group.length >= 4) {
            toClear.push(...group);
            // Check for adjacent DIRT blocks to clear them too
            group.forEach(p => {
              const neighbors = [
                { x: p.x + 1, y: p.y },
                { x: p.x - 1, y: p.y },
                { x: p.x, y: p.y + 1 },
                { x: p.x, y: p.y - 1 },
              ];
              neighbors.forEach(n => {
                if (
                  n.x >= 0 && n.x < GRID_COLS && 
                  n.y >= 0 && n.y < GRID_ROWS && 
                  gridRef.current[n.y][n.x] === 'DIRT'
                ) {
                  if (!toClear.some(c => c.x === n.x && c.y === n.y)) {
                    toClear.push(n);
                  }
                }
              });
            });
          }
        }
      }
    }
    return toClear;
  };

  useEffect(() => {
    const handleKeyDown = (e: KeyboardEvent) => {
      if (gameState === 'START' || gameState === 'GAMEOVER') return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (gameState !== 'PLAYING') return;
      if (e.code === 'ArrowLeft') moveLeft();
      if (e.code === 'ArrowRight') moveRight();
      if (e.code === 'ArrowDown') drop();
      if (e.code === 'Space' || e.code === 'ArrowUp') rotate();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState]);

  useEffect(() => {
    const canvas = canvasRef.current;
    if (!canvas) return;
    const ctx = canvas.getContext('2d');
    if (!ctx) return;
    // Draw in logical cells while keeping the illustration crisp on Retina screens.
    const pixelRatio = Math.min(window.devicePixelRatio || 1, 3);
    canvas.width = CANVAS_WIDTH * pixelRatio;
    canvas.height = CANVAS_HEIGHT * pixelRatio;
    ctx.setTransform(pixelRatio, 0, 0, pixelRatio, 0, 0);

    let animationFrameId: number;

    const drawPotato = (ctx: CanvasRenderingContext2D, x: number, y: number, type: PotatoType) => {
      const px = x * CELL_SIZE;
      const py = y * CELL_SIZE;
      const color = COLORS[type];
      
      ctx.save();
      ctx.translate(px, py);
      
      // Base shape
      const shade = ctx.createLinearGradient(0, 7, 0, 37);
      shade.addColorStop(0, color);
      shade.addColorStop(1, { JAGA: '#CD985B', SATSUMA: '#95638F', SATO: '#937059', NAGA: '#DDC48C', DIRT: '#70583F' }[type]);
      ctx.fillStyle = shade;
      ctx.shadowColor = 'rgba(91, 65, 44, 0.18)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 2;
      const body = new Path2D();
      if (type === 'JAGA') {
        body.ellipse(20, 22, 16, 14, 0, 0, Math.PI * 2);
      } else if (type === 'SATSUMA') {
        body.ellipse(20, 20, 18, 11, -Math.PI / 12, 0, Math.PI * 2);
      } else if (type === 'SATO') {
        body.arc(20, 22, 13, 0, Math.PI * 2);
      } else if (type === 'NAGA') {
        body.addPath(new Path2D(NAGA_BODY));
      } else if (type === 'DIRT') {
        // Dirt block looks like a cracked square
        body.roundRect(4, 4, 32, 32, 4);
      }
      ctx.fill(body);
      ctx.shadowColor = 'transparent';
      ctx.lineWidth = 0.8;
      ctx.strokeStyle = 'rgba(95, 64, 42, 0.16)';
      ctx.stroke(body);
      ctx.save();
      ctx.clip(body);
      ctx.fillStyle = 'rgba(255, 255, 255, 0.32)';
      ctx.beginPath();
      if (type === 'NAGA') ctx.ellipse(18, 11, 2, 6, 0.14, 0, Math.PI * 2);
      else ctx.ellipse(14, 14, 6, 2.8, -0.4, 0, Math.PI * 2);
      ctx.fill();
      ctx.restore();

      if (type === 'DIRT') {
        // Add some texture to dirt
        ctx.strokeStyle = 'rgba(0,0,0,0.3)';
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(10, 10); ctx.lineTo(15, 15);
        ctx.moveTo(30, 10); ctx.lineTo(25, 15);
        ctx.moveTo(10, 30); ctx.lineTo(20, 25);
        ctx.stroke();
        ctx.restore();
        return;
      }

      // Details
      ctx.fillStyle = 'rgba(0,0,0,0.15)';
      if (type === 'JAGA') {
        ctx.beginPath(); ctx.arc(12, 18, 1, 0, Math.PI*2); ctx.fill();
        ctx.beginPath(); ctx.arc(28, 26, 1, 0, Math.PI*2); ctx.fill();
      } else if (type === 'SATO') {
        ctx.strokeStyle = 'rgba(255,255,255,0.15)';
        ctx.lineWidth = 1;
        for(let i=0; i<2; i++) {
          ctx.beginPath();
          ctx.moveTo(12, 18 + i*5);
          ctx.lineTo(28, 18 + i*5);
          ctx.stroke();
        }
      } else if (type === 'NAGA') {
        ctx.strokeStyle = 'rgba(140, 103, 61, 0.6)';
        ctx.lineWidth = 0.7;
        ctx.lineCap = 'round';
        ctx.stroke(new Path2D('M14 10 l-3 -1 M27 13 l3 -1 M13 28 l-3 1 M26 30 l3 2 M19 7 h1 M24 28 h1 M17 32 h1'));
      }

      ctx.save();
      if (type === 'NAGA') {
        ctx.translate(6, 0);
        ctx.scale(0.7, 1);
      }
      // Cute Face
      ctx.fillStyle = '#594535';
      // Eyes
      ctx.beginPath(); ctx.arc(16, 20, 1.5, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(24, 20, 1.5, 0, Math.PI*2); ctx.fill();
      ctx.fillStyle = 'rgba(255,255,255,0.9)';
      ctx.beginPath(); ctx.arc(15.6, 19.5, 0.5, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(23.6, 19.5, 0.5, 0, Math.PI*2); ctx.fill();
      // Mouth
      ctx.strokeStyle = '#333';
      ctx.lineWidth = 1;
      ctx.lineCap = 'round';
      ctx.beginPath();
      ctx.arc(20, 21, 3, 0.2, Math.PI - 0.2);
      ctx.stroke();
      // Blush
      ctx.fillStyle = 'rgba(255, 153, 153, 0.4)';
      ctx.beginPath(); ctx.arc(13, 22, 2, 0, Math.PI*2); ctx.fill();
      ctx.beginPath(); ctx.arc(27, 22, 2, 0, Math.PI*2); ctx.fill();
      ctx.restore();
      ctx.restore();
    };

    const update = (elapsedFrames: number) => {
      if (gameState === 'PLAYING') {
        totalFramesRef.current += elapsedFrames;
        dirtFramesRef.current += elapsedFrames;

        // Add dirt row every DIRT_INTERVAL
        if (dirtFramesRef.current >= DIRT_INTERVAL) {
          addDirtRow();
          dirtFramesRef.current = 0;
        }

        // Increase difficulty over time/score
        // Every 500 points, decrease interval by 5 frames (min 10)
        // Also every 30 seconds (1800 frames), decrease interval by 5 frames
        const scoreBonus = Math.floor(score / 500) * 5;
        const timeBonus = Math.floor(totalFramesRef.current / 1800) * 5;
        const newInterval = Math.max(10, 60 - scoreBonus - timeBonus);
        dropIntervalRef.current = newInterval;

        frameCountRef.current += elapsedFrames;
        if (frameCountRef.current >= dropIntervalRef.current) {
          drop();
          frameCountRef.current -= dropIntervalRef.current;
        }
      } else if (gameState === 'DROPPING') {
        const changed = applyGravity();
        if (!changed) {
          setGameState('CLEARING');
        }
      } else if (gameState === 'CLEARING') {
        const matches = findMatches();
        if (matches.length > 0) {
          comboRef.current++;
          soundManager.playClear(comboRef.current);
          setScore(prev => prev + matches.length * 10 * comboRef.current);
          matches.forEach(m => {
            gridRef.current[m.y][m.x] = null;
          });
          setGameState('DROPPING');
        } else {
          spawnPiece();
        }
      }
    };

    const draw = () => {
      ctx.clearRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);

      // A quiet linen-colored field keeps the characters easy to distinguish.
      const field = ctx.createLinearGradient(0, 0, 0, CANVAS_HEIGHT);
      field.addColorStop(0, '#FBF6E9');
      field.addColorStop(1, '#F1ECD9');
      ctx.fillStyle = field;
      ctx.fillRect(0, 0, CANVAS_WIDTH, CANVAS_HEIGHT);
      for (let y = 0; y < GRID_ROWS; y++) {
        for (let x = 0; x < GRID_COLS; x++) {
          if ((x + y) % 2 === 0) {
            ctx.fillStyle = 'rgba(174, 154, 114, 0.045)';
            ctx.fillRect(x * CELL_SIZE, y * CELL_SIZE, CELL_SIZE, CELL_SIZE);
          }
          ctx.fillStyle = 'rgba(146, 128, 93, 0.18)';
          ctx.beginPath();
          ctx.arc(x * CELL_SIZE, y * CELL_SIZE, 1, 0, Math.PI * 2);
          ctx.fill();
        }
      }

      // Draw locked pieces
      for (let y = 0; y < GRID_ROWS; y++) {
        for (let x = 0; x < GRID_COLS; x++) {
          const type = gridRef.current[y][x];
          if (type) drawPotato(ctx, x, y, type);
        }
      }

      // Draw current piece
      if (currentPieceRef.current && gameState === 'PLAYING') {
        const p = currentPieceRef.current;
        const positions = getPiecePositions(p);
        drawPotato(ctx, positions[0].x, positions[0].y, p.type1);
        drawPotato(ctx, positions[1].x, positions[1].y, p.type2);
      }
    };

    let previousTime: number | null = null;
    const loop = (time: number) => {
      // Normalize to 60 Hz and avoid a sudden jump after a background-tab pause.
      const elapsedFrames = previousTime === null ? 0 : Math.min(time - previousTime, 100) / (1000 / 60);
      previousTime = time;
      update(elapsedFrames);
      draw();
      animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [gameState, score]);

  useEffect(() => {
    if (score > highScore) setHighScore(score);
  }, [score, highScore]);

  useEffect(() => {
    soundManager.setMute(isMuted);
  }, [isMuted]);

  useEffect(() => {
    if (gameState === 'PLAYING') {
      soundManager.startBGM();
    } else if (gameState === 'GAMEOVER') {
      soundManager.playGameOver();
      soundManager.stopBGM();
    } else if (gameState === 'START') {
      soundManager.stopBGM();
    }
  }, [gameState]);

  useEffect(() => () => soundManager.stopBGM(), []);

  const toggleMute = () => {
    setIsMuted(prev => !prev);
  };

  const handleStart = () => {
    soundManager.playStart();
    initGame();
    setGameState('PLAYING');
  };

  return (
    <div className="game-shell flex flex-col items-center bg-[#fff9f0] font-sans relative">
      <div className="garden-glow garden-glow-pink" aria-hidden="true" />
      <div className="garden-glow garden-glow-green" aria-hidden="true" />

      <div className="game-stage relative z-10">
        
        {/* Header Info - Always visible */}
        <header className="game-header">
          <div className="game-brand"><span><Sprout size={15} aria-hidden="true" /> いもいも</span><span>つなげて、ほっこり。</span></div>
          <div className="game-stats">
          <div className="stat-card">
            <span className="stat-label">つぎ</span>
            <div className="flex gap-1">
              <PotatoIcon type={nextPiece.type2} size={24} />
              <PotatoIcon type={nextPiece.type1} size={24} />
            </div>
          </div>

          {/* Sound Toggle Button */}
          <button
            onClick={toggleMute}
            className="sound-button"
            aria-label={isMuted ? "Unmute" : "Mute"}
          >
            {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
          </button>

          <div className="stat-card">
            <span className="stat-label">とくてん</span>
            <span key={score} className="score-value">{score}</span>
          </div>
          </div>
        </header>

        {/* Main Game Board */}
        <div className="game-board relative">
          <canvas
            ref={canvasRef}
            width={CANVAS_WIDTH}
            height={CANVAS_HEIGHT}
            className="game-canvas"
          />
          
          {gameState === 'START' && (
            <div className="game-overlay start-overlay">
              <span className="welcome-kicker"><Sprout size={14} aria-hidden="true" /> おいもの ちいさな世界</span>
              <div className="welcome-potatoes" aria-hidden="true">
                <PotatoIcon type="SATSUMA" size={64} />
                <PotatoIcon type="JAGA" size={88} />
                <PotatoIcon type="SATO" size={56} />
              </div>
              <h1 className="welcome-title">いもいも</h1>
              <p className="welcome-copy">ころころ、つなげて。<br />4つそろうと、うれしいね。</p>
              <button onClick={handleStart} className="start-button">
                <Play size={16} fill="currentColor" aria-hidden="true" /> スタート！
              </button>
              <span className="welcome-footnote">のんびり、ひとやすみ。</span>
            </div>
          )}

          {gameState === 'GAMEOVER' && (
            <div className="game-overlay finish-overlay">
              <Trophy size={28} className="finish-trophy" aria-hidden="true" />
              <h2 className="finish-title">おしまい！</h2>
              <p className="finish-label">こんかいの しゅうかく</p>
              <p className="finish-score">{score}<span>てん</span></p>
              <button onClick={handleStart} className="start-button">もういっかい！</button>
            </div>
          )}
        </div>
        {/* Keep the control row reserved during clearing and on the start screen. */}
        <div className="game-controls" role="group" aria-label="ゲームのそうさ">
          {[
            { label: 'ひだり', icon: ArrowLeft, action: moveLeft },
            { label: 'まわす', icon: RotateCw, action: rotate },
            { label: 'おとす', icon: ArrowDown, action: drop },
            { label: 'みぎ', icon: ArrowRight, action: moveRight },
          ].map(({ label, icon: Icon, action }) => (
            <button
              key={label}
              type="button"
              aria-label={label}
              onClick={action}
              disabled={gameState !== 'PLAYING'}
              className={`game-control ${label === 'まわす' ? 'game-control-rotate' : ''}`}
            >
              <Icon size={26} strokeWidth={2} aria-hidden="true" />
              <span aria-hidden="true" className="text-[10px] font-bold text-stone-500">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="game-details mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl px-2">
        {/* Encyclopedia - Always visible at bottom */}
        <div className="bg-white/80 backdrop-blur p-4 rounded-[2rem] shadow-lg border-2 border-pink-50">
          <div className="flex justify-between items-center mb-3">
            <h3 className="text-xs font-black text-[#9a715e] uppercase tracking-widest">いも ずかん</h3>
            <div className="text-right">
              <span className="text-[10px] font-black text-[#9a715e] uppercase tracking-widest block">さいこう とくてん</span>
              <span className="text-sm font-black text-stone-400">{highScore}</span>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {POTATO_TYPES.map(type => (
              <div key={type} className="flex items-center gap-3 bg-stone-50/50 rounded-xl p-2 border border-pink-50">
                <div className="flex-shrink-0">
                  <PotatoIcon type={type} size={32} />
                </div>
                <div className="flex flex-col">
                  <span className="text-sm font-black text-stone-700">{NAMES[type]}</span>
                  <span className="text-xs leading-snug text-stone-500 font-medium">{DESCRIPTIONS[type]}</span>
                </div>
              </div>
            ))}
          </div>
        </div>

        <div className="flex flex-col gap-4">
          <div className="bg-white p-4 rounded-xl shadow-sm border border-stone-200">
            <span className="block text-xs uppercase tracking-widest text-stone-400 font-bold mb-1">そうさ</span>
            <div className="text-stone-700 text-sm space-y-1">
              <p>← → : うごかす</p>
              <p>↓ : はやく おとす</p>
              <p>↑ / スペース : まわす</p>
            </div>
          </div>
          <div className="bg-white p-4 rounded-xl shadow-sm border border-stone-200">
            <span className="block text-xs uppercase tracking-widest text-stone-400 font-bold mb-1">ルール</span>
            <p className="text-stone-700 text-sm">おなじ いもを 4つ つなげて けそう！</p>
          </div>
        </div>
      </div>
    </div>
  );
};

export default PotatoPuzzle;
