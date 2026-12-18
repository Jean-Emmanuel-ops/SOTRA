import type { RouteSegment, TransitMode } from '../types/sotra';

export interface LineTariffInfo {
  fareFcfa: number;
  studentCardAccepted: boolean;
  liberteCardAccepted: boolean;
  rangeLabel: string;
}

/**
 * Grille officielle des tarifs et cartes SOTRA selon la numérotation des lignes :
 * - 00 à 599 : 200 FCFA · Carte Étudiant passe · Carte Liberté passe
 * - 600 à 699 : 200 FCFA · Carte Étudiant ne passe pas · Carte Liberté passe
 * - 700 et + : 500 FCFA · Carte Étudiant ne passe pas · Carte Liberté passe
 */
export function getLineTariffInfo(code: string, mode?: TransitMode): LineTariffInfo {
  const cleanCode = code.trim();

  if (mode === 'lagunaire' || cleanCode.toUpperCase().startsWith('L')) {
    return {
      fareFcfa: 300,
      studentCardAccepted: false,
      liberteCardAccepted: true,
      rangeLabel: 'Bateau-bus lagunaire',
    };
  }

  const digitsMatch = cleanCode.match(/^(\d+)/);
  const num = digitsMatch ? parseInt(digitsMatch[1], 10) : null;
  if (num !== null) {
    if (num >= 0 && num <= 599) {
      return {
        fareFcfa: 200,
        studentCardAccepted: true,
        liberteCardAccepted: true,
        rangeLabel: 'Lignes 00 à 599',
      };
    }
    if (num >= 600 && num <= 699) {
      return {
        fareFcfa: 200,
        studentCardAccepted: false,
        liberteCardAccepted: true,
        rangeLabel: 'Lignes 600 à 699',
      };
    }
    if (num >= 700) {
      return {
        fareFcfa: 500,
        studentCardAccepted: false,
        liberteCardAccepted: true,
        rangeLabel: 'Lignes 700 et +',
      };
    }
  }

  return {
    fareFcfa: 200,
    studentCardAccepted: true,
    liberteCardAccepted: true,
    rangeLabel: 'Réseau standard',
  };
}

export interface RouteCardSummary {
  allStudentPass: boolean;
  anyStudentPass: boolean;
  allLibertePass: boolean;
  studentLabel: string;
  liberteLabel: string;
}

export function getRouteCardSummary(segments: RouteSegment[]): RouteCardSummary {
  const statuses = segments.map((s) => getLineTariffInfo(s.line.code, s.line.mode));
  const allStudentPass = statuses.length > 0 && statuses.every((t) => t.studentCardAccepted);
  const anyStudentPass = statuses.some((t) => t.studentCardAccepted);
  const allLibertePass = statuses.length > 0 && statuses.every((t) => t.liberteCardAccepted);

  let studentLabel = 'Carte Étudiant : Ne passe pas';
  if (allStudentPass) {
    studentLabel = 'Carte Étudiant : Passe';
  } else if (anyStudentPass && segments.length > 1) {
    const passingCodes = segments
      .filter((s) => getLineTariffInfo(s.line.code, s.line.mode).studentCardAccepted)
      .map((s) => s.line.code);
    studentLabel = `Carte Étudiant : Ligne ${passingCodes.join(', ')} uniquement`;
  }

  return {
    allStudentPass,
    anyStudentPass,
    allLibertePass,
    studentLabel,
    liberteLabel: allLibertePass ? 'Carte Liberté : Passe' : 'Carte Liberté : Non disponible',
  };
}
