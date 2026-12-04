/** Clasificación didáctica del juego (no es una clasificación oficial de n8n). */
export type Category = 'trigger' | 'action' | 'condition' | 'processing' | 'result';

export interface Card {
  id: string;
  name: string;
  /** Nombre de un icono de lucide-react (p. ej. "Mail"). */
  icon: string;
  category: Category;
  description: string;
  /** Función de la carta dentro de un workflow. */
  workflowRole: string;
  /** Id de una entrada de `n8n-equivalences.ts`. */
  n8nEquivalence: string;
}

/** Equivalencia de una carta con un nodo o concepto de n8n. */
export interface N8nEquivalence {
  id: string;
  nodeName: string;
  whatItDoes: string;
  whyUsed: string;
}
