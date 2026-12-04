import { beforeEach, describe, expect, it } from 'vitest';
import { studentRegistration as desafio } from '../../src/data/challenges/easy/student-registration.ts';
import { createGameStore, initialGameState, type GameData } from '../../src/store/gameStore.ts';
import {
  selectAvailableCards,
  selectCanValidate,
  selectResult,
} from '../../src/store/selectors.ts';

const T0 = 1_000_000;
const TRIGGER = 'trigger-form-received';
const GUARDAR = 'action-save-info';
const CORREO = 'action-send-email';

let store: ReturnType<typeof createGameStore>;

/** Solo los datos del estado (sin las acciones), para comparar. */
function datos(): GameData {
  const { status, difficulty, challengeId, placements, startedAt, finishedAt, result } =
    store.getState();
  return { status, difficulty, challengeId, placements, startedAt, finishedAt, result };
}

function iniciar(now = T0) {
  store.getState().selectDifficulty('easy');
  return store.getState().startChallenge(desafio.id, now);
}

function colocarReferencia() {
  for (const [slotId, cardId] of Object.entries(desafio.referenceSolution)) {
    expect(store.getState().placeCard(slotId, cardId)).toEqual({ ok: true });
  }
}

beforeEach(() => {
  store = createGameStore();
});

describe('inicio de partida', () => {
  it('pasa a playing y guarda startedAt recibido', () => {
    expect(iniciar()).toEqual({ ok: true });
    expect(datos()).toMatchObject({ status: 'playing', difficulty: 'easy', startedAt: T0 });
  });

  it('rechaza desafíos desconocidos o de otra dificultad', () => {
    expect(store.getState().startChallenge('no-existe', T0)).toEqual({
      ok: false,
      reason: 'unknown-challenge',
    });
    store.getState().selectDifficulty('hard');
    expect(store.getState().startChallenge(desafio.id, T0)).toEqual({
      ok: false,
      reason: 'difficulty-mismatch',
    });
    expect(datos()).toEqual({ ...initialGameState, difficulty: 'hard' });
  });

  it('no permite iniciar otra partida sin reset', () => {
    iniciar();
    expect(store.getState().startChallenge(desafio.id, T0 + 5)).toEqual({
      ok: false,
      reason: 'not-idle',
    });
    expect(store.getState().startedAt).toBe(T0);
  });
});

describe('edición del tablero', () => {
  beforeEach(() => {
    iniciar();
  });

  it('coloca y quita una carta', () => {
    store.getState().placeCard('slot-save', GUARDAR);
    expect(store.getState().placements).toEqual({ 'slot-save': GUARDAR });
    expect(store.getState().removeCard('slot-save')).toEqual({ ok: true });
    expect(store.getState().placements).toEqual({});
    expect(store.getState().removeCard('slot-save')).toEqual({ ok: false, reason: 'empty-slot' });
  });

  it('mueve una carta entre espacios compatibles', () => {
    store.getState().placeCard('slot-save', GUARDAR);
    expect(store.getState().placeCard('slot-email', GUARDAR)).toEqual({ ok: true });
    expect(store.getState().placements).toEqual({ 'slot-email': GUARDAR });
  });

  it('mover a un espacio incompatible deja la carta donde estaba', () => {
    store.getState().placeCard('slot-save', GUARDAR);
    expect(store.getState().placeCard('slot-trigger', GUARDAR)).toEqual({
      ok: false,
      reason: 'incompatible-placement',
    });
    expect(store.getState().placements).toEqual({ 'slot-save': GUARDAR });
  });

  it('una carta no puede estar en dos espacios a la vez', () => {
    store.getState().placeCard('slot-save', GUARDAR);
    store.getState().placeCard('slot-email', GUARDAR);
    const valores = Object.values(store.getState().placements);
    expect(valores.filter((id) => id === GUARDAR)).toHaveLength(1);
  });

  it('reemplazar devuelve la carta anterior al inventario', () => {
    store.getState().placeCard('slot-email', CORREO);
    store.getState().placeCard('slot-email', GUARDAR);
    expect(store.getState().placements).toEqual({ 'slot-email': GUARDAR });
    expect(selectAvailableCards(store.getState()).map((c) => c.id)).toContain(CORREO);
  });

  it('rechaza espacios y cartas desconocidos', () => {
    const { placeCard } = store.getState();
    expect(placeCard('no-existe', GUARDAR)).toEqual({ ok: false, reason: 'unknown-slot' });
    expect(placeCard('slot-save', 'no-existe')).toEqual({ ok: false, reason: 'unknown-card' });
    expect(store.getState().placements).toEqual({});
  });

  it('el inventario excluye las cartas colocadas', () => {
    store.getState().placeCard('slot-trigger', TRIGGER);
    const ids = selectAvailableCards(store.getState()).map((c) => c.id);
    expect(ids).not.toContain(TRIGGER);
    expect(ids).toHaveLength(desafio.availableCardIds.length - 1);
  });
});

