import type { Slot } from './board.ts';

export type Difficulty = 'easy' | 'medium' | 'hard';

/** Fragmentos comunes a todos los requisitos funcionales. */
interface RequirementBase {
  id: string;
  /** Texto de la regla, en lenguaje del jugador. */
  description: string;
  /** Mensaje explicado que se muestra si el requisito no se cumple. */
  failureMessage: string;
}

/**
 * Requisito de contenido: alguno de los espacios debe contener una de las cartas
 * aceptadas. Se valida por función, no por igualdad con `referenceSolution`,
 * de modo que las soluciones alternativas válidas se aceptan.
 */
export interface ContentRequirement extends RequirementBase {
  kind: 'trigger' | 'action';
  acceptedCardIds: string[];
}

/** Requisito de orden: una carta de `beforeCardIds` debe ir antes que una de `afterCardIds`. */
export interface OrderRequirement extends RequirementBase {
  kind: 'order';
  beforeCardIds: string[];
  afterCardIds: string[];
}

/**
 * Condición requerida (`condicion_requerida`): alguna carta de `acceptedCardIds` está
 * colocada en un espacio que tiene un espacio anterior en el flujo (una condición evalúa
 * datos que ya existen, así que no puede iniciar el workflow). Las alternativas válidas
 * se declaran en `acceptedCardIds`.
 */
export interface ConditionRequirement extends RequirementBase {
  kind: 'condition';
  acceptedCardIds: string[];
}

export type Requirement = ContentRequirement | OrderRequirement | ConditionRequirement;

export interface EvaluationRules {
  requirements: Requirement[];
}

export interface Challenge {
  id: string;
  difficulty: Difficulty;
  title: string;
  situation: string;
  objective: string;
  /** Texto de los requisitos mostrado al jugador. */
  requirements: string[];
  slots: Slot[];
  availableCardIds: string[];
  distractorCardIds: string[];
  evaluation: EvaluationRules;
  /** slotId → cardId. Solo se usa para mostrar la solución en resultados. */
  referenceSolution: Record<string, string>;
  /** Orden lógico del workflow, para la pantalla de aprendizaje. */
  explanation: string;
}
