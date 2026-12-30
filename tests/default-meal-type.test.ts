import { expect, it } from 'vitest';
import { defaultMealType } from '../src/composer/defaultMealType';

function at(hours: number, minutes: number): Date {
  return new Date(2026, 11, 30, hours, minutes);
}

it('picks breakfast between 05:00 and 10:29', () => {
  expect(defaultMealType(at(5, 0))).toBe('breakfast');
  expect(defaultMealType(at(10, 29))).toBe('breakfast');
});

it('picks lunch between 10:30 and 13:59', () => {
  expect(defaultMealType(at(10, 30))).toBe('lunch');
  expect(defaultMealType(at(13, 59))).toBe('lunch');
});

it('picks snack between 14:00 and 16:59', () => {
  expect(defaultMealType(at(14, 0))).toBe('snack');
  expect(defaultMealType(at(16, 59))).toBe('snack');
});

it('picks dinner from 17:00 through 04:59', () => {
  expect(defaultMealType(at(17, 0))).toBe('dinner');
  expect(defaultMealType(at(23, 59))).toBe('dinner');
  expect(defaultMealType(at(0, 0))).toBe('dinner');
  expect(defaultMealType(at(4, 59))).toBe('dinner');
});
