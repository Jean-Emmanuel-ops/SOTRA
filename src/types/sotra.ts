export type Commune =
  | 'Adjamé'
  | 'Plateau'
  | 'Cocody'
  | 'Treichville'
  | 'Marcory'
  | 'Koumassi'
  | 'Port-Bouët'
  | 'Yopougon'
  | 'Abobo'
  | 'Anyama'
  | 'Attécoubé'
  | 'Bingerville'
  | 'Grand-Bassam'
  | 'Songon';

export type VerificationStatus = 'verified' | 'unverified' | 'simulated';

export type PhotoKind = 'exact' | 'landmark' | 'fleet' | 'unavailable';

export interface StopPhoto {
  id: string;
  url: string;
  caption: string;
  kind: Exclude<PhotoKind, 'unavailable'>;
  landmarkNote?: string;
  author: string;
  license: string;
  sourceName: string;
  sourceUrl: string;
}

export interface BusStop {
  id: string;
  name: string;
  commune: Commune;
  type: 'gare' | 'terminus' | 'lagunaire' | 'arret';
  coords: [number, number]; // [lat, lng]
  photos: StopPhoto[];
  lines: string[];
  lineVerification: VerificationStatus;
  landmarks: string[];
  visualCues: string;
  directionNote: string;
  description: string;
  verificationStatus: VerificationStatus;
  accessibilityNote?: string;
}

export type TransitMode = 'monbus' | 'express' | 'navette' | 'lagunaire';

export interface BusLine {
  code: string;
  name: string;
  mode: TransitMode;
  color: string;
  stopIds: string[]; // ordered sequence of stops (Aller)
  returnStopIds?: string[]; // optional ordered sequence for asymmetric Retour
  indicativeFareFcfa: number;
  fareVerification: VerificationStatus;
  typicalHeadwayMin: number;
  advisory?: string;
}

export type LineCatalogCategory = TransitMode | 'interieur';

export interface OfficialLineVariant {
  aller: string;
  retour: string;
}

export interface OfficialLineCatalogEntry {
  code: string;
  category: LineCatalogCategory;
  title: string;
  variants: OfficialLineVariant[];
  originStopId?: string;
  destinationStopId?: string;
  cityNote?: string;
}

export type RouteCategory = 'fastest' | 'cheapest' | 'direct' | 'fewest_transfers';

export interface RouteSegment {
  line: BusLine;
  fromStopId: string;
  toStopId: string;
  stopIds: string[];
  directionLabel?: string;
  durationMin: number;
  fareFcfa: number;
}

export interface RouteOption {
  id: string;
  category: RouteCategory;
  label: string;
  segments: RouteSegment[];
  allStopIds: string[];
  totalDurationMin: number;
  totalFareFcfa: number;
  fareStatus: VerificationStatus;
  transfersCount: number;
  difficultyNote?: string;
  summary: string;
}

export type OccupancyLevel = 'Faible' | 'Modéré' | 'Chargé';

export interface SimulatedBus {
  id: string;
  lineCode: string;
  lineColor: string;
  mode: TransitMode;
  destinationName: string;
  coords: [number, number];
  headingDeg: number;
  nextStopId: string;
  nextStopName: string;
  etaMinutes: number;
  occupancy: OccupancyLevel;
  progressIndex: number;
  direction: 1 | -1;
  isSimulated: true;
  dataSourceLabel: string;
}

export type NotificationCategory =
  | 'approach'
  | 'arrival'
  | 'delay'
  | 'reroute'
  | 'incident'
  | 'interruption'
  | 'transfer';

export interface SmartNotification {
  id: string;
  category: NotificationCategory;
  title: string;
  message: string;
  timestamp: string;
  lineCode?: string;
  stopId?: string;
  isSimulated: boolean;
  read: boolean;
}

export interface NotificationPrefs {
  approach: boolean;
  arrival: boolean;
  delay: boolean;
  reroute: boolean;
  incident: boolean;
  interruption: boolean;
  transfer: boolean;
  voiceAutoAnnounce: boolean;
}

/**
 * Interface d'architecture prête pour le branchement ultérieur
 * d'un flux officiel GTFS-RT ou GPS SOTRA avec autorisation.
 */
export interface TransitTelemetryProvider {
  readonly providerName: string;
  readonly isSimulated: boolean;
  subscribe(onUpdate: (buses: SimulatedBus[]) => void): () => void;
}

export interface UserLocationState {
  coords: [number, number] | null;
  accuracyMeters: number | null;
  status: 'idle' | 'locating' | 'active' | 'error';
  refining: boolean;
  watching: boolean;
  source: 'gps' | 'manual' | null;
  errorMessage: string | null;
  updatedAt: string | null;
}

export type AppPage = 'trajet' | 'carte' | 'lignes' | 'arrets' | 'alertes' | 'stop-detail';

export type TripStep = 'input' | 'params' | 'loading' | 'results';

export interface TripPreferences {
  priority: RouteCategory;
  allowedModes: TransitMode[];
  notifyApproach: boolean;
  voiceAutoAnnounce: boolean;
  includeDelayAlerts: boolean;
}
