import { describe, it, expect } from 'vitest';
import { Ok, Err } from '../../../src/shared/types/result.types.js';

describe('Result Type', () => {
  it('should create Ok result', () => {
    const result = Ok(42);
    expect(result.ok).toBe(true);
    if (result.ok) {
      expect(result.value).toBe(42);
    }
  });

  it('should create Err result', () => {
    const result = Err(new Error('test error'));
    expect(result.ok).toBe(false);
    if (!result.ok) {
      expect(result.error.message).toBe('test error');
    }
  });
});
