import { describe, it, expect } from 'vitest';
import { formatDuration, formatTimestamp, getMethodColor, formatBytes } from './format';

describe('format utilities', () => {
  describe('formatDuration', () => {
    it('should format milliseconds under a second', () => {
      expect(formatDuration(500)).toBe('500ms');
    });

    it('should format seconds for durations over a second', () => {
      expect(formatDuration(1500)).toBe('1.50s');
    });
  });

  describe('formatTimestamp', () => {
    it('should include milliseconds with zero padding', () => {
      const timestamp = new Date(2026, 0, 1, 12, 0, 0, 5).getTime();
      const result = formatTimestamp(timestamp);

      expect(result).toMatch(/^\d{2}:\d{2}:\d{2}\.\d{3}$/);
      expect(result).toContain('.005');
    });
  });

  describe('getMethodColor', () => {
    it('should return a color for known methods', () => {
      expect(getMethodColor('GET')).toBe('#1a73e8');
      expect(getMethodColor('POST')).toBe('#34a853');
      expect(getMethodColor('DELETE')).toBe('#ea4335');
    });

    it('should return the default color for unknown methods', () => {
      expect(getMethodColor('TRACE')).toBe('#607d8b');
    });
  });

  describe('formatBytes', () => {
    it('should format bytes under 1KB', () => {
      expect(formatBytes(512)).toBe('512B');
    });

    it('should format kilobytes', () => {
      expect(formatBytes(2048)).toBe('2.0KB');
    });

    it('should format megabytes', () => {
      expect(formatBytes(3 * 1024 * 1024)).toBe('3.00MB');
    });
  });
});
