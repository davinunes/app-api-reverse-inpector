export function formatDuration(ms: number): string {
  if (ms < 1000) {
    return `${ms}ms`;
  }
  return `${(ms / 1000).toFixed(2)}s`;
}

export function formatTimestamp(timestamp: number): string {
  const date = new Date(timestamp);
  return date.toLocaleTimeString('pt-BR', {
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
    hour12: false
  }) + `.${date.getMilliseconds().toString().padStart(3, '0')}`;
}

export function getMethodColor(method: string): string {
  const colors: Record<string, string> = {
    GET: '#1a73e8',
    POST: '#34a853',
    PUT: '#fbbc04',
    PATCH: '#f9ab00',
    DELETE: '#ea4335',
    OPTIONS: '#673ab7',
    HEAD: '#607d8b'
  };
  return colors[method] || '#607d8b';
}

export function formatBytes(bytes: number): string {
  if (bytes < 1024) return `${bytes}B`;
  if (bytes < 1024 * 1024) return `${(bytes / 1024).toFixed(1)}KB`;
  return `${(bytes / (1024 * 1024)).toFixed(2)}MB`;
}