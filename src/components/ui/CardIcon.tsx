import {
  CircleHelp,
  CircleX,
  ClipboardCheck,
  ClipboardList,
  Database,
  Funnel,
  Globe,
  ListChecks,
  MailCheck,
  MailOpen,
  SearchCheck,
  Send,
  type LucideIcon,
} from 'lucide-react';
import { createElement } from 'react';

/**
 * Nombre de icono (campo `icon` de las cartas) → componente de lucide-react.
 * Se importan uno a uno para que el bundle solo incluya los iconos usados.
 * Al añadir una carta con un icono nuevo, registrarlo aquí.
 */
const ICONOS: Readonly<Record<string, LucideIcon>> = {
  CircleX,
  ClipboardCheck,
  ClipboardList,
  Database,
  Funnel,
  Globe,
  ListChecks,
  MailCheck,
  MailOpen,
  SearchCheck,
  Send,
};

interface Props {
  nombre: string;
  className?: string;
}

/** Icono de una carta; si el nombre no está registrado, un icono neutro. */
function CardIcon({ nombre, className }: Props) {
  return createElement(ICONOS[nombre] ?? CircleHelp, { className, 'aria-hidden': true });
}

export default CardIcon;
