import React, { useEffect, useLayoutEffect, useRef, useState } from 'react';
import { soundManager } from '../services/soundService';
import { RANKS, getRank, type Rank } from '../game/ranks';
import { raiseSoilRow, settleGrid } from '../game/board';
import { getDropIntervalFrames, INITIAL_DROP_INTERVAL } from '../game/speed';
import { loadHighScore, saveHighScore, loadMuted, saveMuted } from '../game/preferences';
import { Volume2, VolumeX, Sprout, Sparkles, ArrowLeft, ArrowRight, ArrowDown, RotateCw, Play, Pause, Trophy, House, ChevronDown } from 'lucide-react';

type PotatoType = 'JAGA' | 'SATSUMA' | 'SATO' | 'NAGA' | 'DIRT';

const POTATO_TYPES: PotatoType[] = ['JAGA', 'SATSUMA', 'SATO', 'NAGA'];

const COLORS: Record<PotatoType, string> = {
  JAGA: '#E8BC7E',    // Softer Brown
  SATSUMA: '#B96581', // Red-purple sweet potato skin
  SATO: '#AC8162',    // Earthy taro skin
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

// Share silhouettes and skin markings across the board, next pieces, and encyclopedia.
const POTATO_BODIES: Record<PotatoType, string> = {
  JAGA: 'M7 12 C9 7 14 6 19 7 C24 4 31 7 33 12 C37 17 36 23 33 27 C31 34 24 36 19 34 C12 37 6 32 5 27 C1 22 3 16 7 12 Z',
  SATSUMA: 'M4 29 C3 24 8 16 15 12 C22 8 30 8 34 9 Q33 12 35 14 C36 19 29 27 22 30 C15 33 9 31 5 33 Q6 31 4 29 Z',
  SATO: 'M18 4 Q20 2 22 5 L25 10 C29 14 34 20 33 26 C32 33 26 36 20 36 C12 36 6 31 7 24 C8 17 14 11 18 4 Z',
  NAGA: 'M18 3 Q14 3 14 8 L12 29 Q11 35 17 37 Q24 39 26 33 L28 10 Q29 4 23 3 Z',
  DIRT: 'M8 4 H32 Q36 4 36 8 V32 Q36 36 32 36 H8 Q4 36 4 32 V8 Q4 4 8 4 Z',
};

const POTATO_MARKINGS: Record<PotatoType, { path: string; color: string; width: number }> = {
  JAGA: { path: 'M10 13 q-2 0 -1 2 M27 11 q2 0 1 2 M9 26 q-2 1 0 2 M27 29 q2 0 1 2 M19 9 l1 0', color: '#A37743', width: 1.1 },
  SATSUMA: { path: 'M10 22 q0 -4 4 -7 M26 12 l3 -1 M27 25 l-3 2 M8 29 l2 -2', color: '#823C59', width: 0.8 },
  SATO: { path: 'M16 9 q4 2 8 0 M13 13 q7 3 13 0 M10 28 q10 5 21 0 M13 32 q7 3 14 0', color: '#E2C4A1', width: 1.1 },
  NAGA: { path: 'M14 10 l-3 -1 M27 13 l3 -1 M13 28 l-3 1 M26 30 l3 2 M19 7 h1 M24 28 h1 M17 32 h1', color: '#AA885B', width: 0.7 },
  DIRT: { path: 'M10 10 l5 5 M30 10 l-5 5 M10 30 l10 -5', color: '#5F4834', width: 2 },
};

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

interface HarvestNotice {
  id: number;
  chain: number;
  points: number;
}

const PotatoIcon: React.FC<{ type: PotatoType; size?: number }> = ({ type, size = 40 }) => {
  const color = COLORS[type];
  return (
    <svg width={size} height={size} viewBox="0 0 40 40" className="drop-shadow-sm">
      <path d={POTATO_BODIES[type]} fill={color} />

      {type === 'NAGA' ? (
        <ellipse cx="18" cy="11" rx="2" ry="6" fill="white" opacity="0.3" transform="rotate(8 18 11)" />
      ) : (
        <ellipse cx="14" cy="15" rx="5" ry="2.5" fill="white" opacity="0.3" transform="rotate(-20 14 15)" />
      )}
      <path
        d={POTATO_MARKINGS[type].path}
        fill="none"
        stroke={POTATO_MARKINGS[type].color}
        strokeWidth={POTATO_MARKINGS[type].width}
        strokeLinecap="round"
        opacity="0.65"
      />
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
  const pauseButtonRef = useRef<HTMLButtonElement>(null);
  const startButtonRef = useRef<HTMLButtonElement>(null);
  const scrollToGameRef = useRef(false);
  const [isPaused, setIsPaused] = useState(false);
  const [gameState, setGameState] = useState<'START' | 'PLAYING' | 'CLEARING' | 'DROPPING' | 'GAMEOVER'>('START');
  const [score, setScore] = useState(0);
  const [harvestNotice, setHarvestNotice] = useState<HarvestNotice | null>(null);
  const rank = getRank(score);
  const previousRankRef = useRef(rank.minScore);
  const [promotion, setPromotion] = useState<Rank | null>(null);
  const [highScore, setHighScore] = useState(() => loadHighScore());
  const [isMuted, setIsMuted] = useState(() => loadMuted());
  const promotionText = promotion && !isPaused && gameState !== 'START' && gameState !== 'GAMEOVER'
    ? `${promotion.name}になったよ！`
    : null;
  const [nextPiece, setNextPiece] = useState<{ type1: PotatoType; type2: PotatoType }>(generateRandomPiece());

  const gridRef = useRef<(PotatoType | null)[][]>(
    Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(null))
  );
  
  const currentPieceRef = useRef<Piece | null>(null);
  const frameCountRef = useRef(0);
  const totalFramesRef = useRef(0);
  const dirtFramesRef = useRef(0);
  const dropIntervalRef = useRef(INITIAL_DROP_INTERVAL); // Frames per drop
  const comboRef = useRef(0);
  const harvestIdRef = useRef(0);
  const harvestNoticeFramesRef = useRef(0);
  const clearHoldFramesRef = useRef(0);

  const DIRT_INTERVAL = 1200; // 20 seconds at 60fps

  function generateRandomPiece() {
    return {
      type1: POTATO_TYPES[Math.floor(Math.random() * POTATO_TYPES.length)],
      type2: POTATO_TYPES[Math.floor(Math.random() * POTATO_TYPES.length)],
    };
  }

  const resetGame = () => {
    setHarvestNotice(null);
    harvestNoticeFramesRef.current = 0;
    clearHoldFramesRef.current = 0;
    setPromotion(null);
    previousRankRef.current = 0;
    currentPieceRef.current = null;
    gridRef.current = Array.from({ length: GRID_ROWS }, () => Array(GRID_COLS).fill(null));
    setScore(0);
    frameCountRef.current = 0;
    comboRef.current = 0;
    dropIntervalRef.current = INITIAL_DROP_INTERVAL;
    totalFramesRef.current = 0;
    dirtFramesRef.current = 0;
  };

  const initGame = () => {
    resetGame();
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

  const addDirtRow = (): boolean => {
    const gapIndex = Math.floor(Math.random() * GRID_COLS);
    if (!raiseSoilRow(gridRef.current, 'DIRT', gapIndex)) {
      setGameState('GAMEOVER');
      return false;
    }

    // Keep falling on schedule. Lift the active pair only if the raised stack hits it.
    const piece = currentPieceRef.current;
    if (piece && !isValidMove(piece)) {
      const lifted = { ...piece, y: piece.y - 1 };
      if (!isValidMove(lifted)) {
        setGameState('GAMEOVER');
        return false;
      }
      currentPieceRef.current = lifted;
    }
    soundManager.playLock();
    return true;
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
    if (!currentPieceRef.current || gameState !== 'PLAYING' || isPaused) return;
    const next = { ...currentPieceRef.current, x: currentPieceRef.current.x - 1 };
    if (isValidMove(next)) {
      currentPieceRef.current = next;
      soundManager.playMove();
    }
  };

  const moveRight = () => {
    if (!currentPieceRef.current || gameState !== 'PLAYING' || isPaused) return;
    const next = { ...currentPieceRef.current, x: currentPieceRef.current.x + 1 };
    if (isValidMove(next)) {
      currentPieceRef.current = next;
      soundManager.playMove();
    }
  };

  const rotate = () => {
    if (!currentPieceRef.current || gameState !== 'PLAYING' || isPaused) return;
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
    if (!currentPieceRef.current || gameState !== 'PLAYING' || isPaused) return;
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

  const applyGravity = () => settleGrid(gridRef.current);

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
      if (e.code === 'Escape' || e.code === 'KeyP') {
        e.preventDefault();
        if (!e.repeat) setIsPaused(paused => !paused);
        return;
      }
      // Space should still activate focused pause/resume and sound buttons.
      if (e.code === 'Space' && e.target instanceof HTMLButtonElement) return;
      if (['ArrowLeft', 'ArrowRight', 'ArrowDown', 'ArrowUp', 'Space'].includes(e.code)) {
        e.preventDefault();
      }
      if (gameState !== 'PLAYING' || isPaused) return;
      if (e.code === 'ArrowLeft') moveLeft();
      if (e.code === 'ArrowRight') moveRight();
      if (e.code === 'ArrowDown') drop();
      if (e.code === 'Space' || e.code === 'ArrowUp') rotate();
    };

    window.addEventListener('keydown', handleKeyDown);
    return () => window.removeEventListener('keydown', handleKeyDown);
  }, [gameState, isPaused]);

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
      shade.addColorStop(1, { JAGA: '#CD985B', SATSUMA: '#91465F', SATO: '#886046', NAGA: '#DDC48C', DIRT: '#70583F' }[type]);
      ctx.fillStyle = shade;
      ctx.shadowColor = 'rgba(91, 65, 44, 0.18)';
      ctx.shadowBlur = 3;
      ctx.shadowOffsetY = 2;
      const body = new Path2D(POTATO_BODIES[type]);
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

      const markings = POTATO_MARKINGS[type];
      ctx.strokeStyle = markings.color;
      ctx.lineWidth = markings.width;
      ctx.lineCap = 'round';
      ctx.save();
      ctx.globalAlpha *= 0.65;
      ctx.stroke(new Path2D(markings.path));
      ctx.restore();

      if (type === 'DIRT') {
        ctx.restore();
        return;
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
      if (isPaused) return;
      if (harvestNoticeFramesRef.current > 0) {
        harvestNoticeFramesRef.current = Math.max(0, harvestNoticeFramesRef.current - elapsedFrames);
        if (harvestNoticeFramesRef.current === 0) setHarvestNotice(null);
      }
      // Give each harvest its own beat so successive chains can be seen and heard.
      // These frames do not count toward falling speed or the next soil row.
      if (clearHoldFramesRef.current > 0) {
        clearHoldFramesRef.current = Math.max(0, clearHoldFramesRef.current - elapsedFrames);
        return;
      }
      if (gameState === 'PLAYING') {
        totalFramesRef.current += elapsedFrames;
        dirtFramesRef.current += elapsedFrames;

        // Add dirt row every DIRT_INTERVAL
        if (dirtFramesRef.current >= DIRT_INTERVAL) {
          if (!addDirtRow()) return;
          dirtFramesRef.current -= DIRT_INTERVAL;
        }

        dropIntervalRef.current = getDropIntervalFrames(totalFramesRef.current);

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
          const points = matches.length * 10 * comboRef.current;
          setScore(prev => prev + points);
          setHarvestNotice({ id: ++harvestIdRef.current, chain: comboRef.current, points });
          harvestNoticeFramesRef.current = 96;
          clearHoldFramesRef.current = 24;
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
      if (!isPaused) animationFrameId = requestAnimationFrame(loop);
    };

    animationFrameId = requestAnimationFrame(loop);
    return () => cancelAnimationFrame(animationFrameId);
  }, [gameState, score, isPaused]);

  useEffect(() => {
    if (rank.minScore > previousRankRef.current) setPromotion(rank);
    else if (rank.minScore < previousRankRef.current) setPromotion(null);
    previousRankRef.current = rank.minScore;
  }, [rank]);

  useEffect(() => {
    if (!promotion || isPaused) return;
    const timeout = window.setTimeout(() => setPromotion(null), 2400);
    return () => window.clearTimeout(timeout);
  }, [promotion, isPaused]);

  useEffect(() => {
    if (score > highScore) setHighScore(score);
  }, [score, highScore]);

  useEffect(() => {
    saveHighScore(highScore);
  }, [highScore]);

  useEffect(() => {
    soundManager.setMute(isMuted);
    saveMuted(isMuted);
  }, [isMuted]);

  useEffect(() => {
    if (gameState === 'START' || gameState === 'GAMEOVER') return;
    const pauseForInterruption = () => {
      // Stop music synchronously before the browser suspends this page.
      soundManager.stopBGM();
      setIsPaused(true);
    };
    const onVisibilityChange = () => {
      if (document.visibilityState === 'hidden') pauseForInterruption();
    };
    const onPageShow = (event: PageTransitionEvent) => {
      if (event.persisted) pauseForInterruption();
    };
    document.addEventListener('visibilitychange', onVisibilityChange);
    window.addEventListener('blur', pauseForInterruption);
    window.addEventListener('pagehide', pauseForInterruption);
    window.addEventListener('pageshow', onPageShow);
    return () => {
      document.removeEventListener('visibilitychange', onVisibilityChange);
      window.removeEventListener('blur', pauseForInterruption);
      window.removeEventListener('pagehide', pauseForInterruption);
      window.removeEventListener('pageshow', onPageShow);
    };
  }, [gameState]);

  useLayoutEffect(() => {
    if (gameState === 'PLAYING' && scrollToGameRef.current) {
      window.scrollTo({ top: 0, left: 0, behavior: 'auto' });
      scrollToGameRef.current = false;
    }
  }, [gameState]);

  useEffect(() => {
    if (gameState === 'GAMEOVER') {
      soundManager.stopBGM();
      soundManager.playGameOver();
    } else if (isPaused || gameState === 'START') {
      soundManager.stopBGM();
    } else {
      soundManager.startBGM();
    }
  }, [gameState, isPaused]);

  useEffect(() => () => soundManager.stopBGM(), []);

  const toggleMute = () => {
    setIsMuted(prev => !prev);
  };

  const handleStart = () => {
    scrollToGameRef.current = true;
    setIsPaused(false);
    soundManager.playStart();
    initGame();
    setGameState('PLAYING');
  };

  const returnHome = () => {
    resetGame();
    setNextPiece(generateRandomPiece());
    setIsPaused(false);
    setGameState('START');
  };

  useEffect(() => {
    if (gameState === 'START') startButtonRef.current?.focus({ preventScroll: true });
  }, [gameState]);

  const resumeGame = () => {
    setIsPaused(false);
    pauseButtonRef.current?.focus();
  };

  return (
    <div className="game-shell flex flex-col items-center font-sans relative">
      <div className="garden-glow garden-glow-warm" aria-hidden="true" />
      <div className="garden-glow garden-glow-green" aria-hidden="true" />

      <div className="game-stage relative z-10">
        
        {/* Header Info - Always visible */}
        <header className="game-header">
          <div className="game-brand">
            <span><Sprout size={15} aria-hidden="true" /> いもいも</span>
            <span className={`current-rank${promotionText ? ' current-rank-promoted' : ''}`} role="group" aria-label={`称号：${rank.name}`}>
              <Trophy size={12} aria-hidden="true" />
              <span className={promotionText ? 'rank-up-notice' : undefined} aria-hidden="true">{promotionText ?? rank.name}</span>
            </span>
            <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">{promotionText}</span>
          </div>
          <div className="game-stats">
            <div className="stat-card">
              <span className="stat-label">つぎ</span>
              <div className="stat-content next-pieces">
                <PotatoIcon type={nextPiece.type2} size={26} />
                <PotatoIcon type={nextPiece.type1} size={26} />
              </div>
            </div>
            <div className="stat-card">
              <span className="stat-label">とくてん</span>
              <span key={score} className={`stat-content score-value${score >= 100000 ? ' score-value-compact' : ''}`}>{score}</span>
            </div>
            <button
              ref={pauseButtonRef}
              type="button"
              className="pause-button pause-button-compact"
              disabled={gameState === 'START' || gameState === 'GAMEOVER'}
              aria-label={isPaused ? '再開' : '一時停止'}
              title={isPaused ? '再開' : '一時停止'}
              onClick={() => isPaused ? resumeGame() : setIsPaused(true)}
            >
              {isPaused ? <Play size={18} aria-hidden="true" /> : <Pause size={18} aria-hidden="true" />}
            </button>
            <button
              type="button"
              onClick={toggleMute}
              className="sound-button"
              aria-label={isMuted ? 'Unmute' : 'Mute'}
              title={isMuted ? '音を出す' : '音を消す'}
            >
              {isMuted ? <VolumeX size={18} /> : <Volume2 size={18} />}
            </button>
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

          <span className="sr-only" role="status" aria-live="polite" aria-atomic="true">
            {!isPaused && gameState !== 'START' && gameState !== 'GAMEOVER' && harvestNotice
              ? `${harvestNotice.chain > 1 ? `${harvestNotice.chain}連鎖！` : 'しゅうかく！'} ${harvestNotice.points}点獲得`
              : ''}
          </span>
          {harvestNotice && gameState !== 'START' && gameState !== 'GAMEOVER' && (
            <div
              key={harvestNotice.id}
              className={`harvest-notice${harvestNotice.chain > 1 ? ' harvest-notice-chain' : ''}${harvestNotice.chain >= 3 ? ' harvest-notice-fever' : ''}${gameState === 'PLAYING' ? ' harvest-notice-compact' : ''}`}
              data-paused={isPaused}
              aria-hidden="true"
            >
              {harvestNotice.chain > 1 && (
                <div className="harvest-confetti">
                  {Array.from({ length: 10 }, (_, index) => {
                    const angle = (index / 10) * Math.PI * 2;
                    return <i key={index} style={{
                      '--confetti-x': `${Math.cos(angle) * 110}px`,
                      '--confetti-y': `${Math.sin(angle) * 75}px`,
                      '--confetti-turn': `${index * 73}deg`,
                    } as React.CSSProperties} />;
                  })}
                </div>
              )}
              <div className="harvest-card">
                {harvestNotice.chain > 1 ? (
                  <>
                    <span className="harvest-cheer"><Sparkles size={13} />{harvestNotice.chain >= 3 ? '大しゅうかく！' : 'いい調子！'}<Sparkles size={13} /></span>
                    <strong className="harvest-title"><span>{harvestNotice.chain}</span>連鎖！</strong>
                    <span className="harvest-bonus">連鎖ボーナス ×{harvestNotice.chain}</span>
                  </>
                ) : (
                  <strong className="harvest-single"><Sprout size={17} />しゅうかく！</strong>
                )}
                <span className="harvest-points">+{harvestNotice.points}<small>てん</small></span>
              </div>
            </div>
          )}
          
          {gameState === 'START' && (
            <div className="game-overlay start-overlay">
              <span className="welcome-kicker"><Sprout size={14} aria-hidden="true" /> おいもの ちいさな世界</span>
              <div className="welcome-potatoes" aria-hidden="true">
                <PotatoIcon type="SATSUMA" size={64} />
                <PotatoIcon type="JAGA" size={88} />
                <PotatoIcon type="SATO" size={56} />
              </div>
              <h1 className="welcome-title">いもいも</h1>
              <p className="welcome-copy">4つつなげて、<br />おいもをしゅうかく！</p>
              <button ref={startButtonRef} onClick={handleStart} className="start-button">
                <Play size={16} fill="currentColor" aria-hidden="true" /> スタート！
              </button>
            </div>
          )}

          {isPaused && (
            <section className="game-overlay pause-overlay" aria-labelledby="pause-title">
              <Pause size={28} className="finish-trophy" aria-hidden="true" />
              <h2 id="pause-title" className="finish-title">ひとやすみ</h2>
              <div className="pause-actions">
                <button type="button" onClick={resumeGame} className="start-button" autoFocus>
                  <Play size={16} fill="currentColor" aria-hidden="true" /> つづける
                </button>
                <div className="pause-home">
                  <button type="button" onClick={returnHome} className="home-button" aria-describedby="home-return-note">
                    <House size={14} aria-hidden="true" /> ホームへ戻る
                  </button>
                  <p id="home-return-note" className="pause-copy home-return-note">ホームへ戻ると<br />ゲームは終了します。</p>
                </div>
              </div>
            </section>
          )}

          {gameState === 'GAMEOVER' && (
            <div className="game-overlay finish-overlay">
              <Trophy size={28} className="finish-trophy" aria-hidden="true" />
              <h2 className="finish-title">おしまい！</h2>
              <p className="finish-label">こんかいの称号</p>
              <p className="finish-rank">{rank.name}</p>
              <p className="finish-score">{score}<span>てん</span></p>
              <div className="finish-actions">
                <button type="button" onClick={handleStart} className="start-button">もういっかい！</button>
                <button type="button" onClick={returnHome} className="home-button">
                  <House size={14} aria-hidden="true" /> ホームへ戻る
                </button>
              </div>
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
              disabled={gameState !== 'PLAYING' || isPaused}
              className={`game-control ${label === 'まわす' ? 'game-control-rotate' : ''}`}
            >
              <Icon size={26} strokeWidth={2} aria-hidden="true" />
              <span aria-hidden="true" className="text-[10px] font-bold text-stone-500">{label}</span>
            </button>
          ))}
        </div>
      </div>

      <div className="game-details mt-4 grid grid-cols-1 md:grid-cols-2 gap-4 w-full max-w-2xl px-2">
        <section aria-labelledby="game-rules-title" className="bg-white p-4 rounded-xl shadow-sm border border-stone-200">
          <h2 id="game-rules-title" className="block text-xs uppercase tracking-widest text-stone-600 font-bold mb-1">ルール</h2>
          <ul className="text-stone-700 text-sm leading-relaxed list-disc pl-5 space-y-2">
            <li>おなじ いもを 4つ いじょう つなげて けそう！</li>
            <li>れんさで つづけて けすと、もらえる とくてんが ふえるよ！</li>
            <li>じかんが たつと、したから つちが せりあがるよ。</li>
            <li>つちの うえ・した・ひだり・みぎの いもを けすと、つちも いっしょに きえるよ。</li>
          </ul>
        </section>
        <section aria-labelledby="game-instructions-title" className="bg-white p-4 rounded-xl shadow-sm border border-stone-200">
          <h2 id="game-instructions-title" className="block text-xs uppercase tracking-widest text-stone-600 font-bold mb-1">そうさ</h2>
          <div className="text-stone-700 text-sm space-y-1">
            <p>← → : うごかす</p>
            <p>↓ : はやく おとす</p>
            <p>↑ / スペース : まわす</p>
            <p>P / Esc : 一時停止・再開</p>
          </div>
        </section>
        <section aria-labelledby="encyclopedia-title" className="potato-encyclopedia md:col-span-2 bg-white/80 backdrop-blur p-4 rounded-[2rem] shadow-lg border-2 border-[#D8DFCD]">
          <div className="flex justify-between items-center mb-3">
            <h2 id="encyclopedia-title" className="text-xs font-black text-[color:var(--accent-ink)] uppercase tracking-widest">いも ずかん</h2>
            <div className="text-right">
              <span className="text-[10px] font-black text-[color:var(--accent-ink)] uppercase tracking-widest block">さいこう とくてん</span>
              <span className="text-sm font-black text-stone-600">{highScore}</span>
            </div>
          </div>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
            {POTATO_TYPES.map(type => (
              <div key={type} className="flex items-center gap-3 bg-stone-50/50 rounded-xl p-2 border border-[#D8DFCD]">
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
        </section>
        {gameState === 'START' && (
          <details className="rank-guide md:col-span-2">
            <summary className="rank-guide-toggle">
              <Trophy size={16} aria-hidden="true" />
              <span>ランクについて</span>
              <ChevronDown size={16} className="rank-guide-chevron" aria-hidden="true" />
            </summary>
            <div className="rank-guide-content">
              <p>とくてんに あわせて、しょうごうが あがるよ。</p>
              <ul className="rank-guide-list" aria-label="ランクと得点の一覧">
                {RANKS.map((item, index) => (
                  <li key={item.minScore}>
                    <span className="rank-guide-score">
                      {item.minScore.toLocaleString('ja-JP')}{index + 1 < RANKS.length
                        ? `〜${(RANKS[index + 1].minScore - 1).toLocaleString('ja-JP')}点`
                        : '点以上'}
                    </span>
                    <strong>{item.name}</strong>
                  </li>
                ))}
              </ul>
            </div>
          </details>
        )}
      </div>
    </div>
  );
};

export default PotatoPuzzle;
