import type { DepartmentName } from './types';

export interface DepartmentTheme {
  shortName: string;
  hex: string;
  barClass: string;
  tintBgClass: string;
  textClass: string;
  borderClass: string;
}

export const DEPARTMENT_THEME: Record<DepartmentName, DepartmentTheme> = {
  'Public Health Engineering (PHE)': {
    shortName: 'PHE · Water',
    hex: '#0284c7', // sky-600
    barClass: 'bg-sky-600',
    tintBgClass: 'bg-sky-50',
    textClass: 'text-sky-800',
    borderClass: 'border-sky-200',
  },
  'Energy & Discom': {
    shortName: 'Energy · Discom',
    hex: '#d97706', // amber-600
    barClass: 'bg-amber-600',
    tintBgClass: 'bg-amber-50',
    textClass: 'text-amber-800',
    borderClass: 'border-amber-200',
  },
  'Urban Administration & Sanitation': {
    shortName: 'Urban · Sanitation',
    hex: '#059669', // emerald-600
    barClass: 'bg-emerald-600',
    tintBgClass: 'bg-emerald-50',
    textClass: 'text-emerald-800',
    borderClass: 'border-emerald-200',
  },
  'Revenue & Land Records': {
    shortName: 'Revenue · Land',
    hex: '#4f46e5', // indigo-600
    barClass: 'bg-indigo-600',
    tintBgClass: 'bg-indigo-50',
    textClass: 'text-indigo-800',
    borderClass: 'border-indigo-200',
  },
  'Social Justice & Pensions': {
    shortName: 'Social · Pensions',
    hex: '#e11d48', // rose-600
    barClass: 'bg-rose-600',
    tintBgClass: 'bg-rose-50',
    textClass: 'text-rose-800',
    borderClass: 'border-rose-200',
  },
};
