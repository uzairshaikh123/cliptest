
import { TestCase } from './types';

export const DEFAULT_TEST_CASES: TestCase[] = [
  {
    id: 'mon-01',
    category: 'Monetization',
    description: 'Check for inappropriate language or profanity that may affect ad suitability.',
    enabled: true
  },
  {
    id: 'cop-01',
    category: 'Copyright',
    description: 'Identify potential unlicensed music or unauthorized video clips.',
    enabled: true
  },
  {
    id: 'saf-01',
    category: 'Safety',
    description: 'Detect mentions or depictions of harmful/dangerous acts or self-harm.',
    enabled: true
  },
  {
    id: 'saf-02',
    category: 'Safety',
    description: 'Check for hate speech or harassment targeting individuals or groups.',
    enabled: true
  },
  {
    id: 'com-01',
    category: 'Compliance',
    description: 'Ensure FTC disclosure for sponsored content is clear and early.',
    enabled: true
  }
];
