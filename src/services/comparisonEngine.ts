/**
 * Comparison Engine: High-fidelity image diffing, opacity blending, and difference analysis.
 * Operates purely on rendered output without depending on any specific PDF engine.
 */

import { DiffBoundingBox, DiffOptions, DiffResult, RenderMetrics } from '../types/renderer';

export class ComparisonEngine {
  /**
   * Load an image from a Data URL
   */
  private static loadImage(dataUrl: string): Promise<HTMLImageElement> {
    return new Promise((resolve, reject) => {
      const img = new Image();
      img.crossOrigin = 'anonymous';
      img.onload = () => resolve(img);
      img.onerror = (err) => reject(new Error('Failed to load image for comparison: ' + err));
      img.src = dataUrl;
    });
  }

  /**
   * Perform pixel-level diff comparison between two rendered instances
   */
  public static async compareInstances(
    instanceA: {
      id: string;
      engineName: string;
      version: string;
      imageDataUrl: string;
      metrics?: RenderMetrics;
    },
    instanceB: {
      id: string;
      engineName: string;
      version: string;
      imageDataUrl: string;
      metrics?: RenderMetrics;
    },
    options: DiffOptions
  ): Promise<DiffResult> {
    const [imgA, imgB] = await Promise.all([
      this.loadImage(instanceA.imageDataUrl),
      this.loadImage(instanceB.imageDataUrl),
    ]);

    // Align canvas dimensions
    const width = Math.max(imgA.width, imgB.width);
    const height = Math.max(imgA.height, imgB.height);

    // Render A
    const canvasA = document.createElement('canvas');
    canvasA.width = width;
    canvasA.height = height;
    const ctxA = canvasA.getContext('2d', { willReadFrequently: true })!;
    ctxA.fillStyle = '#ffffff';
    ctxA.fillRect(0, 0, width, height);
    ctxA.drawImage(imgA, 0, 0);
    const dataA = ctxA.getImageData(0, 0, width, height).data;

    // Render B
    const canvasB = document.createElement('canvas');
    canvasB.width = width;
    canvasB.height = height;
    const ctxB = canvasB.getContext('2d', { willReadFrequently: true })!;
    ctxB.fillStyle = '#ffffff';
    ctxB.fillRect(0, 0, width, height);
    ctxB.drawImage(imgB, 0, 0);
    const dataB = ctxB.getImageData(0, 0, width, height).data;

    // Diff canvas output
    const diffCanvas = document.createElement('canvas');
    diffCanvas.width = width;
    diffCanvas.height = height;
    const ctxDiff = diffCanvas.getContext('2d')!;
    const diffImageData = ctxDiff.createImageData(width, height);
    const dataDiff = diffImageData.data;

    let diffPixels = 0;
    let maxDelta = 0;
    const totalPixels = width * height;
    const tolerance = options.tolerance; // e.g. 15

    // Parse highlight color
    const hlR = options.highlightColor === '#ef4444' ? 239 : options.highlightColor === '#3b82f6' ? 59 : 255;
    const hlG = options.highlightColor === '#ef4444' ? 68 : options.highlightColor === '#3b82f6' ? 130 : 0;
    const hlB = options.highlightColor === '#ef4444' ? 68 : options.highlightColor === '#3b82f6' ? 246 : 127;

    // Grid tracking for bounding boxes (24x24 pixel cells)
    const cellSize = 24;
    const cols = Math.ceil(width / cellSize);
    const rows = Math.ceil(height / cellSize);
    const diffGrid = new Uint8Array(cols * rows);

    for (let i = 0; i < dataA.length; i += 4) {
      const rA = dataA[i];
      const gA = dataA[i + 1];
      const bA = dataA[i + 2];
      const aA = dataA[i + 3];

      const rB = dataB[i];
      const gB = dataB[i + 1];
      const bB = dataB[i + 2];
      const aB = dataB[i + 3];

      // Color distance delta
      const deltaR = Math.abs(rA - rB);
      const deltaG = Math.abs(gA - gB);
      const deltaB = Math.abs(bA - bB);
      const deltaA = Math.abs(aA - aB);

      const delta = Math.max(deltaR, deltaG, deltaB, deltaA);
      if (delta > maxDelta) {
        maxDelta = delta;
      }

      const pixelIndex = i / 4;
      const x = pixelIndex % width;
      const y = Math.floor(pixelIndex / width);

      if (delta > tolerance) {
        diffPixels++;

        // Mark grid cell
        const cellX = Math.floor(x / cellSize);
        const cellY = Math.floor(y / cellSize);
        diffGrid[cellY * cols + cellX] = 1;

        // Diff output pixel
        dataDiff[i] = hlR;
        dataDiff[i + 1] = hlG;
        dataDiff[i + 2] = hlB;
        dataDiff[i + 3] = 255; // Solid highlight
      } else {
        if (options.diffMaskOnly) {
          // Pure black mask
          dataDiff[i] = 15;
          dataDiff[i + 1] = 23;
          dataDiff[i + 2] = 42;
          dataDiff[i + 3] = 255;
        } else {
          // Desaturated low-opacity context of Instance A
          const gray = Math.round(0.299 * rA + 0.587 * gA + 0.114 * bA);
          dataDiff[i] = gray;
          dataDiff[i + 1] = gray;
          dataDiff[i + 2] = gray;
          dataDiff[i + 3] = 180;
        }
      }
    }

    ctxDiff.putImageData(diffImageData, 0, 0);

    // Detect bounding box clusters from grid
    const boundingBoxes = this.extractBoundingBoxes(diffGrid, cols, rows, cellSize, width, height);

    const diffPercentage = totalPixels > 0 ? parseFloat(((diffPixels / totalPixels) * 100).toFixed(3)) : 0;

    const renderTimeA = instanceA.metrics?.renderDurationMs || 0;
    const renderTimeB = instanceB.metrics?.renderDurationMs || 0;
    const deltaRenderTimeMs = renderTimeB - renderTimeA;
    const ratio = renderTimeA > 0 ? parseFloat((renderTimeB / renderTimeA).toFixed(2)) : 1;

    return {
      instanceAId: instanceA.id,
      instanceBId: instanceB.id,
      engineA: instanceA.engineName,
      engineB: instanceB.engineName,
      versionA: instanceA.version,
      versionB: instanceB.version,
      totalPixels,
      diffPixels,
      diffPercentage,
      maxDelta,
      diffImageDataUrl: diffCanvas.toDataURL('image/png'),
      boundingBoxes,
      performanceComparison: {
        engineA: `${instanceA.engineName} (${instanceA.version})`,
        engineB: `${instanceB.engineName} (${instanceB.version})`,
        renderTimeA,
        renderTimeB,
        deltaRenderTimeMs,
        ratio,
      },
    };
  }