describe('validación única', () => {
  it('calcula el resultado con elapsed = finishedAt − startedAt', () => {
    iniciar();
    colocarReferencia();
    expect(selectCanValidate(store.getState())).toBe(true);
    expect(store.getState().validate(T0 + 30_000)).toEqual({ ok: true });
    const result = selectResult(store.getState());
    expect(store.getState()).toMatchObject({ status: 'validated', finishedAt: T0 + 30_000 });
    expect(result?.elapsedMs).toBe(30_000);
    expect(result?.score.total).toBe(100);
    expect(selectCanValidate(store.getState())).toBe(false);
  });

  it('un segundo validate no cambia el resultado ni finishedAt', () => {
    iniciar();
    store.getState().validate(T0 + 10_000);
    const antes = datos();
    expect(store.getState().validate(T0 + 99_000)).toEqual({ ok: false, reason: 'not-playing' });
    expect(datos()).toEqual(antes);
    expect(datos().result).toBe(antes.result);
  });

  it('las acciones de edición tras validar se ignoran', () => {
    iniciar();
    store.getState().placeCard('slot-save', GUARDAR);
    store.getState().validate(T0 + 10_000);
    const antes = datos();
    const { placeCard, removeCard, selectDifficulty, startChallenge } = store.getState();
    expect(placeCard('slot-email', CORREO).ok).toBe(false);
    expect(placeCard('slot-email', GUARDAR).ok).toBe(false);
    expect(removeCard('slot-save').ok).toBe(false);
    expect(selectDifficulty('hard').ok).toBe(false);
    expect(startChallenge(desafio.id, T0).ok).toBe(false);
    expect(datos()).toEqual(antes);
  });

  it('no se puede validar sin partida en curso', () => {
    expect(selectCanValidate(store.getState())).toBe(false);
    expect(store.getState().validate(T0)).toEqual({ ok: false, reason: 'not-playing' });
    expect(selectResult(store.getState())).toBeNull();
  });
});

describe('reset y nueva partida', () => {
  it('reset() deja el estado idéntico al inicial', () => {
    const snapshotInicial = structuredClone(datos());
    expect(snapshotInicial).toEqual(initialGameState);
    iniciar();
    colocarReferencia();
    store.getState().validate(T0 + 5_000);
    store.getState().reset();
    expect(datos()).toEqual(snapshotInicial);
  });

  it('la partida nueva no conserva colocaciones ni tiempos de la anterior', () => {
    iniciar();
    colocarReferencia();
    store.getState().validate(T0 + 5_000);
    store.getState().reset();
    iniciar(T0 + 60_000);
    expect(datos()).toEqual({
      ...initialGameState,
      status: 'playing',
      difficulty: 'easy',
      challengeId: desafio.id,
      startedAt: T0 + 60_000,
    });
    expect(selectAvailableCards(store.getState())).toHaveLength(desafio.availableCardIds.length);
  });

  it('el estado inicial compartido no se modifica entre partidas', () => {
    iniciar();
    store.getState().placeCard('slot-save', GUARDAR);
    expect(initialGameState.placements).toEqual({});
  });
});
