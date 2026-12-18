import React, { useEffect, useRef, useState } from 'react';
import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import {
  ChevronDown,
  ChevronUp,
  Compass,
  Crosshair,
  Eye,
  Layers,
  LocateFixed,
  MapPin,
  Navigation,
  SlidersHorizontal,
  X,
} from 'lucide-react';
import { BUS_STOPS } from '../data/sotraData';
import { getSegmentPath } from '../data/routeGeometries';
import type { SimulatedTelemetryProvider } from '../services/busSimulation';
import { getStopById } from '../services/routingEngine';
import type { BusStop, RouteOption, SimulatedBus, UserLocationState } from '../types/sotra';
import { computeBusJourneyEta } from '../utils/busEta';
import { getVehicleSvgMarkup } from './SotraVehicleIcon';

export interface AssignedRouteSegment {
  stepNumber: number;
  lineCode: string;
  lineColor: string;
  fromStopId: string;
  toStopId: string;
  busId: string;
}

interface InteractiveMapProps {
  selectedRoute?: RouteOption;
  originId: string;
  destinationId: string;
  alightingStopId: string;
  activeStopId: string | null;
  telemetryProvider: SimulatedTelemetryProvider;
  userLocation: UserLocationState;
  showAllStops: boolean;
  onToggleShowAllStops: () => void;
  onRequestLocation: () => void;
  onToggleWatchLocation: () => void;
  onManualLocationAdjust: (coords: [number, number]) => void;
  onSelectStop: (stop: BusStop) => void;
  fullViewportMobile?: boolean;
  assignedSegments?: AssignedRouteSegment[];
  trackedSegmentIndex?: number;
  onChangeTrackedSegment?: (idx: number) => void;
  followBus?: boolean;
  onChangeFollowBus?: (active: boolean) => void;
  nextRouteBus?: SimulatedBus | null;
}

const ABIDJAN_CENTER: [number, number] = [5.335, -4.01];

interface TrackedBusMarker {
  marker: L.Marker;
  onRoute: boolean;
  popupKey: string;
  headingDeg: number;
}

function buildBusPopupHtml(
  bus: SimulatedBus,
  selectedRoute?: RouteOption,
  originId?: string,
  destinationId?: string,
  userCoords?: [number, number] | null
): string {
  const modeLabel =
    bus.mode === 'lagunaire'
      ? 'Bateau-bus lagunaire'
      : bus.mode === 'express'
      ? 'Ligne Express'
      : bus.mode === 'navette'
      ? 'Navette'
      : 'Monbus SOTRA';

  const eta = computeBusJourneyEta(
    bus,
    selectedRoute,
    originId || '',
    destinationId || '',
    userCoords
  );

  const approachBanner = eta.isApproachingUser
    ? `<div style="margin:6px 0;padding:6px 8px;border-radius:8px;background:#eaf8e8;border:1.5px solid #158a1c;color:#14532d;font-size:11px;font-weight:700;">
        Presque arrivé ! Préparez votre carte ou votre monnaie.
      </div>`
    : '';

  const boardingLabel = eta.boardingStop ? eta.boardingStop.name : 'Votre position';
  const destLabel = eta.destinationStop ? eta.destinationStop.name : bus.destinationName;

  return `<div style="min-width:240px;max-width:270px;font-size:12px;line-height:1.45;">
    <div style="display:flex;align-items:center;gap:8px;margin-bottom:6px;">
      <span style="display:inline-flex;align-items:center;gap:5px;background:${bus.lineColor};color:#ffffff;padding:3px 8px;border-radius:7px;font-family:'JetBrains Mono',monospace;font-size:11px;font-weight:700;flex-shrink:0;">
        ${getVehicleSvgMarkup(bus.mode, 13)}
        <span>${bus.lineCode}</span>
      </span>
      <div style="min-width:0;">
        <div style="font-weight:700;font-size:13px;line-height:1.2;">→ ${bus.destinationName}</div>
        <div style="font-size:10px;color:#64748b;font-weight:600;">${modeLabel} · ${eta.fareFcfa} FCFA</div>
      </div>
    </div>
    ${approachBanner}
    <div style="display:grid;grid-template-columns:1fr 1fr;gap:6px;margin:6px 0;">
      <div style="padding:6px 7px;border-radius:8px;background:#f1ecfa;border:1px solid #d6bcfa;">
        <div style="font-size:9.5px;color:#4b1c8c;font-weight:700;text-transform:uppercase;">Vers vous</div>
        <div style="font-family:'JetBrains Mono',monospace;font-size:15px;font-weight:800;color:#4b1c8c;">~${eta.etaToUserMin} min</div>
        <div style="font-size:9.5px;color:#544b66;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${boardingLabel}</div>
      </div>
      <div style="padding:6px 7px;border-radius:8px;background:#eaf8e8;border:1px solid #86efac;">
        <div style="font-size:9.5px;color:#158a1c;font-weight:700;text-transform:uppercase;">Arrivée finale</div>
        <div style="font-family:'JetBrains Mono',monospace;font-size:15px;font-weight:800;color:#158a1c;">~${eta.etaToDestinationMin} min</div>
        <div style="font-size:9.5px;color:#166534;white-space:nowrap;overflow:hidden;text-overflow:ellipsis;">${destLabel}</div>
      </div>
    </div>
    <div><strong>Prochain arrêt :</strong> ${bus.nextStopName} (~${bus.etaMinutes} min)</div>
    <div><strong>Paiement :</strong> ${eta.paymentMethodsText}</div>
    <div><strong>Affluence simulée :</strong> ${bus.occupancy}</div>
    <div style="margin-top:6px;padding-top:5px;border-top:1px solid rgba(148,163,184,0.3);font-size:10.5px;color:#b45309;">
      ${bus.dataSourceLabel}
    </div>
  </div>`;
}

