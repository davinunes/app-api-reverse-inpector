import React, { useState, useEffect, useRef, useCallback } from 'react';
import { useCaptureStore, getAllRequests } from '../../core/stores/CaptureStore';
import { useSessionStore, getSessionSummaries } from '../../core/stores/SessionStore';
import { formatDuration, formatTimestamp, formatBytes, getMethodColor } from '../../utils/format';
import type { CapturedRequest } from '../../core/models';

interface TimelineProps {
  onSelectRequest: (requestId: string) => void;
  selectedRequestId: string | null;
}

export const Timeline: React.FC<TimelineProps> = ({ onSelectRequest, selectedRequestId }) => {
  const requests = useCaptureStore((state) => getAllRequests());
  const [timeRange, setTimeRange] = useState<{ start: number; end: number } | null>(null);
  const [groupBy, setGroupBy] = useState<'domain' | 'method' | 'status' | 'none'>('none');
  const [filterText, setFilterText] = useState('');
  const canvasRef = useRef<HTMLCanvasElement>(null);
  const containerRef = useRef<HTMLDivElement>(null);
  const [hoveredRequest, setHoveredRequest] = useState<string | null>(null);

  // Calculate time range from requests
  useEffect(() => {
    if (requests.length > 0) {
      const start = Math.min(...requests.map(r => r.timing.startTime));
      const end = Math.max(...requests.map(r => r.timing.endTime ?? r.timing.startTime));
      setTimeRange({ start, end });
    } else {
      setTimeRange(null);
    }
  }, [requests.length]);

  const filteredRequests = requests.filter(req => {
    if (!filterText) return true;
    const search = filterText.toLowerCase();
    return (
      req.url.toLowerCase().includes(search) ||
      req.method.toLowerCase().includes(search) ||
      String(req.response?.status ?? '').includes(search)
    );
  });

  const groupedRequests = groupBy === 'none' 
    ? [{ group: 'All', requests: filteredRequests }]
    : groupRequests(filteredRequests, groupBy);

  const drawTimeline = useCallback(() => {
    const canvas = canvasRef.current;
    const container = containerRef.current;
    if (!canvas || !container || !timeRange) return;

    const ctx = canvas.getContext('2d');
    if (!ctx) return;

    const dpr = window.devicePixelRatio || 1;
    const width = container.clientWidth;
    const height = 60;
    
    canvas.width = width * dpr;
    canvas.height = height * dpr;
    canvas.style.width = `${width}px`;
    canvas.style.height = `${height}px`;
    ctx.scale(dpr, dpr);

    const { start, end } = timeRange;
    const timeSpan = end - start;
    if (timeSpan === 0) return;

    // Clear
    ctx.clearRect(0, 0, width, height);

    // Draw time axis
    ctx.font = '10px system-ui';
    ctx.fillStyle = '#80868b';
    ctx.textAlign = 'center';
    
    const numTicks = Math.min(10, Math.max(3, Math.floor(width / 80)));
    for (let i = 0; i <= numTicks; i++) {
      const x = (i / numTicks) * width;
      const time = start + (timeSpan * i / numTicks);
      ctx.fillText(formatTimestamp(time), x, height - 2);
      ctx.beginPath();
      ctx.moveTo(x, 0);
      ctx.lineTo(x, height - 15);
      ctx.strokeStyle = '#e0e0e0';
      ctx.stroke();
    }

    // Draw request bars
    for (const req of filteredRequests) {
      const reqStart = req.timing.startTime;
      const reqEnd = req.timing.endTime ?? reqStart;
      const x = ((reqStart - start) / timeSpan) * width;
      const barWidth = Math.max(2, ((reqEnd - reqStart) / timeSpan) * width);
      const y = 10;
      const barHeight = 20;

      const isSelected = selectedRequestId === req.id;
      const isHovered = hoveredRequest === req.id;

      // Bar background
      ctx.fillStyle = isSelected ? getMethodColor(req.method) : `${getMethodColor(req.method)}40`;
      ctx.fillRect(x, y, barWidth, barHeight, 3);

      // Hover/selection indicator
      if (isHovered || isSelected) {
        ctx.strokeStyle = getMethodColor(req.method);
        ctx.lineWidth = 2;
        ctx.strokeRect(x - 1, y - 1, barWidth + 2, barHeight + 2, 4);
      }

      // Method label for wider bars
      if (barWidth > 50) {
        ctx.fillStyle = isSelected ? '#fff' : '#333';
        ctx.font = 'bold 10px system-ui';
        ctx.textAlign = 'center';
        ctx.fillText(req.method, x + barWidth / 2, y + 14);
      }
    }
  }, [filteredRequests, timeRange, selectedRequestId, hoveredRequest]);

  useEffect(() => {
    drawTimeline();
  }, [drawTimeline]);

  const handleMouseMove = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!timeRange || !canvasRef.current) return;
    
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const { start, end } = timeRange;
    const timeSpan = end - start;
    const clickTime = start + (x / rect.width) * timeSpan;

    // Find closest request
    let closestRequest: string | null = null;
    let minDiff = Infinity;
    
    for (const req of filteredRequests) {
      const reqCenter = req.timing.startTime + (req.timing.duration ?? 0) / 2;
      const diff = Math.abs(reqCenter - clickTime);
      if (diff < minDiff && diff < timeSpan * 0.02) {
        minDiff = diff;
        closestRequest = req.id;
      }
    }
    
    setHoveredRequest(closestRequest);
  };

  const handleMouseLeave = () => {
    setHoveredRequest(null);
  };

  const handleClick = (e: React.MouseEvent<HTMLCanvasElement>) => {
    if (!timeRange || !canvasRef.current) return;
    
    const rect = canvasRef.current.getBoundingClientRect();
    const x = e.clientX - rect.left;
    const { start, end } = timeRange;
    const timeSpan = end - start;
    const clickTime = start + (x / rect.width) * timeSpan;

    let closestRequest: string | null = null;
    let minDiff = Infinity;
    
    for (const req of filteredRequests) {
      const reqCenter = req.timing.startTime + (req.timing.duration ?? 0) / 2;
      const diff = Math.abs(reqCenter - clickTime);
      if (diff < minDiff && diff < timeSpan * 0.05) {
        minDiff = diff;
        closestRequest = req.id;
      }
    }
    
    if (closestRequest) {
      onSelectRequest(closestRequest);
    }
  };

  return (
    <div style={styles.container}>
      <div style={styles.toolbar}>
        <div style={styles.filterGroup}>
          <input
            type="text"
            placeholder="Filtrar..."
            value={filterText}
            onChange={(e) => setFilterText(e.target.value)}
            style={styles.filterInput}
          />
          <select value={groupBy} onChange={(e) => setGroupBy(e.target.value as any)} style={styles.select}>
            <option value="none">Sem agrupamento</option>
            <option value="domain">Por domínio</option>
            <option value="method">Por método</option>
            <option value="status">Por status</option>
          </select>
        </div>
      </div>
      
      <div style={styles.canvasContainer} ref={containerRef}>
        <canvas
          ref={canvasRef}
          onMouseMove={handleMouseMove}
          onMouseLeave={handleMouseLeave}
          onClick={handleClick}
          style={styles.canvas}
        />
      </div>

      {hoveredRequest && (
        <div style={styles.tooltip}>
          <strong>{hoveredRequest}</strong>
        </div>
      )}
    </div>
  );
};

