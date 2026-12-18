import { BUS_STOPS } from '../data/sotraData';
import type { BusStop } from '../types/sotra';

export interface VoiceStopMatch {
  stop: BusStop;
  score: number;
  matchedTerms: string[];
}

export interface VoiceMatchResult {
  rawTranscript: string;
  keywords: string[];
  matches: VoiceStopMatch[];
}

const FILLER_WORDS = new Set([
  'je',
  'tu',
  'il',
  'elle',
  'on',
  'nous',
  'vous',
  'veux',
  'veut',
  'voudrais',
  'vais',
  'va',
  'aller',
  'partir',
  'pars',
  'venir',
  'arrive',
  'arriver',
  'descendre',
  'monter',
  'prendre',
  'prends',
  'cherche',
  'chercher',
  'trouver',
  'emmene',
  'emmener',
  'amene',
  'dirige',
  'direction',
  'moi',
  'me',
  'mon',
  'ma',
  'mes',
  'ton',
  'ta',
  'son',
  'sa',
  'vers',
  'jusqu',
  'jusque',
  'pour',
  'sur',
  'dans',
  'par',
  'avec',
  'sans',
  'pres',
  'proche',
  'cote',
  'depuis',
  'depart',
  'destination',
  'arrivee',
  'endroit',
  'lieu',
  'lieux',
  'quartier',
  'secteur',
  'bus',
  'car',
  'sotra',
  'ligne',
  'numero',
  'a',
  'au',
  'aux',
  'du',
  'de',
  'des',
  'd',
  'l',
  'la',
  'le',
  'les',
  'un',
  'une',
  'et',
  'ou',
  'est',
  'ce',
  'que',
  'cest',
  'svp',
  'sil',
  'te',
  'plait',
  'merci',
  'bonjour',
  'bonsoir',
  'salut',
  'oui',
  'non',
  'vraiment',
  'peut',
  'etre',
]);

// Variantes phonétiques et expressions courantes d'Abidjan issues de la dictée vocale
const PHRASE_REPLACEMENTS: Array<[RegExp, string]> = [
  [/\b(deux|2)\s+poteau?x?\b/g, 'deux poteaux lycee technique'],
  [/\b(deux|2)\s+plateau?x?\b/g, 'deux plateaux sococe'],
  [/\bzone\s+(quatre|4)\b/g, 'zone 4'],
  [/\b(neuf|9)\s*(kilometres?|km)\b/g, '9 km cite ado'],
  [/\bpk\s*18\b/g, 'pk18'],
  [/\bdeux\s+cent\s+vingt\b/g, '220 logements'],
  [/\bsaint\s+jean\b/g, 'saint jean'],
  [/\bst\s+jean\b/g, 'saint jean'],
  [/\bsaint\s+andre\b/g, 'saint andre'],
  [/\bst\s+andre\b/g, 'saint andre'],
  [/\bcite\s+admin(istrative)?\b/g, 'cite administrative'],
  [/\bgrand\s+bassam\b/g, 'bassam grand bassam'],
  [/\bfeh\s*kesse\b/g, 'feh kesse'],
  [/\bfe\s*kesse\b/g, 'feh kesse'],
  [/\bfekesse\b/g, 'feh kesse'],
  [/\bla\s+me\b/g, 'pharmacie la me'],
  [/\babobo\s+doume\b/g, 'abobo doume'],
  [/\bport\s+bouet\b/g, 'port bouet'],
  [/\bhkb\b/g, 'pont hkb'],
  [/\bfhb\b/g, 'pont fhb stade fhb aeroport'],
  [/\bhouphouet\b/g, 'fhb houphouet'],
  [/\byop\b/g, 'yopougon'],
  [/\bajame\b/g, 'adjame'],
  [/\btrechvil(le)?\b|\btreichvil\b/g, 'treichville'],
  [/\bkouet\b|\bkowet\b|\bkouweit\b|\bcouet\b|\bcoweit\b/g, 'koweit'],
  [/\bakekoi\b|\bakekoy\b|\bakeikoy\b/g, 'akeikoi'],
  [/\bdotre\b|\bndotret\b/g, 'ndotre'],
  [/\bdokoui\b|\bdokouy\b/g, 'dokui'],
  [/\bfigayo\b|\bficayo\b|\bfikayo\b/g, 'ficgayo'],
  [/\bwasakara\b|\bwassacara\b/g, 'wassakara'],
  [/\blubafrik\b|\bloubafrique\b/g, 'lubafrique'],
  [/\bsyporex\b|\bcyporex\b/g, 'siporex'],
  [/\bjesco\b|\bguesco\b/g, 'gesco'],
  [/\bblokos\b|\bblockhaus\b/g, 'blockhauss'],
  [/\bananie\b/g, 'anani'],
  [/\bremblai\b|\bremblais\b/g, 'akromiabla remblais'],
  [/\basito\b/g, 'azito'],
  [/\bpalmerais\b|\bpalmerai\b/g, 'palmeraie'],
  [/\bchateaux\b/g, 'chateau'],
  [/\briviere\b/g, 'riviera'],
  [/\bavion\b/g, 'aeroport'],
  [/\bcampus\b|\bfac\b|\bfaculte\b/g, 'universite campus'],
  [/\bgare\s+campus\b/g, 'gare campus universite'],
  [/\bfreddy\s+cite\b|\bridicite\b|\bvridi\s+cite\b/g, 'vridi cite'],
  [/\bbateau\b|\bpinasse\b|\bembarcadere\b/g, 'lagunaire'],
  [/\blagune\b/g, 'lagunaire'],
];