function createBusDivIcon(
  bus: SimulatedBus,
  onRoute: boolean,
  isTracked: boolean,
  stepNumber?: number
): L.DivIcon {
  const opacity = isTracked ? 1 : onRoute ? 0.96 : 0.46;
  const scale = isTracked ? 1.14 : onRoute ? 1 : 0.85;
  const heading = Math.round(bus.headingDeg);
  const haloShadow = isTracked
    ? `0 0 0 5px rgba(21,138,28,0.32), 0 0 0 9px rgba(75,28,140,0.22), 0 6px 16px rgba(27,16,51,0.42)`
    : onRoute
    ? `0 0 0 3px rgba(75,28,140,0.20), 0 4px 12px rgba(15,23,42,0.30)`
    : `0 2px 6px rgba(15,23,42,0.25)`;

  const stepBadgeHtml =
    stepNumber !== undefined
      ? `<div style="position:absolute;right:2px;top:0;width:16px;height:16px;border-radius:9999px;background:#4b1c8c;border:1.5px solid #ffffff;color:#ffffff;font-family:'Plus Jakarta Sans',sans-serif;font-size:9px;font-weight:800;display:flex;align-items:center;justify-content:center;box-shadow:0 2px 5px rgba(0,0,0,0.3);">${stepNumber}</div>`
      : '';

  return L.divIcon({
    className: 'sotra-sim-bus',
    html: `<div style="position:relative;width:44px;height:48px;opacity:${opacity};transform:scale(${scale});transform-origin:22px 20px;pointer-events:auto;">
      <div data-bus-heading="true" style="position:absolute;left:2px;top:0;width:40px;height:40px;transform:rotate(${heading}deg);pointer-events:none;">
        <svg width="12" height="8" viewBox="0 0 12 8" style="position:absolute;left:50%;top:-1px;transform:translateX(-50%);filter:drop-shadow(0 1px 2px rgba(0,0,0,0.35));" aria-hidden="true">
          <path d="M6 0.5L11 7H1L6 0.5Z" fill="${isTracked ? '#158a1c' : bus.lineColor}" stroke="#ffffff" stroke-width="1.4" stroke-linejoin="round"/>
        </svg>
      </div>
      <div style="position:absolute;left:8px;top:6px;width:28px;height:28px;border-radius:9999px;background:#ffffff;border:2.5px solid ${isTracked ? '#158a1c' : bus.lineColor};box-shadow:${haloShadow};display:flex;align-items:center;justify-content:center;color:${isTracked ? '#158a1c' : bus.lineColor};">
        ${getVehicleSvgMarkup(bus.mode, 15)}
      </div>
      ${stepBadgeHtml}
      <div style="position:absolute;left:50%;top:31px;transform:translateX(-50%);background:${isTracked ? '#158a1c' : bus.lineColor};color:#ffffff;border:1.5px solid #ffffff;border-radius:5px;padding:0 5px;height:15px;display:inline-flex;align-items:center;justify-content:center;font-family:'JetBrains Mono',monospace;font-size:9.5px;font-weight:700;letter-spacing:-0.02em;line-height:1;white-space:nowrap;box-shadow:0 2px 5px rgba(15,23,42,0.3);">
        ${bus.lineCode}
      </div>
    </div>`,
    iconSize: [44, 48],
    iconAnchor: [22, 20],
  });
}

