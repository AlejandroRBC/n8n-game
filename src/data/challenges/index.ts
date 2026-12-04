import type { Challenge, Difficulty } from '../../types/challenge.ts';
import { studentRegistration } from './easy/student-registration.ts';
import { evaluacionBecas } from './hard/evaluacion-becas.ts';
import { solicitudCertificado } from './medium/solicitud-certificado.ts';

// El resto del catálogo (9 desafíos propuestos) está pendiente de aprobación.
export const challenges: Challenge[] = [studentRegistration, solicitudCertificado, evaluacionBecas];

export function challengesByDifficulty(difficulty: Difficulty): Challenge[] {
  return challenges.filter((challenge) => challenge.difficulty === difficulty);
}