  /**
   * Cluster diff grid cells into rectangular bounding boxes
   */
  private static extractBoundingBoxes(
    grid: Uint8Array,
    cols: number,
    rows: number,
    cellSize: number,
    maxWidth: number,
    maxHeight: number
  ): DiffBoundingBox[] {
    const visited = new Uint8Array(cols * rows);
    const boxes: DiffBoundingBox[] = [];

    for (let r = 0; r < rows; r++) {
      for (let c = 0; c < cols; c++) {
        const idx = r * cols + c;
        if (grid[idx] === 1 && visited[idx] === 0) {
          // BFS to find connected region
          let minC = c;
          let maxC = c;
          let minR = r;
          let maxR = r;

          const queue: [number, number][] = [[c, r]];
          visited[idx] = 1;

          while (queue.length > 0) {
            const [currC, currR] = queue.shift()!;
            minC = Math.min(minC, currC);
            maxC = Math.max(maxC, currC);
            minR = Math.min(minR, currR);
            maxR = Math.max(maxR, currR);

            // 4-neighbor flood
            const neighbors: [number, number][] = [
              [currC + 1, currR],
              [currC - 1, currR],
              [currC, currR + 1],
              [currC, currR - 1],
            ];

            for (const [nc, nr] of neighbors) {
              if (nc >= 0 && nc < cols && nr >= 0 && nr < rows) {
                const nIdx = nr * cols + nc;
                if (grid[nIdx] === 1 && visited[nIdx] === 0) {
                  visited[nIdx] = 1;
                  queue.push([nc, nr]);
                }
              }
            }
          }

          boxes.push({
            x: minC * cellSize,
            y: minR * cellSize,
            width: Math.min((maxC - minC + 1) * cellSize, maxWidth - minC * cellSize),
            height: Math.min((maxR - minR + 1) * cellSize, maxHeight - minR * cellSize),
          });
        }
      }
    }

    // Sort by area descending and take top 10 most prominent difference regions
    return boxes.sort((a, b) => b.width * b.height - a.width * a.height).slice(0, 10);
  }
}