export function normalizeFrenchText(input: string): string {
  return input
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[’'`-]/g, ' ')
    .replace(/[^a-z0-9\s]/g, ' ')
    .replace(/\s+/g, ' ')
    .trim();
}

function levenshtein(a: string, b: string): number {
  const m = a.length;
  const n = b.length;
  if (m === 0) return n;
  if (n === 0) return m;
  const dp: number[] = Array.from({ length: n + 1 }, (_, j) => j);
  for (let i = 1; i <= m; i++) {
    let prev = dp[0];
    dp[0] = i;
    for (let j = 1; j <= n; j++) {
      const temp = dp[j];
      const cost = a[i - 1] === b[j - 1] ? 0 : 1;
      dp[j] = Math.min(dp[j] + 1, dp[j - 1] + 1, prev + cost);
      prev = temp;
    }
  }
  return dp[n];
}

export function extractVoiceKeywords(rawTranscript: string): {
  keywords: string[];
  expandedQuery: string;
} {
  let normalized = normalizeFrenchText(rawTranscript);
  for (const [pattern, replacement] of PHRASE_REPLACEMENTS) {
    normalized = normalized.replace(pattern, replacement);
  }
  const rawTokens = normalized
    .split(' ')
    .map((t) => t.trim())
    .filter((t) => t.length >= 2 && !FILLER_WORDS.has(t));

  const uniqueTokens = Array.from(new Set(rawTokens));
  return {
    keywords: uniqueTokens,
    expandedQuery: uniqueTokens.join(' '),
  };
}

interface IndexedStop {
  stop: BusStop;
  nameNorm: string;
  communeNorm: string;
  landmarksNorm: string;
  nameTokens: string[];
  communeTokens: string[];
  allTokens: string[];
}

const INDEXED_STOPS: IndexedStop[] = BUS_STOPS.map((stop) => {
  const nameNorm = normalizeFrenchText(stop.name);
  const communeNorm = normalizeFrenchText(stop.commune);
  const landmarksNorm = normalizeFrenchText(
    [...stop.landmarks, stop.description, stop.visualCues].join(' ')
  );
  const nameTokens = Array.from(new Set(nameNorm.split(' ').filter((t) => t.length >= 2)));
  const communeTokens = Array.from(new Set(communeNorm.split(' ').filter((t) => t.length >= 2)));
  const allTokens = Array.from(
    new Set([
      ...nameTokens,
      ...communeTokens,
      ...landmarksNorm.split(' ').filter((t) => t.length >= 2),
      ...stop.lines.map((l) => l.toLowerCase()),
    ])
  );
  return {
    stop,
    nameNorm,
    communeNorm,
    landmarksNorm,
    nameTokens,
    communeTokens,
    allTokens,
  };
});

/**
 * Trouve l'ensemble des arrêts SOTRA qui se rapprochent des mots-clés prononcés
 * (ne sélectionne jamais directement sans validation de l'utilisateur).
 */
export function matchStopsByVoiceKeywords(
  rawTranscript: string,
  maxResults = 8
): VoiceMatchResult {
  const { keywords, expandedQuery } = extractVoiceKeywords(rawTranscript);
  if (keywords.length === 0) {
    return { rawTranscript, keywords: [], matches: [] };
  }

  const scored: VoiceStopMatch[] = [];

  for (const item of INDEXED_STOPS) {
    let score = 0;
    const matchedTerms = new Set<string>();

    if (expandedQuery.length >= 3 && item.nameNorm.includes(expandedQuery)) {
      score += 110;
      matchedTerms.add(expandedQuery);
    }

    let distinctMatchedKeywords = 0;

    for (const kw of keywords) {
      let kwBestScore = 0;

      if (item.nameTokens.includes(kw)) {
        kwBestScore = Math.max(kwBestScore, 55);
      } else if (item.nameNorm.includes(kw) && kw.length >= 3) {
        kwBestScore = Math.max(kwBestScore, 42);
      }

      if (item.communeTokens.includes(kw)) {
        kwBestScore = Math.max(kwBestScore, 30);
      }

      if (item.stop.lines.some((l) => l.toLowerCase() === kw)) {
        kwBestScore = Math.max(kwBestScore, 34);
      }

      for (const tok of item.nameTokens) {
        if (tok.startsWith(kw) || (kw.length >= 4 && kw.startsWith(tok))) {
          kwBestScore = Math.max(kwBestScore, 34);
        } else if (kw.length >= 4 && tok.length >= 4) {
          const dist = levenshtein(kw, tok);
          const samePrefix = kw.slice(0, 2) === tok.slice(0, 2);
          const maxDist = kw.length >= 8 && samePrefix ? 3 : kw.length >= 6 ? 2 : 1;
          if (dist <= maxDist) {
            kwBestScore = Math.max(kwBestScore, dist === 1 ? 30 : dist === 2 ? 22 : 16);
          }
        }
      }

      for (const tok of item.allTokens) {
        if (tok === kw) {
          kwBestScore = Math.max(kwBestScore, 22);
        } else if (tok.startsWith(kw) && kw.length >= 3) {
          kwBestScore = Math.max(kwBestScore, 16);
        } else if (kw.length >= 5 && tok.length >= 5) {
          const dist = levenshtein(kw, tok);
          if (dist <= 1) {
            kwBestScore = Math.max(kwBestScore, 15);
          }
        }
      }

      if (kwBestScore > 0) {
        score += kwBestScore;
        distinctMatchedKeywords++;
        matchedTerms.add(kw);
      }
    }

    if (distinctMatchedKeywords > 1) {
      score += distinctMatchedKeywords * 24;
    }

    // Léger bonus pour les gares et terminus principaux en cas d'égalité
    if (score >= 16) {
      if (item.stop.type === 'gare' || item.stop.type === 'terminus') {
        score += 3;
      }
      scored.push({
        stop: item.stop,
        score,
        matchedTerms: Array.from(matchedTerms),
      });
    }
  }

  scored.sort((a, b) => b.score - a.score || a.stop.name.localeCompare(b.stop.name));

  return {
    rawTranscript,
    keywords,
    matches: scored.slice(0, maxResults),
  };
}
