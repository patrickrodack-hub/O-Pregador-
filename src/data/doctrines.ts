import { DoctrineStudy } from '../types';
import { DOCTRINES_PART_1 } from './doctrinesPart1';
import { DOCTRINES_PART_2 } from './doctrinesPart2';

export const INITIAL_DOCTRINES: DoctrineStudy[] = [
  ...DOCTRINES_PART_1,
  ...DOCTRINES_PART_2,
];
