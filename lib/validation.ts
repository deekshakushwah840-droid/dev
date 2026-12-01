import { z } from 'zod';
import type { DepartmentName, DistrictName } from './types';

export const VALID_DISTRICTS: readonly DistrictName[] = [
  'Bhopal',
  'Indore',
  'Jabalpur',
  'Ujjain',
  'Gwalior',
];

export const VALID_DEPARTMENTS: readonly DepartmentName[] = [
  'Public Health Engineering (PHE)',
  'Energy & Discom',
  'Urban Administration & Sanitation',
  'Revenue & Land Records',
  'Social Justice & Pensions',
];

export const AnalyzeGrievanceSchema = z.object({
  grievanceText: z
    .string()
    .trim()
    .min(10, 'Grievance text must be at least 10 characters.')
    .max(4000, 'Grievance text exceeds 4,000 character safety limit.'),
  district: z.enum(['Bhopal', 'Indore', 'Jabalpur', 'Ujjain', 'Gwalior']).optional(),
  blockOrZone: z
    .string()
    .trim()
    .max(80, 'Block or zone name must be under 80 characters.')
    .optional(),
  departmentHint: z
    .enum([
      'Public Health Engineering (PHE)',
      'Energy & Discom',
      'Urban Administration & Sanitation',
      'Revenue & Land Records',
      'Social Justice & Pensions',
    ])
    .optional(),
});

export const TranscribeAudioSchema = z.object({
  consentVerified: z.literal(true, {
    message: 'Explicit complainant consent is required before speech-to-text transcription.',
  }),
  mimeType: z.enum(['audio/webm', 'audio/mp3', 'audio/mpeg', 'audio/wav', 'audio/ogg']),
  audioBase64: z
    .string()
    .min(16, 'Audio payload is empty.')
    .max(8_000_000, 'Audio payload exceeds 6 MB server processing limit.')
    .regex(/^[A-Za-z0-9+/=\s]+$/, 'Audio payload must be valid base64 data.'),
});

export const ImportedTicketSchema = z.object({
  id: z.string().trim().min(3).max(40).optional(),
  district: z.enum(['Bhopal', 'Indore', 'Jabalpur', 'Ujjain', 'Gwalior']).default('Bhopal'),
  blockOrZone: z.string().trim().min(2).max(80).default('General Block'),
  department: z
    .enum([
      'Public Health Engineering (PHE)',
      'Energy & Discom',
      'Urban Administration & Sanitation',
      'Revenue & Land Records',
      'Social Justice & Pensions',
    ])
    .default('Public Health Engineering (PHE)'),
  text: z.string().trim().min(8).max(2500),
  reopenCount: z.number().int().min(0).max(20).optional(),
  isRepeat: z.boolean().optional(),
});
