export const MUSIC_SOURCE_URLS = {
  youtube: 'https://yt.huan.dedyn.io/youtube/music/v2',
  tx: 'https://media.air1.bot.cd/music/v3/tx',
  wy: 'https://media.air1.bot.cd/music/v3/wy',
  kw: 'https://media.air1.bot.cd/music/v3/kw',
} as const;

export type MusicSource = 'default' | keyof typeof MUSIC_SOURCE_URLS | 'custom';
