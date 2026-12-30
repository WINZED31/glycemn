import React, { useMemo } from 'react';

interface QrMatrixSvgProps {
  value: string;
  size?: number;
}

export const QrMatrixSvg: React.FC<QrMatrixSvgProps> = ({ value, size = 148 }) => {
  const gridSize = 21;

  const cells = useMemo(() => {
    let seed = 0;
    for (let i = 0; i < value.length; i++) {
      seed = (seed * 31 + value.charCodeAt(i)) % 2147483647;
    }

    const isFinder = (r: number, c: number) => {
      const inTopLeft = r < 7 && c < 7;
      const inTopRight = r < 7 && c >= gridSize - 7;
      const inBottomLeft = r >= gridSize - 7 && c < 7;
      return inTopLeft || inTopRight || inBottomLeft;
    };

    const finderFill = (r: number, c: number, originR: number, originC: number) => {
      const lr = r - originR;
      const lc = c - originC;
      if (lr === 0 || lr === 6 || lc === 0 || lc === 6) return true;
      if (lr >= 2 && lr <= 4 && lc >= 2 && lc <= 4) return true;
      return false;
    };

    const matrix: Array<{ r: number; c: number }> = [];
    for (let r = 0; r < gridSize; r++) {
      for (let c = 0; c < gridSize; c++) {
        let on = false;
        if (r < 7 && c < 7) {
          on = finderFill(r, c, 0, 0);
        } else if (r < 7 && c >= gridSize - 7) {
          on = finderFill(r, c, 0, gridSize - 7);
        } else if (r >= gridSize - 7 && c < 7) {
          on = finderFill(r, c, gridSize - 7, 0);
        } else if (!isFinder(r, c)) {
          seed = (seed * 16807) % 2147483647;
          on = seed % 10 > 4;
        }
        if (on) matrix.push({ r, c });
      }
    }
    return matrix;
  }, [value]);

  return (
    <svg
      width={size}
      height={size}
      viewBox={`0 0 ${gridSize} ${gridSize}`}
      className="bg-white rounded-md p-2 border border-outline-variant"
      role="img"
      aria-label={`رمز QR للمشاركة: ${value}`}
    >
      {cells.map((cell) => (
        <rect
          key={`${cell.r}-${cell.c}`}
          x={cell.c}
          y={cell.r}
          width="1"
          height="1"
          fill="#003351"
        />
      ))}
    </svg>
  );
};
