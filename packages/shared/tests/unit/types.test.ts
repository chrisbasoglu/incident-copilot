import { describe, it, expect } from 'vitest';
import {
  isValidIncidentStatus,
  isValidSeverity,
  isValidJobStatus,
  isValidSourceType,
} from '../../src/types/index.js';

describe('Type Guards', () => {
  describe('isValidIncidentStatus', () => {
    it('accepts valid statuses', () => {
      expect(isValidIncidentStatus('open')).toBe(true);
      expect(isValidIncidentStatus('analyzing')).toBe(true);
      expect(isValidIncidentStatus('resolved')).toBe(true);
    });
    it('rejects invalid statuses', () => {
      expect(isValidIncidentStatus('closed')).toBe(false);
      expect(isValidIncidentStatus('')).toBe(false);
      expect(isValidIncidentStatus(null)).toBe(false);
    });
  });

  describe('isValidSeverity', () => {
    it('accepts valid severities', () => {
      expect(isValidSeverity('low')).toBe(true);
      expect(isValidSeverity('medium')).toBe(true);
      expect(isValidSeverity('high')).toBe(true);
      expect(isValidSeverity('critical')).toBe(true);
    });
    it('rejects invalid severities', () => {
      expect(isValidSeverity('urgent')).toBe(false);
      expect(isValidSeverity('')).toBe(false);
    });
  });

  describe('isValidJobStatus', () => {
    it('accepts valid job statuses', () => {
      expect(isValidJobStatus('queued')).toBe(true);
      expect(isValidJobStatus('processing')).toBe(true);
      expect(isValidJobStatus('completed')).toBe(true);
      expect(isValidJobStatus('failed')).toBe(true);
    });
    it('rejects invalid job statuses', () => {
      expect(isValidJobStatus('pending')).toBe(false);
    });
  });

  describe('isValidSourceType', () => {
    it('accepts valid source types', () => {
      expect(isValidSourceType('paste')).toBe(true);
      expect(isValidSourceType('upload')).toBe(true);
    });
    it('rejects invalid source types', () => {
      expect(isValidSourceType('api')).toBe(false);
    });
  });
});
