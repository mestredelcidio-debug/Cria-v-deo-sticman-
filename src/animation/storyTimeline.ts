export interface CaptionSegment {
  start: number;
  end: number;
  text: string;
  emphasis?: string; // Optional phrase highlighted in red/cyan accent
}

export interface SceneChapter {
  id: string;
  title: string;
  start: number;
  end: number;
}

export const STORY_DURATION_SEC = 43.2;

export const SCENE_CHAPTERS: SceneChapter[] = [
  { id: 'choro', title: 'Para de chorar', start: 0.0, end: 3.0 },
  { id: 'causador', title: 'Você é o causador', start: 3.0, end: 8.4 },
  { id: 'prova', title: 'A prova', start: 8.4, end: 14.5 },
  { id: 'negocio', title: 'O negócio', start: 14.5, end: 18.4 },
  { id: 'familia', title: 'Família e escolhas', start: 18.4, end: 28.5 },
  { id: 'choramingo', title: 'Sem choramingar', start: 28.5, end: 30.4 },
  { id: 'mae', title: 'Sua mãe', start: 30.4, end: 34.8 },
  { id: 'ciclo', title: 'Processo natural', start: 34.8, end: 39.8 },
  { id: 'chute', title: 'Não se entregue', start: 39.8, end: 43.2 },
];

export const CAPTION_SEGMENTS: CaptionSegment[] = [
  { start: 0.0, end: 2.8, text: 'Para de chorar, já deu.', emphasis: 'já deu' },
  { start: 2.8, end: 5.1, text: 'Você não é vítima de nada,', emphasis: 'não é vítima' },
  { start: 5.1, end: 8.4, text: 'você é o causador, irmão.', emphasis: 'causador' },
  {
    start: 8.4,
    end: 11.4,
    text: 'Tu não passou na prova...',
    emphasis: 'não passou',
  },
  {
    start: 11.4,
    end: 14.5,
    text: 'porque tu não estudou o suficiente.',
    emphasis: 'não estudou',
  },
  {
    start: 14.5,
    end: 16.4,
    text: 'Teu negócio quebrou...',
    emphasis: 'quebrou',
  },
  {
    start: 16.4,
    end: 18.4,
    text: 'porque você não se dedicou o suficiente.',
    emphasis: 'não se dedicou',
  },
  {
    start: 18.4,
    end: 21.8,
    text: 'Sua mulher foi escolher o que era melhor pra ela e pros filhos.',
    emphasis: 'melhor pra ela',
  },
  {
    start: 21.8,
    end: 24.7,
    text: 'Sei lá qual motivo, ou você escolheu a mulher errada...',
    emphasis: 'errada',
  },
  {
    start: 24.7,
    end: 28.5,
    text: 'ou ela tá certa, irmão, e ela tem que pensar já que você não tá pensando.',
    emphasis: 'não tá pensando',
  },
  { start: 28.5, end: 30.4, text: 'Você tá choramingando.', emphasis: 'choramingando' },
  {
    start: 30.4,
    end: 32.3,
    text: 'Cara, a sua mãe morreu.',
    emphasis: 'mãe morreu',
  },
  {
    start: 32.3,
    end: 34.8,
    text: 'Ela fez o melhor pra você.',
    emphasis: 'o melhor',
  },
  {
    start: 34.8,
    end: 38.6,
    text: 'E ela com certeza não quer que depois que ela morra,',
    emphasis: 'não quer',
  },
  {
    start: 38.6,
    end: 40.3,
    text: 'porque é o processo natural,',
  },
  {
    start: 40.3,
    end: 43.2,
    text: 'o filho dela se entregue.',
    emphasis: 'se entregue',
  },
];

export function getActiveCaption(timeSec: number): CaptionSegment | null {
  for (const seg of CAPTION_SEGMENTS) {
    if (timeSec >= seg.start && timeSec < seg.end) {
      return seg;
    }
  }
  return null;
}

export function getActiveChapter(timeSec: number): SceneChapter {
  for (const ch of SCENE_CHAPTERS) {
    if (timeSec >= ch.start && timeSec < ch.end) {
      return ch;
    }
  }
  return SCENE_CHAPTERS[SCENE_CHAPTERS.length - 1];
}