export const InteractiveMap: React.FC<InteractiveMapProps> = ({
  selectedRoute,
  originId,
  destinationId,
  alightingStopId,
  activeStopId,
  telemetryProvider,
  userLocation,
  showAllStops,
  onToggleShowAllStops,
  onRequestLocation,
  onToggleWatchLocation,
  onManualLocationAdjust,
  onSelectStop,
  fullViewportMobile = false,
  assignedSegments = [],
  trackedSegmentIndex = 0,
  onChangeTrackedSegment,
  followBus: controlledFollowBus,
  onChangeFollowBus,
  nextRouteBus = null,
}) => {
  const containerRef = useRef<HTMLDivElement | null>(null);
  const mapRef = useRef<L.Map | null>(null);
  const routeLayerRef = useRef<L.LayerGroup | null>(null);
  const stopLayerRef = useRef<L.LayerGroup | null>(null);
  const busLayerRef = useRef<L.LayerGroup | null>(null);
  const busMarkersRef = useRef<Map<string, TrackedBusMarker & { isTracked?: boolean; stepNumber?: number }>>(new Map());
  const userMarkerRef = useRef<L.Marker | null>(null);
  const userCircleRef = useRef<L.Circle | null>(null);

  const [showBuses, setShowBuses] = useState(true);
  const [pinMode, setPinMode] = useState(false);
  const [optionsOpen, setOptionsOpen] = useState(false);
  const [mobileSelectedBus, setMobileSelectedBus] = useState<SimulatedBus | null>(null);
  const [mobileCardExpanded, setMobileCardExpanded] = useState(false);
  const [internalFollowBus, setInternalFollowBus] = useState(false);
  const followBus = controlledFollowBus ?? internalFollowBus;
  const setFollowBus = (next: boolean) => {
    if (onChangeFollowBus) onChangeFollowBus(next);
    else setInternalFollowBus(next);
  };

  const activeAssigned = assignedSegments[trackedSegmentIndex] || assignedSegments[0] || null;
  const trackedBusId = activeAssigned?.busId || nextRouteBus?.id || null;

  // Refs so 60fps subscriber sees latest filter/tracking state without tearing down RAF subscription
  const showBusesRef = useRef(showBuses);
  const showAllStopsRef = useRef(showAllStops);
  const activeLinesRef = useRef<Set<string>>(new Set());
  const pinModeRef = useRef(pinMode);
  const manualAdjustRef = useRef(onManualLocationAdjust);
  const followBusRef = useRef(followBus);
  const trackedBusIdRef = useRef<string | null>(trackedBusId);
  const stepByBusIdRef = useRef<Map<string, number>>(new Map());
  const onChangeFollowBusRef = useRef(onChangeFollowBus);
  const selectedRouteRef = useRef<RouteOption | undefined>(selectedRoute);
  const originIdRef = useRef<string>(originId);
  const destinationIdRef = useRef<string>(destinationId);
  const userCoordsRef = useRef<[number, number] | null>(userLocation.coords);
  const mobileSelectedBusIdRef = useRef<string | null>(null);
  const lastMobileBusSyncRef = useRef<number>(0);

  useEffect(() => {
    showBusesRef.current = showBuses;
  }, [showBuses]);

  useEffect(() => {
    showAllStopsRef.current = showAllStops;
  }, [showAllStops]);

  useEffect(() => {
    activeLinesRef.current = new Set(selectedRoute?.segments.map((s) => s.line.code) ?? []);
    selectedRouteRef.current = selectedRoute;
  }, [selectedRoute]);

  useEffect(() => {
    originIdRef.current = originId;
  }, [originId]);

  useEffect(() => {
    destinationIdRef.current = destinationId;
  }, [destinationId]);

  useEffect(() => {
    userCoordsRef.current = userLocation.coords;
  }, [userLocation.coords]);

  useEffect(() => {
    pinModeRef.current = pinMode;
  }, [pinMode]);

  useEffect(() => {
    manualAdjustRef.current = onManualLocationAdjust;
  }, [onManualLocationAdjust]);

  useEffect(() => {
    followBusRef.current = followBus;
  }, [followBus]);

  useEffect(() => {
    trackedBusIdRef.current = trackedBusId;
  }, [trackedBusId]);

  useEffect(() => {
    const map = new Map<string, number>();
    assignedSegments.forEach((seg) => map.set(seg.busId, seg.stepNumber));
    stepByBusIdRef.current = map;
  }, [assignedSegments]);

  useEffect(() => {
    onChangeFollowBusRef.current = onChangeFollowBus;
  }, [onChangeFollowBus]);

  // Initialize Leaflet map once
  useEffect(() => {
    if (!containerRef.current || mapRef.current) return;

    const map = L.map(containerRef.current, {
      center: ABIDJAN_CENTER,
      zoom: 12,
      zoomControl: true,
    });

    L.tileLayer('https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png', {
      attribution: '&copy; OpenStreetMap contributors',
      maxZoom: 19,
    }).addTo(map);

    routeLayerRef.current = L.layerGroup().addTo(map);
    stopLayerRef.current = L.layerGroup().addTo(map);
    busLayerRef.current = L.layerGroup().addTo(map);
    mapRef.current = map;

    map.on('click', (e: L.LeafletMouseEvent) => {
      if (pinModeRef.current) {
        manualAdjustRef.current([e.latlng.lat, e.latlng.lng]);
        setPinMode(false);
        return;
      }
      if (mobileSelectedBusIdRef.current) {
        mobileSelectedBusIdRef.current = null;
        setMobileSelectedBus(null);
        setMobileCardExpanded(false);
      }
    });

    // Stop camera auto-follow if the user manually pans the map
    map.on('dragstart', () => {
      if (followBusRef.current) {
        followBusRef.current = false;
        if (onChangeFollowBusRef.current) onChangeFollowBusRef.current(false);
        else setInternalFollowBus(false);
      }
    });

    const handleResize = () => map.invalidateSize();
    window.addEventListener('resize', handleResize);
    const resizeObserver =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(() => map.invalidateSize())
        : null;
    if (resizeObserver && containerRef.current) {
      resizeObserver.observe(containerRef.current);
    }
    setTimeout(() => map.invalidateSize(), 180);

    return () => {
      window.removeEventListener('resize', handleResize);
      resizeObserver?.disconnect();
      busMarkersRef.current.clear();
      userMarkerRef.current = null;
      userCircleRef.current = null;
      map.remove();
      mapRef.current = null;
    };
  }, []);

  // Toggle crosshair cursor when manual pin mode is active
  useEffect(() => {
    const el = containerRef.current;
    if (!el) return;
    el.style.cursor = pinMode ? 'crosshair' : '';
  }, [pinMode]);

  // Draw selected route polyline following real Abidjan roads (OSRM) or lagoon channels
  useEffect(() => {
    const map = mapRef.current;
    const layer = routeLayerRef.current;
    if (!map || !layer) return;

    layer.clearLayers();
    if (!selectedRoute) return;

    const allPoints: L.LatLngExpression[] = [];

    selectedRoute.segments.forEach((seg, segIdx) => {
      const roadCoords: [number, number][] = [];
      for (let i = 0; i < seg.stopIds.length - 1; i++) {
        const stopA = getStopById(seg.stopIds[i]);
        const stopB = getStopById(seg.stopIds[i + 1]);
        if (!stopA || !stopB) continue;
        const legPath = getSegmentPath(seg.line.code, stopA.id, stopB.id, stopA.coords, stopB.coords);
        if (roadCoords.length > 0 && legPath.length > 0) {
          roadCoords.push(...legPath.slice(1));
        } else {
          roadCoords.push(...legPath);
        }
      }

      if (roadCoords.length >= 2) {
        roadCoords.forEach((c) => allPoints.push(c));
        L.polyline(roadCoords, {
          color: '#ffffff',
          weight: 8,
          opacity: 0.85,
          lineJoin: 'round',
          lineCap: 'round',
        }).addTo(layer);

        L.polyline(roadCoords, {
          color: seg.line.color,
          weight: 5,
          opacity: 0.96,
          lineJoin: 'round',
          lineCap: 'round',
          dashArray: seg.line.mode === 'lagunaire' ? '8 6' : undefined,
        })
          .bindTooltip(
            selectedRoute.segments.length > 1
              ? `Étape ${segIdx + 1} · Ligne ${seg.line.code} (${seg.line.name})`
              : `Ligne ${seg.line.code} · ${seg.line.name}`,
            { sticky: true }
          )
          .addTo(layer);

        // Place a clear numbered segment pill at the midpoint of each leg when transfers exist
        if (selectedRoute.segments.length > 1) {
          const midPt = roadCoords[Math.floor(roadCoords.length / 2)];
          L.marker(midPt, {
            interactive: false,
            zIndexOffset: 450,
            icon: L.divIcon({
              className: 'sotra-leg-number',
              html: `<div style="display:inline-flex;align-items:center;gap:4px;background:${seg.line.color};color:#ffffff;border:2px solid #ffffff;border-radius:9999px;padding:1px 7px;font-family:'Plus Jakarta Sans',sans-serif;font-size:10px;font-weight:800;white-space:nowrap;box-shadow:0 2px 8px rgba(27,16,51,0.35);">
                <span>${segIdx + 1}</span>
                <span style="opacity:0.8;">·</span>
                <span style="font-family:'JetBrains Mono',monospace;">${seg.line.code}</span>
              </div>`,
              iconSize: [52, 20],
              iconAnchor: [26, 10],
            }),
          }).addTo(layer);
        }
      }
    });

    // Draw numbered transfer badges ("Correspondance 1", "2", ...) at every hub where lines change
    if (selectedRoute.segments.length > 1) {
      for (let i = 1; i < selectedRoute.segments.length; i++) {
        const prevSeg = selectedRoute.segments[i - 1];
        const nextSeg = selectedRoute.segments[i];
        const hubStop = getStopById(nextSeg.fromStopId);
        if (!hubStop) continue;
        L.marker(hubStop.coords, {
          zIndexOffset: 760,
          icon: L.divIcon({
            className: 'sotra-transfer-badge',
            html: `<div style="position:relative;display:flex;align-items:center;justify-content:center;width:26px;height:26px;border-radius:9999px;background:#4b1c8c;border:2.5px solid #ffffff;color:#ffffff;font-family:'Plus Jakarta Sans',sans-serif;font-size:12px;font-weight:800;box-shadow:0 3px 10px rgba(75,28,140,0.45);">
              ${i}
              <span style="position:absolute;left:50%;top:calc(100% + 4px);transform:translateX(-50%);background:#4b1c8c;color:#ffffff;font-size:9.5px;font-weight:700;padding:1px 6px;border-radius:4px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.25);">Corresp. ${i}</span>
            </div>`,
            iconSize: [26, 26],
            iconAnchor: [13, 13],
          }),
        })
          .bindTooltip(
            `Correspondance ${i} · ${hubStop.name}<br/>Descendre de Ligne ${prevSeg.line.code} → Prendre Ligne ${nextSeg.line.code}`,
            { direction: 'top', offset: [0, -14] }
          )
          .addTo(layer);
      }
    }

    if (allPoints.length >= 2 && !followBusRef.current) {
      map.fitBounds(L.latLngBounds(allPoints), { padding: [46, 46], maxZoom: 14 });
    }
  }, [selectedRoute]);

  // Draw stops & gares
  useEffect(() => {
    const layer = stopLayerRef.current;
    if (!layer) return;
    layer.clearLayers();

    const routeStopIds = new Set(selectedRoute?.allStopIds ?? []);

    BUS_STOPS.forEach((stop) => {
      const isRouteStop = routeStopIds.has(stop.id);
      if (!showAllStops && selectedRoute && !isRouteStop) return;

      const isOrigin = stop.id === originId;
      const isDest = stop.id === destinationId;
      const isAlighting = stop.id === alightingStopId;
      const isSelected = stop.id === activeStopId;
      const isHub = stop.type === 'gare' || stop.type === 'lagunaire' || stop.type === 'terminus';

      let fill = '#334155';
      const border = '#ffffff';
      let size = isHub ? 14 : 10;
      let labelText = '';

      if (isOrigin) {
        fill = '#059669';
        size = 16;
        labelText = 'Départ';
      } else if (isAlighting) {
        fill = '#d97706';
        size = 18;
        labelText = 'Descente';
      } else if (isDest) {
        fill = '#dc2626';
        size = 16;
        labelText = 'Arrivée';
      } else if (isRouteStop) {
        fill = '#0f766e';
        size = 13;
      } else if (isHub) {
        fill = '#1e293b';
      }

      const ringHtml = isAlighting
        ? `<span style="position:absolute;inset:-6px;border-radius:9999px;border:2.5px solid #f59e0b;opacity:0.9;"></span>`
        : isSelected
        ? `<span style="position:absolute;inset:-5px;border-radius:9999px;border:2px solid #10b981;"></span>`
        : '';

      const shapeRadius = isHub ? '4px' : '9999px';
      const tagHtml = labelText
        ? `<span style="position:absolute;left:50%;bottom:calc(100% + 6px);transform:translateX(-50%);background:#0f172a;color:#fff;font-size:10px;font-weight:700;padding:1px 6px;border-radius:4px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.25);">${labelText}</span>`
        : '';

      const icon = L.divIcon({
        className: 'sotra-stop-marker',
        html: `<div style="position:relative;width:${size}px;height:${size}px;background:${fill};border:2.5px solid ${border};border-radius:${shapeRadius};box-shadow:0 2px 6px rgba(0,0,0,0.35);cursor:pointer;">${ringHtml}${tagHtml}</div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
      });

      const marker = L.marker(stop.coords, {
        icon,
        zIndexOffset: isAlighting || isOrigin || isDest ? 600 : isHub ? 300 : 100,
      });

      const primaryPhoto = stop.photos[0];
      const photoHtml = primaryPhoto
        ? `<div style="display:flex;align-items:center;gap:8px;max-width:250px;">
            <img src="${primaryPhoto.url}" alt="${stop.name}" onerror="this.style.display='none'" style="width:58px;height:44px;object-fit:cover;border-radius:6px;flex-shrink:0;border:1px solid rgba(148,163,184,0.35);" />
            <div style="min-width:0;">
              <strong style="display:block;font-size:12px;line-height:1.25;">${stop.name}</strong>
              <span style="display:block;font-size:11px;color:#64748b;">${stop.commune} · Lignes ${stop.lines.join(', ')}</span>
              <span style="display:block;font-size:10px;color:${primaryPhoto.kind === 'exact' ? '#059669' : '#d97706'};font-weight:600;margin-top:1px;">
                ${primaryPhoto.kind === 'exact' ? 'Photo du lieu' : 'Repère à proximité'} · Cliquer pour fiche
              </span>
            </div>
          </div>`
        : `<div style="font-size:12px;max-width:220px;">
            <strong>${stop.name}</strong><br/>
            <span style="color:#64748b;">${stop.commune} · Lignes ${stop.lines.join(', ')}</span><br/>
            <span style="font-size:10px;color:#94a3b8;">Photo de cet arrêt indisponible · Cliquer pour fiche</span>
          </div>`;

      marker.bindTooltip(photoHtml, { direction: 'top', offset: [0, -8] });

      marker.on('click', () => {
        if (pinModeRef.current) {
          manualAdjustRef.current(stop.coords);
          setPinMode(false);
          return;
        }
        onSelectStop(stop);
      });

      marker.addTo(layer);
    });
  }, [activeStopId, alightingStopId, destinationId, onSelectStop, originId, selectedRoute, showAllStops]);

  // Smooth 60fps bus marker updates in-place (zero clearLayers flicker)
  useEffect(() => {
    const busLayer = busLayerRef.current;
    if (!busLayer) return;

    const updateBusMarkers = (buses: SimulatedBus[]) => {
      if (!showBusesRef.current) {
        busMarkersRef.current.forEach(({ marker }) => {
          if (busLayer.hasLayer(marker)) busLayer.removeLayer(marker);
        });
        return;
      }

      const activeLineCodes = activeLinesRef.current;
      const allowAll = showAllStopsRef.current;
      const visibleIds = new Set<string>();

      for (const bus of buses) {
        const isTracked = bus.id === trackedBusIdRef.current;
        const onRoute =
          isTracked || activeLineCodes.size === 0 || activeLineCodes.has(bus.lineCode);
        if (!onRoute && !allowAll) continue;
        if (!onRoute && !bus.id.endsWith('-A')) continue;
        visibleIds.add(bus.id);

        const stepNum =
          assignedSegments.length > 1 || stepByBusIdRef.current.size > 1
            ? stepByBusIdRef.current.get(bus.id)
            : undefined;

        const etaInfo = computeBusJourneyEta(
          bus,
          selectedRouteRef.current,
          originIdRef.current,
          destinationIdRef.current,
          userCoordsRef.current
        );
        const existing = busMarkersRef.current.get(bus.id);
        const popupKey = `${bus.nextStopId}|${bus.etaMinutes}|${etaInfo.etaToUserMin}|${etaInfo.etaToDestinationMin}|${bus.direction}|${bus.occupancy}`;

        if (!existing) {
          const busIcon = createBusDivIcon(bus, onRoute, isTracked, stepNum);
          const marker = L.marker(bus.coords, {
            icon: busIcon,
            zIndexOffset: isTracked ? 900 : onRoute ? 500 : 200,
          });
          marker.bindPopup(
            buildBusPopupHtml(
              bus,
              selectedRouteRef.current,
              originIdRef.current,
              destinationIdRef.current,
              userCoordsRef.current
            ),
            { maxWidth: 270, autoPanPadding: [24, 24] }
          );
          marker.on('click', () => {
            if (typeof window !== 'undefined' && window.innerWidth < 640) {
              marker.closePopup();
              mobileSelectedBusIdRef.current = bus.id;
              setMobileSelectedBus(bus);
              setMobileCardExpanded(false);
            }
          });
          marker.addTo(busLayer);
          busMarkersRef.current.set(bus.id, {
            marker,
            onRoute,
            isTracked,
            stepNumber: stepNum,
            popupKey,
            headingDeg: Math.round(bus.headingDeg),
          });
        } else {
          if (!busLayer.hasLayer(existing.marker)) {
            existing.marker.addTo(busLayer);
          }
          existing.marker.setLatLng(bus.coords);

          if (
            existing.onRoute !== onRoute ||
            existing.isTracked !== isTracked ||
            existing.stepNumber !== stepNum
          ) {
            existing.marker.setIcon(createBusDivIcon(bus, onRoute, isTracked, stepNum));
            existing.marker.setZIndexOffset(isTracked ? 900 : onRoute ? 500 : 200);
            existing.onRoute = onRoute;
            existing.isTracked = isTracked;
            existing.stepNumber = stepNum;
            existing.headingDeg = Math.round(bus.headingDeg);
          } else {
            const nextHeading = Math.round(bus.headingDeg);
            if (Math.abs(nextHeading - existing.headingDeg) >= 2) {
              const headingEl = existing.marker
                .getElement()
                ?.querySelector<HTMLElement>('[data-bus-heading="true"]');
              if (headingEl) {
                headingEl.style.transform = `rotate(${nextHeading}deg)`;
                existing.headingDeg = nextHeading;
              }
            }
          }

          if (existing.popupKey !== popupKey) {
            existing.marker.setPopupContent(
              buildBusPopupHtml(
                bus,
                selectedRouteRef.current,
                originIdRef.current,
                destinationIdRef.current,
                userCoordsRef.current
              )
            );
            existing.popupKey = popupKey;
          }
        }

        // Keep mobile selected bus info synced at ~1Hz so ETA stays fresh without extra renders
        if (mobileSelectedBusIdRef.current === bus.id) {
          const now = Date.now();
          if (now - lastMobileBusSyncRef.current > 900) {
            lastMobileBusSyncRef.current = now;
            setMobileSelectedBus(bus);
          }
        }

        // Smooth 60fps camera tracking along the exact programmed bus path
        if (followBusRef.current && isTracked && mapRef.current) {
          mapRef.current.panTo(bus.coords, { animate: false });
        }
      }

      // Hide markers not visible under current filter
      busMarkersRef.current.forEach(({ marker }, id) => {
        if (!visibleIds.has(id) && busLayer.hasLayer(marker)) {
          busLayer.removeLayer(marker);
        }
      });
    };

    const unsubscribe = telemetryProvider.subscribeSmooth(updateBusMarkers);
    return unsubscribe;
  }, [assignedSegments.length, telemetryProvider]);

  // Trigger immediate visibility refresh when showBuses / showAllStops / selectedRoute change
  useEffect(() => {
    const busLayer = busLayerRef.current;
    if (!busLayer) return;
    if (!showBuses) {
      busMarkersRef.current.forEach(({ marker }) => {
        if (busLayer.hasLayer(marker)) busLayer.removeLayer(marker);
      });
    }
  }, [showBuses, showAllStops, selectedRoute]);

  // Persistent draggable user geolocation marker & accuracy circle
  useEffect(() => {
    const map = mapRef.current;
    if (!map) return;

    if (!userLocation.coords) {
      if (userMarkerRef.current) {
        map.removeLayer(userMarkerRef.current);
        userMarkerRef.current = null;
      }
      if (userCircleRef.current) {
        map.removeLayer(userCircleRef.current);
        userCircleRef.current = null;
      }
      return;
    }

    const accuracy = userLocation.accuracyMeters;
    if (accuracy && accuracy <= 3000) {
      if (!userCircleRef.current) {
        userCircleRef.current = L.circle(userLocation.coords, {
          radius: accuracy,
          color: '#2563eb',
          weight: 1,
          fillColor: '#3b82f6',
          fillOpacity: 0.14,
        }).addTo(map);
      } else {
        userCircleRef.current.setLatLng(userLocation.coords);
        userCircleRef.current.setRadius(accuracy);
      }
    } else if (userCircleRef.current) {
      map.removeLayer(userCircleRef.current);
      userCircleRef.current = null;
    }

    const sourceLabel =
      userLocation.source === 'manual'
        ? 'Position ajustée manuellement'
        : userLocation.refining
        ? 'Affinage GPS en cours...'
        : 'Position GPS appareil';

    const popupHtml = `<div style="font-size:12px;line-height:1.45;">
      <strong>${sourceLabel}</strong><br/>
      ${userLocation.coords[0].toFixed(5)}, ${userLocation.coords[1].toFixed(5)}
      ${accuracy ? `<br/>Précision estimée : ±${Math.round(accuracy)} m` : ''}
      <div style="margin-top:4px;color:#475569;">Glissez ce repère bleu pour affiner exactement votre position.</div>
    </div>`;

    if (!userMarkerRef.current) {
      const userIcon = L.divIcon({
        className: 'sotra-user-location',
        html: `<div style="position:relative;width:20px;height:20px;border-radius:9999px;background:#2563eb;border:3px solid #ffffff;box-shadow:0 2px 10px rgba(37,99,235,0.65);cursor:grab;">
          <span style="position:absolute;left:50%;bottom:calc(100% + 6px);transform:translateX(-50%);background:#1d4ed8;color:#fff;font-size:10px;font-weight:700;padding:1px 6px;border-radius:4px;white-space:nowrap;box-shadow:0 2px 6px rgba(0,0,0,0.25);">Vous</span>
        </div>`,
        iconSize: [20, 20],
        iconAnchor: [10, 10],
      });

      const marker = L.marker(userLocation.coords, {
        icon: userIcon,
        draggable: true,
        zIndexOffset: 850,
      }).addTo(map);

      marker.bindTooltip('Votre position (glissez pour ajuster)', { direction: 'top', offset: [0, -10] });
      marker.bindPopup(popupHtml);

      marker.on('dragend', () => {
        const pos = marker.getLatLng();
        manualAdjustRef.current([pos.lat, pos.lng]);
      });

      userMarkerRef.current = marker;
    } else {
      userMarkerRef.current.setLatLng(userLocation.coords);
      userMarkerRef.current.setPopupContent(popupHtml);
    }
  }, [userLocation.coords, userLocation.accuracyMeters, userLocation.source, userLocation.refining]);

  const handleFitRoute = () => {
    const map = mapRef.current;
    if (!map) return;
    if (selectedRoute) {
      const coords = selectedRoute.allStopIds
        .map((id) => getStopById(id)?.coords)
        .filter((c): c is [number, number] => Boolean(c));
      if (coords.length >= 2) {
        map.fitBounds(L.latLngBounds(coords), { padding: [46, 46], maxZoom: 14 });
        return;
      }
    }
    map.setView(ABIDJAN_CENTER, 12);
  };

  const handleFocusAlighting = () => {
    const map = mapRef.current;
    const stop = getStopById(alightingStopId);
    if (map && stop) {
      map.setView(stop.coords, 15, { animate: true });
    }
  };

  const handleCenterUser = () => {
    const map = mapRef.current;
    if (userLocation.coords && map) {
      map.setView(userLocation.coords, 16, { animate: true });
    } else {
      onRequestLocation();
    }
  };

  const handleToggleFollowBus = () => {
    if (!nextRouteBus || !mapRef.current) return;
    const next = !followBus;
    setFollowBus(next);
    if (next) {
      setShowBuses(true);
      mapRef.current.setView(nextRouteBus.coords, Math.max(mapRef.current.getZoom(), 14), {
        animate: true,
      });
    }
  };

  return (
    <div
      className={`relative flex w-full flex-col overflow-hidden rounded-2xl border-2 border-[#e2e2e4] bg-[#f8f8f8] dark:border-[#2c2c30] dark:bg-[#18181b] ${
        fullViewportMobile
          ? 'h-[calc(100dvh-185px)] min-h-[340px] sm:h-[520px] lg:h-[620px] xl:h-[660px]'
          : 'h-[calc(100dvh-230px)] min-h-[340px] sm:h-[490px] lg:h-[580px] xl:h-[620px]'
      }`}
    >
      {/* Simplified Single-Row Map Header */}
      <div className="z-20 flex items-center justify-between gap-1.5 border-b border-[#e2e2e4] bg-white/95 px-2 py-1.5 backdrop-blur-sm sm:gap-2 sm:px-2.5 sm:py-2 dark:border-[#2c2c30] dark:bg-[#18181b]/95">
        <div className="flex min-w-0 items-center gap-1 overflow-x-auto sm:gap-1.5">
          <button
            type="button"
            onClick={handleCenterUser}
            className={`sotra-transition inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
              userLocation.coords
                ? 'border-[#4e7a14] bg-[#4e7a14] text-white'
                : 'border-[#4e7a14] bg-white text-[#4e7a14] hover:bg-[#eef5e4] dark:border-[#78ac2e] dark:bg-[#121214] dark:text-[#78ac2e]'
            }`}
          >
            <Crosshair className="h-3.5 w-3.5" />
            <span>
              {userLocation.status === 'locating' || userLocation.refining
                ? 'GPS...'
                : 'Position'}
            </span>
          </button>

          <button
            type="button"
            onClick={() => {
              setFollowBus(false);
              handleFitRoute();
            }}
            className="sotra-transition inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border border-[#e2e2e4] bg-[#f8f8f8] px-3 py-1.5 text-xs font-semibold text-[#1c1c1e] hover:border-[#4e7a14] whitespace-nowrap dark:border-[#2c2c30] dark:bg-[#1c1c1f] dark:text-[#f2f2f4]"
          >
            <Compass className="h-3.5 w-3.5 text-[#4e7a14] dark:text-[#78ac2e]" />
            <span>Trajet</span>
          </button>

          <button
            type="button"
            onClick={() => setShowBuses((v) => !v)}
            className={`sotra-transition inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
              showBuses
                ? 'border-[#4e7a14] bg-[#eef5e4] text-[#4e7a14] dark:border-[#78ac2e] dark:bg-[#1f2a12] dark:text-[#78ac2e]'
                : 'border-[#e2e2e4] bg-white text-[#545456] dark:border-[#2c2c30] dark:bg-[#121214] dark:text-[#b4b4b8]'
            }`}
          >
            <Eye className="h-3.5 w-3.5" />
            <span>Bus</span>
          </button>
        </div>

        <button
          type="button"
          onClick={() => setOptionsOpen((v) => !v)}
          aria-expanded={optionsOpen}
          className={`sotra-transition inline-flex min-h-[40px] shrink-0 items-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold whitespace-nowrap ${
            optionsOpen || pinMode
              ? 'border-[#4e7a14] bg-[#4e7a14] text-white'
              : 'border-[#e2e2e4] bg-white text-[#1c1c1e] hover:border-[#4e7a14] dark:border-[#2c2c30] dark:bg-[#121214] dark:text-[#f2f2f4]'
          }`}
        >
          {optionsOpen ? <X className="h-3.5 w-3.5" /> : <SlidersHorizontal className="h-3.5 w-3.5" />}
          <span>Options</span>
        </button>
      </div>

      {/* Collapsible Secondary Map Options Sheet */}
      {optionsOpen && (
        <div className="z-20 grid grid-cols-2 gap-2 border-b border-[#e2e2e4] bg-[#f8f8f8] p-2.5 sm:flex sm:flex-wrap dark:border-[#2c2c30] dark:bg-[#1c1c1f]">
          <button
            type="button"
            onClick={() => {
              setPinMode((p) => !p);
              setOptionsOpen(false);
            }}
            className={`sotra-transition inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              pinMode
                ? 'border-[#f2a900] bg-[#f2a900] text-[#1c1c1e]'
                : 'border-[#e2e2e4] bg-white text-[#1c1c1e] dark:border-[#2c2c30] dark:bg-[#121214] dark:text-[#f2f2f4]'
            }`}
          >
            <MapPin className="h-3.5 w-3.5" />
            <span>Pointer ma rue</span>
          </button>

          <button
            type="button"
            onClick={() => {
              onToggleWatchLocation();
              setOptionsOpen(false);
            }}
            className={`sotra-transition inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              userLocation.watching
                ? 'border-[#4e7a14] bg-[#eef5e4] text-[#4e7a14] dark:bg-[#1f2a12] dark:text-[#78ac2e]'
                : 'border-[#e2e2e4] bg-white text-[#545456] dark:border-[#2c2c30] dark:bg-[#121214] dark:text-[#b4b4b8]'
            }`}
          >
            <span>{userLocation.watching ? 'Suivi GPS : On' : 'Suivi GPS : Off'}</span>
          </button>

          {alightingStopId && (
            <button
              type="button"
              onClick={() => {
                setFollowBus(false);
                handleFocusAlighting();
                setOptionsOpen(false);
              }}
              className="sotra-transition inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border border-[#f2a900] bg-[#fff8e6] px-3 py-1.5 text-xs font-semibold text-[#9c6b00] dark:bg-[#3b2c0a] dark:text-[#f2a900]"
            >
              <LocateFixed className="h-3.5 w-3.5" />
              <span>Voir descente</span>
            </button>
          )}

          <button
            type="button"
            onClick={() => {
              onToggleShowAllStops();
              setOptionsOpen(false);
            }}
            className={`sotra-transition inline-flex min-h-[40px] items-center justify-center gap-1.5 rounded-xl border px-3 py-1.5 text-xs font-semibold ${
              showAllStops
                ? 'border-[#4e7a14] bg-[#eef5e4] text-[#4e7a14] dark:bg-[#1f2a12] dark:text-[#78ac2e]'
                : 'border-[#e2e2e4] bg-white text-[#545456] dark:border-[#2c2c30] dark:bg-[#121214] dark:text-[#b4b4b8]'
            }`}
          >
            <Layers className="h-3.5 w-3.5" />
            <span>{showAllStops ? 'Tous les arrêts' : 'Trajet seul'}</span>
          </button>
        </div>
      )}

      {/* Pin adjustment banner when active */}
      {pinMode && (
        <div className="z-20 border-b border-[#f2a900] bg-[#fff8e6] px-3 py-1.5 text-xs font-semibold text-[#9c6b00] dark:bg-[#3b2c0a] dark:text-[#f2a900]">
          Touchez la carte à l’endroit exact de votre position.
        </div>
      )}

      {/* Leaflet Canvas — Maximum vertical space reserved for following the bus */}
      <div ref={containerRef} className="w-full flex-1" aria-label="Carte interactive du réseau SOTRA à Abidjan" />

      {/* Mobile Compact Selected-Bus Card (docked BELOW the map so the map stays fully visible on small phones!) */}
      {mobileSelectedBus && (() => {
        const eta = computeBusJourneyEta(
          mobileSelectedBus,
          selectedRoute,
          originId,
          destinationId,
          userLocation.coords
        );
        const boardingLabel = eta.boardingStop ? eta.boardingStop.name : 'Votre position';
        const destLabel = eta.destinationStop ? eta.destinationStop.name : mobileSelectedBus.destinationName;
        return (
          <div className="sotra-step-fade z-20 border-t-2 border-[#4b1c8c] bg-white px-2.5 py-2 text-xs sm:hidden dark:border-[#7c3aed] dark:bg-[#1a1229]">
            <div className="flex items-center justify-between gap-2">
              <div className="flex min-w-0 items-center gap-1.5">
                <span
                  className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md px-1.5 font-mono text-[11px] font-bold text-white"
                  style={{ backgroundColor: mobileSelectedBus.lineColor }}
                >
                  {mobileSelectedBus.lineCode}
                </span>
                <p className="truncate font-display text-xs font-extrabold text-[#1b1033] dark:text-[#f4f1fa]">
                  → {mobileSelectedBus.destinationName}
                </p>
              </div>
              <div className="flex shrink-0 items-center gap-1">
                <button
                  type="button"
                  onClick={() => setMobileCardExpanded((v) => !v)}
                  className="inline-flex min-h-[28px] items-center gap-0.5 rounded-lg bg-[#f1ecfa] px-2 text-[10.5px] font-bold text-[#4b1c8c] dark:bg-[#2a1d42] dark:text-[#d6bcfa]"
                >
                  <span>{mobileCardExpanded ? 'Moins' : 'Plus'}</span>
                  {mobileCardExpanded ? (
                    <ChevronDown className="h-3 w-3" />
                  ) : (
                    <ChevronUp className="h-3 w-3" />
                  )}
                </button>
                <button
                  type="button"
                  onClick={() => {
                    mobileSelectedBusIdRef.current = null;
                    setMobileSelectedBus(null);
                    setMobileCardExpanded(false);
                  }}
                  aria-label="Fermer la fiche du bus"
                  className="flex size-7 items-center justify-center rounded-lg bg-[#f3f3f4] text-[#545456] dark:bg-[#2c2c30] dark:text-[#f2f2f4]"
                >
                  <X className="h-3.5 w-3.5" />
                </button>
              </div>
            </div>

            {eta.isApproachingUser && (
              <p className="mt-1.5 rounded-lg border border-[#158a1c] bg-[#eaf8e8] px-2 py-1 text-[10.5px] font-bold text-[#14532d] dark:bg-[#182e17] dark:text-[#49e33b]">
                Presque arrivé ! Préparez votre carte ou votre monnaie.
              </p>
            )}

            <div className="mt-1.5 grid grid-cols-2 gap-1.5">
              <div className="rounded-lg border border-[#d6bcfa] bg-[#f7f4fc] px-2 py-1 dark:border-[#6d28d9]/40 dark:bg-[#261a3d]">
                <p className="text-[9.5px] font-bold uppercase text-[#4b1c8c] dark:text-[#d6bcfa]">
                  Vers vous
                </p>
                <p className="font-mono text-sm font-extrabold leading-tight text-[#4b1c8c] dark:text-[#d6bcfa]">
                  ~{eta.etaToUserMin} min
                </p>
                <p className="truncate text-[9.5px] text-[#544b66] dark:text-[#b9b0cb]">{boardingLabel}</p>
              </div>
              <div className="rounded-lg border border-[#86efac] bg-[#eaf8e8] px-2 py-1 dark:border-[#158a1c]/50 dark:bg-[#182e17]">
                <p className="text-[9.5px] font-bold uppercase text-[#158a1c] dark:text-[#49e33b]">
                  Arrivée finale
                </p>
                <p className="font-mono text-sm font-extrabold leading-tight text-[#158a1c] dark:text-[#49e33b]">
                  ~{eta.etaToDestinationMin} min
                </p>
                <p className="truncate text-[9.5px] text-[#166534] dark:text-[#86efac]">{destLabel}</p>
              </div>
            </div>

            {mobileCardExpanded && (
              <div className="mt-1.5 space-y-0.5 rounded-lg border border-[#e5dcf5] bg-[#f8f8f8] px-2 py-1.5 text-[10.5px] text-[#1b1033] dark:border-[#2f2247] dark:bg-[#121214] dark:text-[#f4f1fa]">
                <p>
                  <strong>Prochain arrêt :</strong> {mobileSelectedBus.nextStopName} (~{mobileSelectedBus.etaMinutes} min)
                </p>
                <p>
                  <strong>Tarif &amp; paiement :</strong> {eta.paymentMethodsText}
                </p>
                <p>
                  <strong>Affluence simulée :</strong> {mobileSelectedBus.occupancy}
                </p>
                <p className="text-[10px] text-[#b45309] dark:text-[#f2a900]">
                  {mobileSelectedBus.dataSourceLabel}
                </p>
              </div>
            )}
          </div>
        );
      })()}

      {/* Compact Bottom Live Bus Tracking Bar (with numbered transfer switcher!) */}
      <div className="z-20 border-t border-[#e5dcf5] bg-white/95 px-2.5 py-2 text-xs sm:px-3 dark:border-[#2f2247] dark:bg-[#1a1229]/95">
        {assignedSegments.length > 1 && (
          <div className="mb-2 flex items-center gap-1.5 overflow-x-auto pb-0.5">
            <span className="shrink-0 text-[11px] font-semibold text-[#544b66] dark:text-[#b9b0cb]">
              Correspondances :
            </span>
            {assignedSegments.map((seg, idx) => {
              const isSelected = idx === trackedSegmentIndex;
              return (
                <button
                  key={`${seg.busId}-${seg.stepNumber}`}
                  type="button"
                  onClick={() => {
                    onChangeTrackedSegment?.(idx);
                    setShowBuses(true);
                    setFollowBus(true);
                  }}
                  className={`sotra-transition inline-flex min-h-[30px] shrink-0 items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-bold whitespace-nowrap ${
                    isSelected
                      ? 'bg-[#4b1c8c] text-white shadow-sm'
                      : 'bg-[#f1ecfa] text-[#4b1c8c] hover:bg-[#e5dcf5] dark:bg-[#2a1d42] dark:text-[#d6bcfa]'
                  }`}
                >
                  <span
                    className={`flex size-4 items-center justify-center rounded-full text-[10px] ${
                      isSelected ? 'bg-[#49e33b] text-[#141416]' : 'bg-white text-[#4b1c8c]'
                    }`}
                  >
                    {seg.stepNumber}
                  </span>
                  <span className="font-mono">{seg.lineCode}</span>
                </button>
              );
            })}
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          {nextRouteBus ? (
            <>
              <div className="flex min-w-0 items-center gap-2">
                <span
                  className="inline-flex h-6 shrink-0 items-center gap-1 rounded-md px-1.5 font-mono text-[11px] font-bold text-white"
                  style={{ backgroundColor: followBus ? '#158a1c' : nextRouteBus.lineColor }}
                >
                  {assignedSegments.length > 1 && activeAssigned && (
                    <span className="rounded bg-white/25 px-1 text-[10px]">
                      {activeAssigned.stepNumber}
                    </span>
                  )}
                  <span>{nextRouteBus.lineCode}</span>
                </span>
                <span className="truncate text-[#1b1033] dark:text-[#f4f1fa]">
                  <strong>{nextRouteBus.nextStopName}</strong> · ~{nextRouteBus.etaMinutes} min
                </span>
              </div>
              <button
                type="button"
                onClick={handleToggleFollowBus}
                className={`sotra-transition inline-flex min-h-[34px] shrink-0 items-center gap-1 rounded-full px-3 py-1 text-xs font-bold whitespace-nowrap ${
                  followBus
                    ? 'bg-[#158a1c] text-white shadow-sm'
                    : 'border border-[#158a1c] bg-[#eaf8e8] text-[#158a1c] dark:border-[#3fc12d] dark:bg-[#182e17] dark:text-[#49e33b]'
                }`}
              >
                <Navigation className="h-3 w-3" />
                <span>{followBus ? 'Suivi actif' : 'Suivre ce bus'}</span>
              </button>
            </>
          ) : (
            <div className="flex w-full items-center justify-between gap-2 text-[11px] text-[#544b66] dark:text-[#b9b0cb]">
              <span>Départ (vert) · Descente (jaune) · Arrivée (rouge)</span>
              <span className="shrink-0 font-medium text-[#b57c00] dark:text-[#f2a900]">Bus simulés</span>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
