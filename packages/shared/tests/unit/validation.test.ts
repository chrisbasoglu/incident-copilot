import { describe, it, expect } from 'vitest';
import {
  validateTitle,
  validateDescription,
  validateLogContent,
} from '../../src/validation.js';

describe('Validation Functions', () => {
  describe('validateTitle', () => {
    it('rejects empty title', () => {
      const result = validateTitle('');
      expect(result.valid).toBe(false);
      expect(result.message).toBeDefined();
    });

    it('rejects title exceeding 200 characters', () => {
      const result = validateTitle('a'.repeat(201));
      expect(result.valid).toBe(false);
    });

    it('accepts valid title', () => {
      const result = validateTitle('Production outage');
      expect(result.valid).toBe(true);
    });

    it('accepts title at exactly 200 characters', () => {
      const result = validateTitle('a'.repeat(200));
      expect(result.valid).toBe(true);
    });
  });

  describe('validateDescription', () => {
    it('rejects empty description', () => {
      const result = validateDescription('');
      expect(result.valid).toBe(false);
    });

    it('rejects description exceeding 5000 characters', () => {
      const result = validateDescription('a'.repeat(5001));
      expect(result.valid).toBe(false);
    });

    it('accepts valid description', () => {
      const result = validateDescription('Servers are slow');
      expect(result.valid).toBe(true);
    });
  });

  describe('validateLogContent', () => {
    it('rejects empty content', () => {
      const result = validateLogContent('');
      expect(result.valid).toBe(false);
    });

    it('rejects whitespace-only content', () => {
      const result = validateLogContent('   \n\t  ');
      expect(result.valid).toBe(false);
    });

    it('accepts valid log content', () => {
      const result = validateLogContent('2026-01-01 ERROR something');
      expect(result.valid).toBe(true);
    });
  });
});