function groupRequests(requests: CapturedRequest[], groupBy: string) {
  const groups = new Map<string, CapturedRequest[]>();
  
  for (const req of requests) {
    let key: string;
    switch (groupBy) {
      case 'domain':
        try { key = new URL(req.url).hostname; } catch { key = 'unknown'; }
        break;
      case 'method':
        key = req.method;
        break;
      case 'status':
        key = req.response ? String(req.response.status) : 'pending';
        break;
      default:
        key = 'All';
    }
    
    if (!groups.has(key)) groups.set(key, []);
    groups.get(key)!.push(req);
  }
  
  return Array.from(groups.entries())
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([group, requests]) => ({ group, requests }));
}

const styles: Record<string, React.CSSProperties> = {
  container: {
    display: 'flex',
    flexDirection: 'column',
    borderTop: '1px solid #e0e0e0',
    backgroundColor: '#fafafa'
  },
  toolbar: {
    display: 'flex',
    gap: '12px',
    padding: '8px 16px',
    backgroundColor: '#fff',
    borderBottom: '1px solid #e0e0e0'
  },
  filterGroup: {
    display: 'flex',
    gap: '8px',
    flex: 1
  },
  filterInput: {
    flex: 1,
    padding: '6px 10px',
    border: '1px solid #dadce0',
    borderRadius: '4px',
    fontSize: '13px'
  },
  select: {
    padding: '6px 10px',
    border: '1px solid #dadce0',
    borderRadius: '4px',
    fontSize: '13px',
    backgroundColor: '#fff'
  },
  canvasContainer: {
    position: 'relative',
    height: '60px',
    backgroundColor: '#fff'
  },
  canvas: {
    width: '100%',
    height: '100%',
    cursor: 'crosshair',
    display: 'block'
  },
  tooltip: {
    position: 'absolute',
    bottom: '70px',
    left: '50%',
    transform: 'translateX(-50%)',
    backgroundColor: '#333',
    color: '#fff',
    padding: '4px 8px',
    borderRadius: '4px',
    fontSize: '12px',
    pointerEvents: 'none',
    whiteSpace: 'nowrap',
    zIndex: 10
  }
};

export default Timeline;