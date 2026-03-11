import type { ValidationResult } from './types/index.js';

export function validateTitle(title: string): ValidationResult {
  if (!title || title.trim().length === 0) {
    return { valid: false, message: 'Title must not be empty' };
  }
  if (title.length > 200) {
    return { valid: false, message: 'Title must be between 1 and 200 characters' };
  }
  return { valid: true };
}

export function validateDescription(description: string): ValidationResult {
  if (!description || description.trim().length === 0) {
    return { valid: false, message: 'Description must not be empty' };
  }
  if (description.length > 5000) {
    return { valid: false, message: 'Description must be between 1 and 5000 characters' };
  }
  return { valid: true };
}

export function validateLogContent(content: string): ValidationResult {
  if (!content || content.trim().length === 0) {
    return { valid: false, message: 'Log content must not be empty' };
  }
  return { valid: true };
}
