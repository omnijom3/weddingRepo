import { describe, expect, it } from 'vitest';
import { formatGreetingName, introLines } from './intro';

describe('formatGreetingName', () => {
  it('replaces the word "and" with an ampersand', () => {
    expect(formatGreetingName('Andy and Rhiannon')).toBe('Andy & Rhiannon');
    expect(formatGreetingName("O'Flaherty and McDonald Families")).toBe(
      "O'Flaherty & McDonald Families",
    );
  });

  it('leaves names without "and" unchanged', () => {
    expect(formatGreetingName('Keenan Family')).toBe('Keenan Family');
  });
});

describe('introLines', () => {
  it('uses the formatted greeting name as the first line', () => {
    expect(introLines('Andy and Rhiannon')[0]).toBe('Andy & Rhiannon');
  });
});
