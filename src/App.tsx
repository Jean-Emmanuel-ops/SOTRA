import React, { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import {
  ArrowLeft,
  Bell,
  Bus,
  Compass,
  CreditCard,
  FileText,
  Home,
  ListOrdered,
  MapPin,
  Moon,
  SlidersHorizontal,
  Sun,
  Volume2,
  X,
} from 'lucide-react';
import { FloatingHelpBusButton } from './components/BusMascot';
import { BusSimulationPanel } from './components/BusSimulationPanel';
import { DiscoverStopsGallery } from './components/DiscoverStopsGallery';
import { FullscreenLightbox } from './components/FullscreenLightbox';
import { HelpAssistantModal } from './components/HelpAssistantModal';
import { InteractiveMap, type AssignedRouteSegment } from './components/InteractiveMap';
import { LinesDirectorySection } from './components/LinesDirectorySection';
import { NotificationsCenter } from './components/NotificationsCenter';
import { RoutePlannerPanel } from './components/RoutePlannerPanel';
import { RoutePlanModal } from './components/RoutePlanModal';
import { SimplifiedTripModal } from './components/SimplifiedTripModal';
import { StopDetailSheet } from './components/StopDetailSheet';
import { TripLoadingScreen } from './components/TripLoadingScreen';
import { TripParamsScreen } from './components/TripParamsScreen';
import { TripSearchScreen } from './components/TripSearchScreen';
import { VoiceAssistantModal } from './components/VoiceAssistantModal';
import { BUS_STOPS } from './data/sotraData';
import { SimulatedTelemetryProvider } from './services/busSimulation';
import { computeRoutes, findNearestStops, getStopById, haversineKm } from './services/routingEngine';
import { computeBusJourneyEta } from './utils/busEta';
import type {
  AppPage,
  BusStop,
  NotificationCategory,
  NotificationPrefs,
  RouteOption,
  SimulatedBus,
  SmartNotification,
  TripPreferences,
  TripStep,
  UserLocationState,
} from './types/sotra';

const DEFAULT_PREFS: NotificationPrefs = {
  approach: true,
  arrival: true,
  delay: true,
  reroute: true,
  incident: true,
  interruption: true,
  transfer: true,
  voiceAutoAnnounce: false,
};

const DEFAULT_TRIP_PREFS: TripPreferences = {
  priority: 'fastest',
  allowedModes: ['monbus', 'express', 'navette', 'lagunaire'],
  notifyApproach: true,
  voiceAutoAnnounce: false,
  includeDelayAlerts: true,
};

const INITIAL_NOTIFICATIONS: SmartNotification[] = [
  {
    id: 'init-1',
    category: 'approach',
    title: 'Bus Ligne 010 en approche de Plateau — La Pyramide',
    message: 'Un autobus simulé de la ligne 010 est estimé à ~3 min de votre secteur.',
    timestamp: 'À l’instant',
    lineCode: '010',
    stopId: 'plateau-pyramide',
    isSimulated: true,
    read: false,
  },
  {
    id: 'init-2',
    category: 'delay',
    title: 'Ralentissement fréquent — Pont Félix-Houphouët-Boigny',
    message: 'Information indicative : trafic dense habituel aux heures de pointe entre le Plateau et Treichville.',
    timestamp: 'Il y a 12 min',
    lineCode: '010',
    isSimulated: true,
    read: true,
  },
];

function nowTimeStr(): string {
  return new Date().toLocaleTimeString('fr-FR', { hour: '2-digit', minute: '2-digit' });
}

const PRIORITY_LABELS: Record<TripPreferences['priority'], string> = {
  fastest: 'Le plus rapide',
  cheapest: 'Moins coûteux',
  direct: 'Direct',
  fewest_transfers: 'Moins de correspondances',
};

export default function App() {
  // Multi-screen navigation state
  const [activePage, setActivePage] = useState<AppPage>('trajet');
  const [previousPage, setPreviousPage] = useState<AppPage>('trajet');
  const [tripStep, setTripStep] = useState<TripStep>('input');
  const [resultsMobileTab, setResultsMobileTab] = useState<'list' | 'map'>('list');
  const [trackedSegmentIndex, setTrackedSegmentIndex] = useState<number>(0);
  const [followBus, setFollowBus] = useState<boolean>(false);

  // Theme & accessible text-scale state
  const [darkMode, setDarkMode] = useState<boolean>(() => {
    if (typeof window === 'undefined') return false;
    const saved = localStorage.getItem('akwaba_sotra_theme');
    if (saved) return saved === 'dark';
    return window.matchMedia?.('(prefers-color-scheme: dark)').matches ?? false;
  });

  useEffect(() => {
    const root = document.documentElement;
    if (darkMode) root.classList.add('dark');
    else root.classList.remove('dark');
    localStorage.setItem('akwaba_sotra_theme', darkMode ? 'dark' : 'light');
  }, [darkMode]);

  // Route, Preferences & Stop Selection State
  const [originId, setOriginId] = useState<string>('adjame-gare-nord');
  const [destinationId, setDestinationId] = useState<string>('plateau-pyramide');
  const [tripPrefs, setTripPrefs] = useState<TripPreferences>(DEFAULT_TRIP_PREFS);
  const [selectedRouteId, setSelectedRouteId] = useState<string>('route-fastest');
  const [alightingStopId, setAlightingStopId] = useState<string>('plateau-pyramide');
  const [inspectedStopId, setInspectedStopId] = useState<string>('plateau-pyramide');
  const [showAllStopsOnMap, setShowAllStopsOnMap] = useState<boolean>(true);

  const navigateToPage = useCallback(
    (page: AppPage) => {
      if (page !== 'stop-detail') {
        setPreviousPage(page);
      }
      setActivePage(page);
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    []
  );

  const openStopDetailScreen = useCallback(
    (stop: BusStop) => {
      setInspectedStopId(stop.id);
      if (activePage !== 'stop-detail') {
        setPreviousPage(activePage);
      }
      setActivePage('stop-detail');
      window.scrollTo({ top: 0, behavior: 'auto' });
    },
    [activePage]
  );

  // Compute routes & apply user's configured mode filter + priority ordering
  const rawRoutes = useMemo(() => computeRoutes(originId, destinationId), [originId, destinationId]);

  const { routes, filterNote } = useMemo(() => {
    const modeSet = new Set(tripPrefs.allowedModes);
    const matching = rawRoutes.filter((r) =>
      r.segments.every((seg) => modeSet.has(seg.line.mode))
    );
    const baseList = matching.length > 0 ? matching : rawRoutes;
    const note =
      rawRoutes.length > 0 && matching.length === 0
        ? 'Aucun trajet ne correspond strictement aux modes sélectionnés. Tous les itinéraires disponibles sont affichés.'
        : null;

    const sorted = [...baseList].sort((a, b) => {
      if (a.category === tripPrefs.priority && b.category !== tripPrefs.priority) return -1;
      if (b.category === tripPrefs.priority && a.category !== tripPrefs.priority) return 1;
      if (tripPrefs.priority === 'cheapest') {
        return a.totalFareFcfa - b.totalFareFcfa || a.totalDurationMin - b.totalDurationMin;
      }
      if (tripPrefs.priority === 'direct' || tripPrefs.priority === 'fewest_transfers') {
        return a.transfersCount - b.transfersCount || a.totalDurationMin - b.totalDurationMin;
      }
      return a.totalDurationMin - b.totalDurationMin;
    });

    return { routes: sorted, filterNote: note };
  }, [rawRoutes, tripPrefs.allowedModes, tripPrefs.priority]);

  const selectedRoute = useMemo(
    () => routes.find((r) => r.id === selectedRouteId) || routes[0],
    [routes, selectedRouteId]
  );

  // Sync alighting stop when destination changes
  useEffect(() => {
    setAlightingStopId(destinationId);
    setInspectedStopId(destinationId);
  }, [destinationId]);

  useEffect(() => {
    if (routes.length > 0 && !routes.some((r) => r.id === selectedRouteId)) {
      setSelectedRouteId(routes[0].id);
    }
  }, [routes, selectedRouteId]);

  const inspectedStop = useMemo(
    () => getStopById(inspectedStopId) || BUS_STOPS[0],
    [inspectedStopId]
  );

  const alightingStop = useMemo(() => getStopById(alightingStopId), [alightingStopId]);

  // Shared Simulated Telemetry Provider (1 Hz summary for React UI, 60fps smooth stream for map)
  const telemetryProvider = useMemo(() => new SimulatedTelemetryProvider(), []);
  const [buses, setBuses] = useState<SimulatedBus[]>([]);
  useEffect(() => {
    return telemetryProvider.subscribe(setBuses);
  }, [telemetryProvider]);

  // Real User Geolocation (multi-sample GPS refinement + manual map adjustment)
  const [userLocation, setUserLocation] = useState<UserLocationState>({
    coords: null,
    accuracyMeters: null,
    status: 'idle',
    refining: false,
    watching: false,
    source: null,
    errorMessage: null,
    updatedAt: null,
  });
  const watchIdRef = useRef<number | null>(null);
  const refineWatchIdRef = useRef<number | null>(null);
  const refineTimerRef = useRef<number | null>(null);
  const bestAccuracyRef = useRef<number | null>(null);
  const hasRefineFixRef = useRef<boolean>(false);
  const refineWindowElapsedRef = useRef<boolean>(false);
  const autoSelectOriginRef = useRef<boolean>(false);

  const stopRefinement = useCallback(() => {
    if (refineTimerRef.current !== null) {
      window.clearTimeout(refineTimerRef.current);
      refineTimerRef.current = null;
    }
    if (
      refineWatchIdRef.current !== null &&
      typeof navigator !== 'undefined' &&
      'geolocation' in navigator
    ) {
      navigator.geolocation.clearWatch(refineWatchIdRef.current);
      refineWatchIdRef.current = null;
    }
    autoSelectOriginRef.current = false;
  }, []);

  const nearestStops = useMemo(
    () => (userLocation.coords ? findNearestStops(userLocation.coords, 3) : []),
    [userLocation.coords]
  );

  const handlePositionSuccess = useCallback((pos: GeolocationPosition) => {
    const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
    const accuracy = pos.coords.accuracy ?? null;
    setUserLocation((prev) => ({
      ...prev,
      coords,
      accuracyMeters: accuracy,
      status: 'active',
      source: 'gps',
      errorMessage: null,
      updatedAt: nowTimeStr(),
    }));
    if (autoSelectOriginRef.current) {
      autoSelectOriginRef.current = false;
      const closest = findNearestStops(coords, 1)[0];
      if (closest) {
        setOriginId(closest.stop.id);
      }
    }
  }, []);

  const handlePositionError = useCallback(
    (err: GeolocationPositionError) => {
      stopRefinement();
      let message = 'Impossible d’obtenir votre position actuelle.';
      if (err.code === err.PERMISSION_DENIED) {
        message =
          'Autorisation de localisation refusée. Activez la géolocalisation dans votre navigateur pour utiliser cette fonction.';
      } else if (err.code === err.POSITION_UNAVAILABLE) {
        message = 'Signal de localisation indisponible pour le moment.';
      } else if (err.code === err.TIMEOUT) {
        message = 'Délai dépassé lors de la recherche de votre position.';
      }
      setUserLocation((prev) => ({
        ...prev,
        status: prev.coords ? 'active' : 'error',
        refining: false,
        watching: false,
        errorMessage: prev.coords ? null : message,
      }));
    },
    [stopRefinement]
  );

  const requestUserLocation = useCallback(
    (autoSelectOrigin = false) => {
      if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
        setUserLocation((prev) => ({
          ...prev,
          status: 'error',
          refining: false,
          errorMessage: 'La géolocalisation n’est pas prise en charge par ce navigateur.',
        }));
        return;
      }

      stopRefinement();
      bestAccuracyRef.current = null;
      hasRefineFixRef.current = false;
      refineWindowElapsedRef.current = false;
      autoSelectOriginRef.current = autoSelectOrigin;

      setUserLocation((prev) => ({
        ...prev,
        status: prev.coords ? 'active' : 'locating',
        refining: true,
        errorMessage: null,
      }));

      refineWatchIdRef.current = navigator.geolocation.watchPosition(
        (pos) => {
          const coords: [number, number] = [pos.coords.latitude, pos.coords.longitude];
          const accuracy = typeof pos.coords.accuracy === 'number' ? pos.coords.accuracy : 9999;
          const isBetterOrFirst =
            !hasRefineFixRef.current ||
            bestAccuracyRef.current === null ||
            accuracy <= bestAccuracyRef.current + 5 ||
            accuracy <= 30;

          if (isBetterOrFirst) {
            hasRefineFixRef.current = true;
            bestAccuracyRef.current =
              bestAccuracyRef.current === null
                ? accuracy
                : Math.min(bestAccuracyRef.current, accuracy);

            setUserLocation((prev) => ({
              ...prev,
              coords,
              accuracyMeters: accuracy < 9999 ? accuracy : null,
              status: 'active',
              source: 'gps',
              errorMessage: null,
              updatedAt: nowTimeStr(),
            }));

            if (autoSelectOriginRef.current) {
              const closest = findNearestStops(coords, 1)[0];
              if (closest) {
                setOriginId(closest.stop.id);
              }
            }
          }

          if (accuracy <= 25 || refineWindowElapsedRef.current) {
            stopRefinement();
            setUserLocation((prev) => ({ ...prev, refining: false }));
          }
        },
        (err) => {
          handlePositionError(err);
        },
        {
          enableHighAccuracy: true,
          timeout: 15000,
          maximumAge: 0,
        }
      );

      refineTimerRef.current = window.setTimeout(() => {
        if (hasRefineFixRef.current) {
          stopRefinement();
          setUserLocation((prev) => ({ ...prev, refining: false }));
        } else {
          refineWindowElapsedRef.current = true;
        }
      }, 7000);
    },
    [handlePositionError, stopRefinement]
  );

  const toggleWatchLocation = useCallback(() => {
    if (typeof navigator === 'undefined' || !('geolocation' in navigator)) {
      setUserLocation((prev) => ({
        ...prev,
        status: 'error',
        errorMessage: 'La géolocalisation n’est pas prise en charge par ce navigateur.',
      }));
      return;
    }
    if (watchIdRef.current !== null) {
      navigator.geolocation.clearWatch(watchIdRef.current);
      watchIdRef.current = null;
      setUserLocation((prev) => ({ ...prev, watching: false, refining: false }));
      return;
    }
    stopRefinement();
    setUserLocation((prev) => ({
      ...prev,
      status: prev.coords ? 'active' : 'locating',
      watching: true,
      refining: false,
      errorMessage: null,
    }));
    watchIdRef.current = navigator.geolocation.watchPosition(
      handlePositionSuccess,
      handlePositionError,
      { enableHighAccuracy: true, timeout: 15000, maximumAge: 0 }
    );
  }, [handlePositionError, handlePositionSuccess, stopRefinement]);

  const handleManualLocationAdjust = useCallback(
    (coords: [number, number]) => {
      stopRefinement();
      if (
        watchIdRef.current !== null &&
        typeof navigator !== 'undefined' &&
        'geolocation' in navigator
      ) {
        navigator.geolocation.clearWatch(watchIdRef.current);
        watchIdRef.current = null;
      }
      setUserLocation({
        coords,
        accuracyMeters: 5,
        status: 'active',
        refining: false,
        watching: false,
        source: 'manual',
        errorMessage: null,
        updatedAt: nowTimeStr(),
      });
      const closest = findNearestStops(coords, 1)[0];
      if (closest) {
        setOriginId(closest.stop.id);
      }
    },
    [stopRefinement]
  );

  useEffect(() => {
    return () => {
      stopRefinement();
      if (watchIdRef.current !== null && typeof navigator !== 'undefined' && 'geolocation' in navigator) {
        navigator.geolocation.clearWatch(watchIdRef.current);
      }
    };
  }, [stopRefinement]);

  // Favorites & Notifications (persisted in localStorage)
  const [favoriteLines, setFavoriteLines] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('akwaba_fav_lines');
      if (!raw) return ['010', 'L1'];
      const parsed = JSON.parse(raw);
      if (!Array.isArray(parsed)) return ['010', 'L1'];
      return parsed.map((c) => (c === '05' ? '010' : String(c)));
    } catch {
      return ['010', 'L1'];
    }
  });

  const [favoriteStops, setFavoriteStops] = useState<string[]>(() => {
    try {
      const raw = localStorage.getItem('akwaba_fav_stops');
      return raw ? JSON.parse(raw) : ['adjame-gare-nord', 'plateau-pyramide'];
    } catch {
      return ['adjame-gare-nord', 'plateau-pyramide'];
    }
  });

  const [prefs, setPrefs] = useState<NotificationPrefs>(() => {
    try {
      const raw = localStorage.getItem('akwaba_notif_prefs');
      return raw ? { ...DEFAULT_PREFS, ...JSON.parse(raw) } : DEFAULT_PREFS;
    } catch {
      return DEFAULT_PREFS;
    }
  });

  const [notifications, setNotifications] = useState<SmartNotification[]>(INITIAL_NOTIFICATIONS);

  useEffect(() => {
    localStorage.setItem('akwaba_fav_lines', JSON.stringify(favoriteLines));
  }, [favoriteLines]);

  useEffect(() => {
    localStorage.setItem('akwaba_fav_stops', JSON.stringify(favoriteStops));
  }, [favoriteStops]);

  useEffect(() => {
    localStorage.setItem('akwaba_notif_prefs', JSON.stringify(prefs));
  }, [prefs]);

  // Voice Assistant, Help Mascot, Simplified Trip & Route Plan Modals
  const [voiceOpen, setVoiceOpen] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);
  const [simplifiedTripOpen, setSimplifiedTripOpen] = useState(false);
  const [routePlanOpen, setRoutePlanOpen] = useState(false);
  const [lastSpokenText, setLastSpokenText] = useState('');
  const [approachToast, setApproachToast] = useState<{
    id: string;
    lineCode: string;
    etaToUserMin: number;
    etaToDestinationMin: number;
    boardingName: string;
    fareFcfa: number;
    paymentText: string;
  } | null>(null);

  const speakText = useCallback((text: string, rate = 0.95) => {
    setLastSpokenText(text);
    if (typeof window === 'undefined' || !('speechSynthesis' in window)) return;
    window.speechSynthesis.cancel();
    const utterance = new SpeechSynthesisUtterance(text);
    utterance.lang = 'fr-FR';
    utterance.rate = rate;
    const voices = window.speechSynthesis.getVoices();
    const frVoice = voices.find((v) => v.lang.toLowerCase().startsWith('fr'));
    if (frVoice) utterance.voice = frVoice;
    window.speechSynthesis.speak(utterance);
  }, []);

  const stopSpeaking = useCallback(() => {
    if (typeof window !== 'undefined' && 'speechSynthesis' in window) {
      window.speechSynthesis.cancel();
    }
  }, []);

  // Throttled live simulation notification trigger
  const lastAlertKeyRef = useRef<string>('');
  useEffect(() => {
    if (!prefs.arrival && !prefs.approach) return;
    const nearAlighting = buses.find(
      (b) => b.nextStopId === alightingStopId && b.etaMinutes <= 2
    );
    if (nearAlighting) {
      const key = `${nearAlighting.id}:${alightingStopId}`;
      if (lastAlertKeyRef.current !== key) {
        lastAlertKeyRef.current = key;
        const stopName = getStopById(alightingStopId)?.name || alightingStopId;
        const msg = `Le bus simulé Ligne ${nearAlighting.lineCode} approche de votre arrêt de descente : ${stopName} (~${nearAlighting.etaMinutes} min).`;
        setNotifications((prev) => [
          {
            id: `sim-${Date.now()}`,
            category: 'arrival',
            title: `Approche de votre arrêt : ${stopName}`,
            message: msg,
            timestamp: nowTimeStr(),
            lineCode: nearAlighting.lineCode,
            stopId: alightingStopId,
            isSimulated: true,
            read: false,
          },
          ...prev.slice(0, 19),
        ]);
        if (prefs.voiceAutoAnnounce) {
          speakText(msg);
        }
      }
    }
  }, [alightingStopId, buses, prefs.approach, prefs.arrival, prefs.voiceAutoAnnounce, speakText]);

  // Real GPS proximity alert when user tracking approaches selected alighting stop
  const lastGpsAlertStopRef = useRef<string>('');
  useEffect(() => {
    if (!userLocation.coords || !alightingStop) return;
    const distKm = haversineKm(userLocation.coords, alightingStop.coords);
    if (distKm <= 0.4 && lastGpsAlertStopRef.current !== alightingStop.id) {
      lastGpsAlertStopRef.current = alightingStop.id;
      const meters = Math.max(10, Math.round(distKm * 1000));
      const msg = `Position GPS : vous êtes à environ ${meters} mètres de votre arrêt de descente (${alightingStop.name}).`;
      setNotifications((prev) => [
        {
          id: `gps-${Date.now()}`,
          category: 'arrival',
          title: `Vous approchez de ${alightingStop.name}`,
          message: msg,
          timestamp: nowTimeStr(),
          stopId: alightingStop.id,
          isSimulated: false,
          read: false,
        },
        ...prev.slice(0, 19),
      ]);
      if (prefs.voiceAutoAnnounce) {
        speakText(msg);
      }
    }
  }, [alightingStop, prefs.voiceAutoAnnounce, speakText, userLocation.coords]);

  // Lightbox state
  const [lightboxState, setLightboxState] = useState<{ stop: BusStop; index: number } | null>(null);

  // Handlers
  const handleConfirmParams = useCallback(() => {
    // Sync user's wizard alert toggles into global notification prefs
    setPrefs((prev) => ({
      ...prev,
      approach: tripPrefs.notifyApproach,
      arrival: tripPrefs.notifyApproach,
      delay: tripPrefs.includeDelayAlerts,
      voiceAutoAnnounce: tripPrefs.voiceAutoAnnounce,
    }));
    setTripStep('loading');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [tripPrefs]);

  const handleLoadingComplete = useCallback(() => {
    if (routes.length > 0) {
      setSelectedRouteId(routes[0].id);
    }
    setTripStep('results');
    setResultsMobileTab('list');
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, [routes]);

  const handleSelectAlightingStop = useCallback(
    (stop: BusStop) => {
      setAlightingStopId(stop.id);
      openStopDetailScreen(stop);
    },
    [openStopDetailScreen]
  );

  const handleSpeakRecognition = useCallback(
    (stop: BusStop, prevStop?: BusStop) => {
      const text = `Reconnaissance de l’arrêt ${stop.name}, commune de ${stop.commune}. ${
        prevStop ? `Préparez-vous juste après l’arrêt ${prevStop.name}. ` : ''
      }Signes visuels : ${stop.visualCues} Repères à proximité : ${stop.landmarks.slice(0, 2).join(' et ')}.`;
      speakText(text);
    },
    [speakText]
  );

  const handleSpeakRoute = useCallback(
    (route: RouteOption) => {
      const segmentsText = route.segments
        .map((seg, i) => {
          const from = getStopById(seg.fromStopId)?.name || seg.fromStopId;
          const to = getStopById(seg.toStopId)?.name || seg.toStopId;
          return `${i === 0 ? 'Prenez' : 'Puis prenez'} la ligne ${seg.line.code} de ${from} jusqu’à ${to} (${seg.durationMin} minutes).`;
        })
        .join(' ');
      speakText(`${route.label}. ${segmentsText}`);
    },
    [speakText]
  );

  const handleSimulateAlert = (category: NotificationCategory) => {
    const targetName = alightingStop?.name || 'Plateau — La Pyramide';
    const lineCode = selectedRoute?.segments[0]?.line.code || '010';
    const presets: Record<NotificationCategory, { title: string; message: string }> = {
      approach: {
        title: `Bus Ligne ${lineCode} en approche`,
        message: `Un véhicule simulé arrive à votre point d’embarquement dans environ 2 minutes.`,
      },
      arrival: {
        title: `Préparez votre descente : ${targetName}`,
        message: `Vous approchez de ${targetName}. Repères : ${alightingStop?.landmarks.slice(0, 2).join(', ') || 'immeubles du Plateau'}.`,
      },
      delay: {
        title: `Retard signalé sur la Ligne ${lineCode}`,
        message: `Ralentissement simulé d’environ 8 minutes à l’approche du carrefour principal.`,
      },
      reroute: {
        title: `Changement d’itinéraire — Ligne ${lineCode}`,
        message: `Déviation temporaire simulée par la voie parallèle suite à des travaux de voirie.`,
      },
      incident: {
        title: `Incident de circulation signalé`,
        message: `Congestion ponctuelle simulée sur l’axe Adjamé – Plateau.`,
      },
      interruption: {
        title: `Interruption temporaire de service`,
        message: `Trafic lagunaire momentanément suspendu (simulation de démonstration).`,
      },
      transfer: {
        title: `Correspondance à préparer`,
        message: `Descendez au prochain pôle pour rejoindre votre deuxième ligne.`,
      },
    };
    const chosen = presets[category];
    setNotifications((prev) => [
      {
        id: `test-${Date.now()}`,
        category,
        title: chosen.title,
        message: chosen.message,
        timestamp: nowTimeStr(),
        lineCode,
        stopId: alightingStopId,
        isSimulated: true,
        read: false,
      },
      ...prev,
    ]);
    if (category === 'approach') {
      const firstSeg = selectedRoute?.segments[0];
      const boardingName = getStopById(firstSeg?.fromStopId || originId)?.name || 'Votre arrêt de départ';
      const demoFare = firstSeg?.fareFcfa ?? 200;
      const numCode = parseInt(lineCode.replace(/\D/g, ''), 10) || 10;
      const paymentText =
        numCode >= 600
          ? `Espèces (${demoFare} FCFA) · Carte Liberté`
          : `Espèces (${demoFare} FCFA) · Carte Liberté · Carte Étudiant`;
      setApproachToast({
        id: `demo-approach-${Date.now()}`,
        lineCode,
        etaToUserMin: 2,
        etaToDestinationMin: 2 + (selectedRoute?.totalDurationMin ?? 20),
        boardingName,
        fareFcfa: demoFare,
        paymentText,
      });
    }
    if (category === 'arrival' || category === 'approach') {
      speakText(`${chosen.title}. ${chosen.message}`);
    }
  };

  const unreadCount = notifications.filter((n) => !n.read).length;
  const originStop = getStopById(originId);
  const destinationStop = getStopById(destinationId);

  const assignedSegments = useMemo<AssignedRouteSegment[]>(() => {
    if (!selectedRoute || selectedRoute.segments.length === 0) return [];
    return selectedRoute.segments.map((seg, idx) => {
      const candidates = buses.filter((b) => b.lineCode === seg.line.code);
      const fromIdx = seg.line.stopIds.indexOf(seg.fromStopId);
      const toIdx = seg.line.stopIds.indexOf(seg.toStopId);
      const desiredDir: 1 | -1 = toIdx >= fromIdx ? 1 : -1;
      const sameDir = candidates.filter((b) => b.direction === desiredDir);
      const best =
        sameDir.sort((a, b) => a.etaMinutes - b.etaMinutes)[0] ||
        candidates.sort((a, b) => a.etaMinutes - b.etaMinutes)[0];
      return {
        stepNumber: idx + 1,
        lineCode: seg.line.code,
        lineColor: seg.line.color,
        fromStopId: seg.fromStopId,
        toStopId: seg.toStopId,
        busId: best?.id || `SIM-${seg.line.code}-A`,
      };
    });
  }, [buses, selectedRoute]);

  useEffect(() => {
    if (trackedSegmentIndex >= assignedSegments.length && assignedSegments.length > 0) {
      setTrackedSegmentIndex(0);
    }
  }, [assignedSegments.length, trackedSegmentIndex]);

  // Reset tracked segment cleanly when switching routes
  useEffect(() => {
    setTrackedSegmentIndex(0);
  }, [selectedRoute?.id]);

  const nextRouteBus = useMemo(() => {
    if (buses.length === 0) return null;
    const assigned = assignedSegments[trackedSegmentIndex] || assignedSegments[0];
    if (assigned) {
      const found = buses.find((b) => b.id === assigned.busId);
      if (found) return found;
    }
    const activeCodes = new Set(selectedRoute?.segments.map((s) => s.line.code) ?? []);
    const onRoute = buses
      .filter((b) => activeCodes.has(b.lineCode))
      .sort((a, b) => a.etaMinutes - b.etaMinutes);
    if (onRoute.length > 0) return onRoute[0];
    return [...buses].sort((a, b) => a.etaMinutes - b.etaMinutes)[0] || null;
  }, [assignedSegments, buses, selectedRoute, trackedSegmentIndex]);

  const handleFollowSegment = useCallback((segIdx: number) => {
    setTrackedSegmentIndex(segIdx);
    setFollowBus(true);
    setResultsMobileTab('map');
    window.scrollTo({ top: 0, behavior: 'smooth' });
  }, []);

  // Auto-dismiss live approach toast after 11s
  useEffect(() => {
    if (!approachToast) return;
    const t = window.setTimeout(() => setApproachToast(null), 11000);
    return () => window.clearTimeout(t);
  }, [approachToast]);

  // Automatic approach notification when tracked bus is almost at user's boarding stop
  const lastApproachToastKeyRef = useRef<string>('');
  useEffect(() => {
    if (!prefs.approach || !nextRouteBus || tripStep !== 'results') return;
    const eta = computeBusJourneyEta(
      nextRouteBus,
      selectedRoute,
      originId,
      destinationId,
      userLocation.coords
    );
    if (!eta.isApproachingUser || !eta.isOnSelectedRoute) return;
    const boardingName = eta.boardingStop?.name || originStop?.name || 'votre arrêt';
    const key = `${nextRouteBus.id}:${eta.boardingStop?.id || originId}`;
    if (lastApproachToastKeyRef.current === key) return;
    lastApproachToastKeyRef.current = key;

    const msg = `Le bus Ligne ${nextRouteBus.lineCode} est presque arrivé (~${eta.etaToUserMin} min) à ${boardingName}. Préparez votre carte ou votre monnaie (${eta.paymentMethodsText}). Arrivée finale estimée dans ~${eta.etaToDestinationMin} min.`;

    setApproachToast({
      id: key,
      lineCode: nextRouteBus.lineCode,
      etaToUserMin: eta.etaToUserMin,
      etaToDestinationMin: eta.etaToDestinationMin,
      boardingName,
      fareFcfa: eta.fareFcfa,
      paymentText: eta.paymentMethodsText,
    });
    setNotifications((prev) => [
      {
        id: `app-${Date.now()}`,
        category: 'approach',
        title: `Bus ${nextRouteBus.lineCode} presque arrivé ! Préparez votre carte`,
        message: msg,
        timestamp: nowTimeStr(),
        lineCode: nextRouteBus.lineCode,
        stopId: eta.boardingStop?.id || originId,
        isSimulated: true,
        read: false,
      },
      ...prev.slice(0, 19),
    ]);
    if (prefs.voiceAutoAnnounce) {
      speakText(msg);
    }
  }, [
    destinationId,
    nextRouteBus,
    originId,
    originStop?.name,
    prefs.approach,
    prefs.voiceAutoAnnounce,
    selectedRoute,
    speakText,
    tripStep,
    userLocation.coords,
  ]);

  const navItems: Array<{ id: 'accueil' | 'trajets' | 'carte' | 'alertes'; label: string; icon: React.FC<{ className?: string }> }> = [
    { id: 'accueil', label: 'Accueil', icon: Home },
    { id: 'trajets', label: 'Trajets', icon: Bus },
    { id: 'carte', label: 'Carte', icon: MapPin },
    { id: 'alertes', label: 'Alertes', icon: Bell },
  ];

  const isHomeHero = activePage === 'trajet' && tripStep === 'input';

  const handleNavClick = (id: 'accueil' | 'trajets' | 'carte' | 'alertes') => {
    if (id === 'accueil') {
      navigateToPage('trajet');
      setTripStep('input');
    } else if (id === 'trajets') {
      navigateToPage('trajet');
      if (tripStep === 'input') {
        setTripStep('params');
      }
    } else {
      navigateToPage(id);
    }
  };

  const isTabActive = (id: 'accueil' | 'trajets' | 'carte' | 'alertes') => {
    if (id === 'accueil') return isHomeHero;
    if (id === 'trajets') return activePage === 'trajet' && tripStep !== 'input';
    return activePage === id || (activePage === 'stop-detail' && previousPage === id);
  };

  const hideFooterOnMobile =
    activePage === 'carte' || (activePage === 'trajet' && tripStep === 'results' && resultsMobileTab === 'map');

  return (
    <div className="min-h-screen bg-white pb-20 text-[#1b1033] md:pb-8 dark:bg-[#110c1c] dark:text-[#f4f1fa]">
      {/* Royal Purple Top Header (Hidden on Hero Home Screen so there is no double header) */}
      {!isHomeHero && (
        <header className="sticky top-0 z-30 border-b-4 border-[#32bd28] bg-[#4b1c8c] text-white shadow-md">
          <div className="mx-auto flex h-14 max-w-7xl items-center justify-between gap-4 px-3.5 sm:h-16 sm:px-6">
            {/* Brand Lockup */}
            <button
              type="button"
              onClick={() => handleNavClick('accueil')}
              className="inline-flex shrink-0 items-center gap-2.5 whitespace-nowrap"
            >
              <span className="inline-flex -skew-x-12 items-center rounded bg-[#141416] px-2 py-0.5 text-sm font-extrabold italic text-white">
                <span className="skew-x-12">sotra</span>
              </span>
              <span className="font-display text-base font-extrabold italic sm:text-lg">
                My<span className="text-[#49e33b]">Sotra</span>
              </span>
            </button>

            {/* Desktop Nav Links */}
            <nav
              className="hidden items-center gap-7 text-sm font-semibold md:flex"
              aria-label="Navigation principale"
            >
              {navItems.map((item) => {
                const active = isTabActive(item.id);
                return (
                  <button
                    key={item.id}
                    type="button"
                    onClick={() => handleNavClick(item.id)}
                    className={`sotra-transition relative py-2 whitespace-nowrap shrink-0 ${
                      active ? 'text-[#49e33b]' : 'text-white/85 hover:text-white'
                    }`}
                  >
                    {item.label}
                    {active && (
                      <span
                        className="absolute bottom-0 left-0 right-0 h-0.5 rounded-full bg-[#49e33b]"
                        aria-hidden="true"
                      />
                    )}
                  </button>
                );
              })}
              <button
                type="button"
                onClick={() => navigateToPage('lignes')}
                className={`sotra-transition relative py-2 whitespace-nowrap shrink-0 ${
                  activePage === 'lignes' ? 'text-[#49e33b]' : 'text-white/85 hover:text-white'
                }`}
              >
                Lignes
              </button>
              <button
                type="button"
                onClick={() => navigateToPage('arrets')}
                className={`sotra-transition relative py-2 whitespace-nowrap shrink-0 ${
                  activePage === 'arrets' ? 'text-[#49e33b]' : 'text-white/85 hover:text-white'
                }`}
              >
                Arrêts
              </button>
            </nav>

            {/* Right Controls */}
            <div className="flex shrink-0 items-center gap-1.5">
              <button
                type="button"
                onClick={() => setDarkMode((d) => !d)}
                className="flex size-9 items-center justify-center rounded-full bg-white/15 text-white hover:bg-white/25"
                aria-label={darkMode ? 'Mode clair' : 'Mode sombre'}
              >
                {darkMode ? <Sun className="h-4 w-4 text-[#fde047]" /> : <Moon className="h-4 w-4" />}
              </button>

              <button
                type="button"
                onClick={() => setVoiceOpen(true)}
                className="sotra-transition inline-flex min-h-[38px] items-center gap-1.5 rounded-full bg-[#158a1c] px-3.5 py-1.5 text-xs font-bold text-white hover:bg-[#117317] whitespace-nowrap shrink-0"
                aria-label="Ouvrir l’assistant vocal"
              >
                <Volume2 className="h-4 w-4" />
                <span className="hidden sm:inline">Assistant</span>
              </button>
            </div>
          </div>
        </header>
      )}

      {/* Active Screen Viewport */}
      <main
        className={`mx-auto w-full max-w-7xl px-2.5 sm:px-6 ${
          hideFooterOnMobile ? 'py-2.5 sm:py-6' : 'py-4 sm:py-7'
        }`}
      >
        {/* SCREEN 1: Guided Trip Flow (Input -> Params -> Loading -> Results) */}
        {activePage === 'trajet' && (
          <>
            {tripStep === 'input' && (
              <TripSearchScreen
                originId={originId}
                destinationId={destinationId}
                userLocation={userLocation}
                nearestStops={nearestStops}
                unreadCount={unreadCount}
                darkMode={darkMode}
                onToggleDarkMode={() => setDarkMode((d) => !d)}
                onRequestLocation={requestUserLocation}
                onChangeOrigin={setOriginId}
                onChangeDestination={setDestinationId}
                onSwap={() => {
                  setOriginId(destinationId);
                  setDestinationId(originId);
                }}
                onSpeakPrompt={(text) => speakText(text)}
                onContinue={() => {
                  setTripStep('params');
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
                onQuickTrip={(fromId, toId) => {
                  setOriginId(fromId);
                  setDestinationId(toId);
                  setTripStep('params');
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
                onNavigatePage={navigateToPage}
                onOpenVoice={() => setVoiceOpen(true)}
              />
            )}

            {tripStep === 'params' && (
              <TripParamsScreen
                originId={originId}
                destinationId={destinationId}
                preferences={tripPrefs}
                onChangePreferences={setTripPrefs}
                onBack={() => {
                  setTripStep('input');
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
                onConfirm={handleConfirmParams}
              />
            )}

            {tripStep === 'loading' && (
              <TripLoadingScreen
                originId={originId}
                destinationId={destinationId}
                onComplete={handleLoadingComplete}
                onCancel={() => {
                  setTripStep('params');
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
              />
            )}

            {tripStep === 'results' && (
              <div className="sotra-page-enter space-y-3 sm:space-y-4">
                {/* Simplified Compact Results Header */}
                <div className="flex flex-col gap-2 rounded-2xl border border-[#e2e2e4] bg-[#f8f8f8] px-3 py-2.5 sm:flex-row sm:items-center sm:justify-between sm:px-4 sm:py-3 dark:border-[#2c2c30] dark:bg-[#18181b]">
                  <div className="min-w-0 sm:flex-1">
                    <p className="text-[11px] font-semibold text-[#4e7a14] dark:text-[#78ac2e]">
                      {PRIORITY_LABELS[tripPrefs.priority]}
                    </p>
                    <h1 className="truncate font-display text-sm font-extrabold text-[#1c1c1e] sm:text-lg dark:text-[#f2f2f4]">
                      {originStop?.name || originId} → {destinationStop?.name || destinationId}
                    </h1>
                  </div>

                  <div className="flex w-full shrink-0 items-center gap-1.5 sm:w-auto">
                    <button
                      type="button"
                      onClick={() => {
                        setTripStep('input');
                        window.scrollTo({ top: 0, behavior: 'auto' });
                      }}
                      className="sotra-transition inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl border border-[#e2e2e4] bg-white px-2.5 py-1.5 text-xs font-semibold text-[#1c1c1e] hover:border-[#4e7a14] whitespace-nowrap sm:px-3 dark:border-[#2c2c30] dark:bg-[#121214] dark:text-[#f2f2f4]"
                    >
                      <SlidersHorizontal className="h-3.5 w-3.5" />
                      <span className="hidden sm:inline">Modifier</span>
                    </button>
                    {selectedRoute && (
                      <>
                        <button
                          type="button"
                          onClick={() => setSimplifiedTripOpen(true)}
                          className="sotra-transition inline-flex min-h-[38px] flex-1 items-center justify-center gap-1.5 rounded-xl bg-[#4b1c8c] px-3 py-1.5 text-xs font-bold text-white hover:bg-[#3c1573] whitespace-nowrap sm:flex-none"
                        >
                          <ListOrdered className="h-3.5 w-3.5 text-[#49e33b]" />
                          <span>Trajet simplifié</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setRoutePlanOpen(true)}
                          className="sotra-transition inline-flex min-h-[38px] items-center justify-center gap-1.5 rounded-xl bg-[#4e7a14] px-2.5 py-1.5 text-xs font-semibold text-white hover:bg-[#4e7a14]/90 whitespace-nowrap sm:px-3"
                        >
                          <FileText className="h-3.5 w-3.5" />
                          <span>Plan</span>
                        </button>
                      </>
                    )}
                  </div>
                </div>

                {/* Mobile View Toggle (List vs Dedicated Map) */}
                <div className="flex rounded-xl bg-[#f3f3f4] p-1 lg:hidden dark:bg-[#1c1c1f]">
                  <button
                    type="button"
                    onClick={() => setResultsMobileTab('list')}
                    className={`min-h-[40px] flex-1 rounded-lg text-xs font-semibold transition-colors ${
                      resultsMobileTab === 'list'
                        ? 'bg-white text-[#1c1c1e] shadow-sm dark:bg-[#2c2c30] dark:text-[#f2f2f4]'
                        : 'text-[#545456] dark:text-[#b4b4b8]'
                    }`}
                  >
                    Itinéraires ({routes.length})
                  </button>
                  <button
                    type="button"
                    onClick={() => setResultsMobileTab('map')}
                    className={`min-h-[40px] flex-1 rounded-lg text-xs font-semibold transition-colors ${
                      resultsMobileTab === 'map'
                        ? 'bg-white text-[#1c1c1e] shadow-sm dark:bg-[#2c2c30] dark:text-[#f2f2f4]'
                        : 'text-[#545456] dark:text-[#b4b4b8]'
                    }`}
                  >
                    Carte &amp; bus
                  </button>
                </div>

                {/* Results Two-Column Layout */}
                <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
                  <div
                    className={`lg:col-span-5 ${
                      resultsMobileTab === 'map' ? 'hidden lg:block' : 'block'
                    }`}
                  >
                    <RoutePlannerPanel
                      resultsOnly
                      filterNote={filterNote}
                      originId={originId}
                      destinationId={destinationId}
                      routes={routes}
                      selectedRouteId={selectedRoute?.id || ''}
                      alightingStopId={alightingStopId}
                      userLocation={userLocation}
                      nearestStops={nearestStops}
                      onRequestLocation={requestUserLocation}
                      onChangeOrigin={setOriginId}
                      onChangeDestination={setDestinationId}
                      onSwap={() => {
                        setOriginId(destinationId);
                        setDestinationId(originId);
                      }}
                      onSelectRoute={setSelectedRouteId}
                      onSelectAlightingStop={handleSelectAlightingStop}
                      onSpeakRoute={handleSpeakRoute}
                      onSpeakPrompt={(text) => speakText(text)}
                      onOpenRoutePlan={() => setRoutePlanOpen(true)}
                      onOpenSimplifiedTrip={() => setSimplifiedTripOpen(true)}
                      nextBus={nextRouteBus}
                      onFollowSegment={handleFollowSegment}
                      trackedSegmentIndex={trackedSegmentIndex}
                      isFollowingBus={followBus}
                    />
                  </div>

                  <div
                    className={`space-y-4 lg:sticky lg:top-20 lg:col-span-7 ${
                      resultsMobileTab === 'list' ? 'hidden lg:block' : 'block'
                    }`}
                  >
                    <InteractiveMap
                      selectedRoute={selectedRoute}
                      originId={originId}
                      destinationId={destinationId}
                      alightingStopId={alightingStopId}
                      activeStopId={inspectedStop.id}
                      telemetryProvider={telemetryProvider}
                      userLocation={userLocation}
                      showAllStops={showAllStopsOnMap}
                      onToggleShowAllStops={() => setShowAllStopsOnMap((v) => !v)}
                      onRequestLocation={() => requestUserLocation(false)}
                      onToggleWatchLocation={toggleWatchLocation}
                      onManualLocationAdjust={handleManualLocationAdjust}
                      onSelectStop={openStopDetailScreen}
                      assignedSegments={assignedSegments}
                      trackedSegmentIndex={trackedSegmentIndex}
                      onChangeTrackedSegment={setTrackedSegmentIndex}
                      followBus={followBus}
                      onChangeFollowBus={setFollowBus}
                      nextRouteBus={nextRouteBus}
                    />

                    <div className="hidden lg:block">
                      <BusSimulationPanel
                        buses={buses}
                        selectedRoute={selectedRoute}
                        onFocusStopId={(stopId) => {
                          const target = getStopById(stopId);
                          if (target) openStopDetailScreen(target);
                        }}
                      />
                    </div>
                  </div>
                </div>
              </div>
            )}
          </>
        )}

        {/* SCREEN 2: Dedicated Live Map & Bus Tracking Page */}
        {activePage === 'carte' && (
          <div className="sotra-page-enter space-y-4">
            <div className="hidden items-end justify-between gap-3 border-b border-[#e2e2e4] pb-3 sm:flex dark:border-[#2c2c30]">
              <div>
                <h1 className="font-display text-2xl font-extrabold tracking-tight text-[#1c1c1e] dark:text-[#f2f2f4]">
                  Carte &amp; suivi des bus
                </h1>
              </div>
              <button
                type="button"
                onClick={() => {
                  navigateToPage('trajet');
                  setTripStep('input');
                }}
                className="sotra-transition inline-flex min-h-[40px] items-center gap-2 rounded-xl bg-[#4e7a14] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4e7a14]/90"
              >
                <Compass className="h-4 w-4" />
                <span>Nouveau trajet</span>
              </button>
            </div>

            <div className="grid grid-cols-1 items-start gap-5 lg:grid-cols-12">
              <div className="lg:col-span-8">
                <InteractiveMap
                  fullViewportMobile
                  selectedRoute={selectedRoute}
                  originId={originId}
                  destinationId={destinationId}
                  alightingStopId={alightingStopId}
                  activeStopId={inspectedStop.id}
                  telemetryProvider={telemetryProvider}
                  userLocation={userLocation}
                  showAllStops={showAllStopsOnMap}
                  onToggleShowAllStops={() => setShowAllStopsOnMap((v) => !v)}
                  onRequestLocation={() => requestUserLocation(false)}
                  onToggleWatchLocation={toggleWatchLocation}
                  onManualLocationAdjust={handleManualLocationAdjust}
                  onSelectStop={openStopDetailScreen}
                  assignedSegments={assignedSegments}
                  trackedSegmentIndex={trackedSegmentIndex}
                  onChangeTrackedSegment={setTrackedSegmentIndex}
                  followBus={followBus}
                  onChangeFollowBus={setFollowBus}
                  nextRouteBus={nextRouteBus}
                />
              </div>
              <div className="lg:col-span-4">
                <BusSimulationPanel
                  buses={buses}
                  selectedRoute={selectedRoute}
                  onFocusStopId={(stopId) => {
                    const target = getStopById(stopId);
                    if (target) openStopDetailScreen(target);
                  }}
                />
              </div>
            </div>
          </div>
        )}

        {/* SCREEN 3: Official SOTRA Lines Directory Page */}
        {activePage === 'lignes' && (
          <div className="sotra-page-enter">
            <LinesDirectorySection
              onLoadLineTrip={(fromId, toId) => {
                setOriginId(fromId);
                setDestinationId(toId);
                setActivePage('trajet');
                setPreviousPage('trajet');
                setTripStep('params');
                window.scrollTo({ top: 0, behavior: 'auto' });
              }}
            />
          </div>
        )}

        {/* SCREEN 4: Discover Stops Photo Gallery Page */}
        {activePage === 'arrets' && (
          <div className="sotra-page-enter">
            <DiscoverStopsGallery
              userCoords={userLocation.coords}
              onRequestLocation={() => requestUserLocation(false)}
              onSelectStop={openStopDetailScreen}
              onOpenLightbox={(stop, index) => setLightboxState({ stop, index })}
            />
          </div>
        )}

        {/* SCREEN 5: Notifications & Preferences Page */}
        {activePage === 'alertes' && (
          <div className="sotra-page-enter">
            <NotificationsCenter
              notifications={notifications}
              prefs={prefs}
              favoriteLines={favoriteLines}
              favoriteStops={favoriteStops}
              onTogglePref={(key) => setPrefs((p) => ({ ...p, [key]: !p[key] }))}
              onToggleFavLine={(code) =>
                setFavoriteLines((prev) =>
                  prev.includes(code) ? prev.filter((c) => c !== code) : [...prev, code]
                )
              }
              onToggleFavStop={(id) =>
                setFavoriteStops((prev) =>
                  prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                )
              }
              onMarkAllRead={() => setNotifications((prev) => prev.map((n) => ({ ...n, read: true })))}
              onClearHistory={() => setNotifications([])}
              onSimulateAlert={handleSimulateAlert}
            />
          </div>
        )}

        {/* SCREEN 6: Dedicated Stop Detail Page */}
        {activePage === 'stop-detail' && (
          <div className="sotra-page-enter mx-auto max-w-4xl space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                onClick={() => navigateToPage(previousPage)}
                className="sotra-transition inline-flex min-h-[42px] items-center gap-2 rounded-xl border border-[#e2e2e4] bg-[#f8f8f8] px-4 py-2 text-xs font-semibold text-[#1c1c1e] hover:border-[#4e7a14] dark:border-[#2c2c30] dark:bg-[#1c1c1f] dark:text-[#f2f2f4]"
              >
                <ArrowLeft className="h-4 w-4" />
                <span>Retour</span>
              </button>

              <button
                type="button"
                onClick={() => {
                  setDestinationId(inspectedStop.id);
                  setActivePage('trajet');
                  setPreviousPage('trajet');
                  setTripStep('params');
                  window.scrollTo({ top: 0, behavior: 'auto' });
                }}
                className="sotra-transition inline-flex min-h-[42px] items-center gap-2 rounded-xl bg-[#4e7a14] px-4 py-2 text-xs font-semibold text-white hover:bg-[#4e7a14]/90"
              >
                <Compass className="h-4 w-4" />
                <span>Aller à cet arrêt</span>
              </button>
            </div>

            <StopDetailSheet
              stop={inspectedStop}
              isFavorite={favoriteStops.includes(inspectedStop.id)}
              isAlightingTarget={alightingStopId === inspectedStop.id}
              activeLineCode={selectedRoute?.segments[0]?.line.code}
              userCoords={userLocation.coords}
              onToggleFavorite={(id) =>
                setFavoriteStops((prev) =>
                  prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]
                )
              }
              onSetAlightingTarget={(id) => setAlightingStopId(id)}
              onSelectStop={(stop) => setInspectedStopId(stop.id)}
              onOpenLightbox={(stop, index) => setLightboxState({ stop, index })}
              onSpeakRecognition={handleSpeakRecognition}
            />
          </div>
        )}
      </main>

      {/* Clean Informative Footer (hidden on mobile map views to preserve screen room) */}
      <footer
        className={`mt-8 border-t border-[#e5dcf5] bg-[#f7f4fc] py-5 text-xs text-[#544b66] dark:border-[#2f2247] dark:bg-[#1a1229] dark:text-[#b9b0cb] ${
          hideFooterOnMobile ? 'hidden md:block' : 'block'
        }`}
      >
        <div className="mx-auto flex max-w-7xl flex-col justify-between gap-2 px-4 sm:flex-row sm:items-center sm:px-6">
          <p>MySotra — Mobilité urbaine à Abidjan · OpenStreetMap</p>
          <p>Suivi des bus simulé</p>
        </div>
      </footer>

      {/* Royal Purple Bottom Tab Bar (Exact visual style from user mockup) */}
      <nav
        className="fixed bottom-0 left-0 right-0 z-40 grid h-[68px] grid-cols-4 divide-x divide-white/15 border-t-[4px] border-[#32bd28] bg-[#4b1c8c] text-white shadow-[0_-6px_20px_rgba(27,16,51,0.28)] md:hidden"
        aria-label="Navigation rapide mobile"
      >
        {navItems.map((item) => {
          const Icon = item.icon;
          const active = isTabActive(item.id);
          return (
            <button
              key={item.id}
              type="button"
              onClick={() => handleNavClick(item.id)}
              className={`relative flex flex-col items-center justify-center gap-1 text-[11px] font-semibold transition-colors ${
                active ? 'text-[#49e33b]' : 'text-white/90 hover:text-white'
              }`}
            >
              <span className="relative">
                <Icon className="h-5 w-5" />
                {item.id === 'alertes' && unreadCount > 0 && (
                  <span className="absolute -right-1.5 -top-1 flex size-2.5 rounded-full bg-[#ff3b30] ring-2 ring-[#4b1c8c]" />
                )}
              </span>
              <span className="truncate">{item.label}</span>
              {active && (
                <span
                  className="absolute bottom-1.5 h-0.5 w-10 rounded-full bg-[#49e33b]"
                  aria-hidden="true"
                />
              )}
            </button>
          );
        })}
      </nav>

      {/* Voice Assistant Modal */}
      <VoiceAssistantModal
        isOpen={voiceOpen}
        onClose={() => setVoiceOpen(false)}
        selectedRoute={selectedRoute}
        alightingStop={alightingStop}
        autoAnnounce={prefs.voiceAutoAnnounce}
        onToggleAutoAnnounce={() =>
          setPrefs((p) => ({ ...p, voiceAutoAnnounce: !p.voiceAutoAnnounce }))
        }
        lastSpokenText={lastSpokenText}
        onSpeak={speakText}
        onStopSpeaking={stopSpeaking}
        onConfirmOrigin={(id) => {
          setOriginId(id);
          setActivePage('trajet');
          setTripStep('params');
        }}
        onConfirmDestination={(id) => {
          setDestinationId(id);
          setActivePage('trajet');
          setTripStep('params');
        }}
      />

      {/* Route Plan Modal */}
      <RoutePlanModal
        isOpen={routePlanOpen}
        onClose={() => setRoutePlanOpen(false)}
        route={selectedRoute}
        originStop={originStop}
        destinationStop={destinationStop}
        alightingStop={alightingStop}
        onSelectAlightingStop={handleSelectAlightingStop}
        onSpeakPlan={(text) => speakText(text)}
      />

      {/* Live Approach Notification Toast Banner */}
      {approachToast && (
        <div
          role="alert"
          aria-live="assertive"
          className="sotra-toast-in fixed left-3 right-3 top-3 z-50 mx-auto max-w-md rounded-2xl border-2 border-[#49e33b] bg-[#1b1033] p-3.5 text-white shadow-[0_14px_36px_rgba(27,16,51,0.5)] sm:left-1/2 sm:right-auto sm:top-5 sm:w-full sm:-translate-x-1/2"
        >
          <div className="flex items-start gap-3">
            <span className="sotra-pulse-ring flex size-10 shrink-0 items-center justify-center rounded-xl bg-[#158a1c] text-white">
              <Bell className="h-5 w-5" />
            </span>
            <div className="min-w-0 flex-1">
              <p className="font-display text-sm font-extrabold text-[#49e33b]">
                Bus {approachToast.lineCode} presque arrivé !
              </p>
              <p className="mt-0.5 text-xs leading-snug text-white/95">
                <strong>~{approachToast.etaToUserMin} min</strong> vers {approachToast.boardingName}.
                Préparez votre carte ou votre monnaie !
              </p>
              <p className="mt-1 inline-flex items-center gap-1 text-[11px] font-medium text-[#d6bcfa]">
                <CreditCard className="h-3 w-3 shrink-0" />
                <span>{approachToast.paymentText}</span>
              </p>
              <p className="mt-0.5 text-[11px] text-white/80">
                Arrivée finale estimée : <strong>~{approachToast.etaToDestinationMin} min</strong> (simulé)
              </p>
              <div className="mt-2 flex flex-wrap gap-1.5">
                <button
                  type="button"
                  onClick={() => {
                    setApproachToast(null);
                    setSimplifiedTripOpen(true);
                  }}
                  className="sotra-transition inline-flex min-h-[30px] items-center gap-1 rounded-full bg-[#49e33b] px-3 py-1 text-[11px] font-extrabold text-[#1b1033] hover:bg-[#3cd12f]"
                >
                  <ListOrdered className="h-3 w-3" />
                  Trajet simplifié
                </button>
                <button
                  type="button"
                  onClick={() => setApproachToast(null)}
                  className="sotra-transition inline-flex min-h-[30px] items-center rounded-full bg-white/15 px-3 py-1 text-[11px] font-semibold text-white hover:bg-white/25"
                >
                  Compris
                </button>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setApproachToast(null)}
              aria-label="Fermer la notification"
              className="flex size-7 shrink-0 items-center justify-center rounded-lg bg-white/10 text-white hover:bg-white/20"
            >
              <X className="h-4 w-4" />
            </button>
          </div>
        </div>
      )}

      {/* Floating Bus-Logo Help Button ("Aide") */}
      <FloatingHelpBusButton
        onClick={() => setHelpOpen(true)}
        hasApproachAlert={Boolean(approachToast)}
      />

      {/* Simplified Step-by-Step Trip Modal */}
      <SimplifiedTripModal
        isOpen={simplifiedTripOpen}
        onClose={() => setSimplifiedTripOpen(false)}
        route={selectedRoute}
        originStop={originStop}
        destinationStop={destinationStop}
        alightingStop={alightingStop}
        nextBus={nextRouteBus}
        userLocation={userLocation}
        onSpeak={(text) => speakText(text)}
        onOpenMap={() => {
          setSimplifiedTripOpen(false);
          setActivePage('trajet');
          setTripStep('results');
          setResultsMobileTab('map');
          window.scrollTo({ top: 0, behavior: 'smooth' });
        }}
        onSelectStop={(stop) => {
          setSimplifiedTripOpen(false);
          openStopDetailScreen(stop);
        }}
      />

      {/* Animated Bus Mascot Help & Voice Assistant Modal */}
      <HelpAssistantModal
        isOpen={helpOpen}
        onClose={() => setHelpOpen(false)}
        selectedRoute={selectedRoute}
        originStop={originStop}
        destinationStop={destinationStop}
        alightingStop={alightingStop}
        nextBus={nextRouteBus}
        userLocation={userLocation}
        onSpeak={speakText}
        onStopSpeaking={stopSpeaking}
        onOpenSimplifiedTrip={() => {
          setHelpOpen(false);
          setSimplifiedTripOpen(true);
        }}
        onConfirmDestination={(id) => {
          setDestinationId(id);
          setHelpOpen(false);
          setActivePage('trajet');
          setTripStep('params');
          window.scrollTo({ top: 0, behavior: 'auto' });
        }}
      />

      {/* Fullscreen Photo Lightbox */}
      {lightboxState && (
        <FullscreenLightbox
          photos={lightboxState.stop.photos}
          currentIndex={lightboxState.index}
          stopName={lightboxState.stop.name}
          commune={lightboxState.stop.commune}
          onClose={() => setLightboxState(null)}
          onChangeIndex={(idx) => setLightboxState((s) => (s ? { ...s, index: idx } : null))}
        />
      )}
    </div>
  );
}
