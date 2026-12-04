import type { Challenge } from '../../types/challenge.ts';
import { TEXTOS } from '../ui/textos.ts';

interface Props {
  desafio: Challenge;
}

/** Situación, objetivo y requisitos del desafío. */
function ChallengeBrief({ desafio }: Props) {
  return (
    <section className="flex flex-col gap-3 rounded-2xl bg-white p-5 shadow-sm">
      <h1 className="text-2xl font-bold">{desafio.title}</h1>
      <div>
        <h2 className="text-sm font-semibold tracking-wide text-slate-500 uppercase">
          {TEXTOS.situacion}
        </h2>
        <p>{desafio.situation}</p>
      </div>
      <div>
        <h2 className="text-sm font-semibold tracking-wide text-slate-500 uppercase">
          {TEXTOS.objetivo}
        </h2>
        <p className="font-medium">{desafio.objective}</p>
      </div>
      <div>
        <h2 className="text-sm font-semibold tracking-wide text-slate-500 uppercase">
          {TEXTOS.requisitos}
        </h2>
        <ul className="list-disc pl-5">
          {desafio.requirements.map((requisito) => (
            <li key={requisito}>{requisito}</li>
          ))}
        </ul>
      </div>
    </section>
  );
}

export default ChallengeBrief;
