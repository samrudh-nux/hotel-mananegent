import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useAdvancedMarkerRef,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Compass, MapPin, Navigation, Route as RouteIcon } from 'lucide-react';
import { HotelRecord } from '../types/hms';

interface HotelLocationMapProps {
  hotels: HotelRecord[];
  selectedHotel: HotelRecord;
  onSelectHotel: (hotel: HotelRecord) => void;
}

interface RouteMetrics {
  distanceKm: string;
  durationMins: number;
}

interface MapPolylineLike {
  setMap: (map: unknown | null) => void;
  setOptions: (opts: { strokeColor?: string; strokeWeight?: number }) => void;
}

const RouteController: React.FC<{
  origin: string;
  destination: { lat: number; lng: number };
  travelMode: 'DRIVING' | 'WALKING' | 'TRANSIT';
  triggerKey: number;
  onResult: (metrics: RouteMetrics | null, error: string | null, loading: boolean) => void;
}> = ({ origin, destination, travelMode, triggerKey, onResult }) => {
  const map = useMap();
  const routesLib = useMapsLibrary('routes') as unknown as {
    Route?: { computeRoutes: (req: Record<string, unknown>) => Promise<{ routes?: unknown[] }> };
  } | null;
  const polylinesRef = useRef<MapPolylineLike[]>([]);

  useEffect(() => {
    if (triggerKey === 0 || !origin.trim() || !map || !routesLib?.Route) return;

    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];
    onResult(null, null, true);

    const request = {
      origin: origin.trim(),
      destination: { lat: destination.lat, lng: destination.lng },
      travelMode,
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    };

    routesLib.Route.computeRoutes(request)
      .then((res) => {
        const routes = res.routes as Array<{
          createPolylines?: () => MapPolylineLike[];
          viewport?: Parameters<typeof map.fitBounds>[0];
          distanceMeters?: number;
          durationMillis?: number;
        }>;

        if (!routes || routes.length === 0) {
          onResult(null, 'No route found between the origin and hotel.', false);
          return;
        }

        const primary = routes[0];
        if (primary.createPolylines) {
          const lines = primary.createPolylines();
          lines.forEach((line) => {
            line.setOptions({ strokeColor: '#0f172a', strokeWeight: 5 });
            line.setMap(map);
          });
          polylinesRef.current = lines;
        }
        if (primary.viewport) {
          map.fitBounds(primary.viewport);
        }

        onResult(
          {
            distanceKm: ((primary.distanceMeters ?? 0) / 1000).toFixed(1),
            durationMins: Math.max(1, Math.round((primary.durationMillis ?? 0) / 60000)),
          },
          null,
          false
        );
      })
      .catch((err: unknown) => {
        const msg = err instanceof Error ? err.message : 'Unable to calculate route.';
        onResult(null, msg, false);
      });

    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, [triggerKey, origin, destination.lat, destination.lng, travelMode, map, routesLib, onResult]);

  return null;
};

const HotelPinWithInfo: React.FC<{
  hotel: HotelRecord;
  isSelected: boolean;
  onSelect: () => void;
}> = ({ hotel, isSelected, onSelect }) => {
  const [markerRef, marker] = useAdvancedMarkerRef();
  const [open, setOpen] = useState(isSelected);

  useEffect(() => {
    setOpen(isSelected);
  }, [isSelected]);

  return (
    <>
      <AdvancedMarker
        ref={markerRef}
        position={{ lat: hotel.location.latitude, lng: hotel.location.longitude }}
        onClick={() => {
          onSelect();
          setOpen(true);
        }}
      >
        <Pin
          background={isSelected ? '#b48a3e' : '#0f172a'}
          borderColor="#ffffff"
          glyphColor="#ffffff"
        />
      </AdvancedMarker>
      {open && marker && (
        <InfoWindow anchor={marker} onCloseClick={() => setOpen(false)}>
          <div className="p-1 max-w-[220px] text-slate-900">
            <div className="text-xs font-semibold">{hotel.name}</div>
            <div className="mt-0.5 text-[11px] text-slate-600">
              {hotel.location.address}, {hotel.location.city}
            </div>
            <div className="mt-1 text-[11px] font-mono text-slate-700">
              Rating {hotel.rating.toFixed(1)} · {hotel.location.latitude.toFixed(4)}, {hotel.location.longitude.toFixed(4)}
            </div>
          </div>
        </InfoWindow>
      )}
    </>
  );
};

export const HotelLocationMap: React.FC<HotelLocationMapProps> = ({
  hotels,
  selectedHotel,
  onSelectHotel,
}) => {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const [originInput, setOriginInput] = useState('');
  const [travelMode, setTravelMode] = useState<'DRIVING' | 'WALKING' | 'TRANSIT'>('DRIVING');
  const [routeTrigger, setRouteTrigger] = useState(0);
  const [routeMetrics, setRouteMetrics] = useState<RouteMetrics | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);
  const [routeLoading, setRouteLoading] = useState(false);

  const handleRouteResult = useCallback(
    (metrics: RouteMetrics | null, error: string | null, loading: boolean) => {
      setRouteMetrics(metrics);
      setRouteError(error);
      setRouteLoading(loading);
    },
    []
  );

  const handleComputeRoute = (e: React.FormEvent) => {
    e.preventDefault();
    if (!originInput.trim()) return;
    setRouteTrigger((k) => k + 1);
  };

  return (
    <div className="space-y-8">
      <div className="flex flex-wrap items-end justify-between gap-4 border-b border-[#E5E0D8] pb-5">
        <div>
          <p className="text-xs font-medium text-[#B48A3E]">Location & Directions</p>
          <h2 className="mt-1 font-display text-3xl font-semibold text-slate-900">
            Property Coordinates & Nearby Landmarks
          </h2>
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {hotels.map((h) => (
            <button
              key={h.hotelId}
              type="button"
              onClick={() => {
                onSelectHotel(h);
                setRouteMetrics(null);
                setRouteError(null);
              }}
              className={`rounded-lg px-3.5 py-2 text-xs font-medium transition-colors whitespace-nowrap shrink-0 ${
                h.hotelId === selectedHotel.hotelId
                  ? 'bg-[#0F172A] text-white'
                  : 'border border-[#E5E0D8] bg-white text-slate-700 hover:bg-slate-50'
              }`}
            >
              {h.name}
            </button>
          ))}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-stretch">
        {/* Left Details & Route Planner */}
        <div className="lg:col-span-4 flex flex-col justify-between gap-6 rounded-xl border border-[#E5E0D8] bg-white p-6">
          <div className="space-y-5">
            <div>
              <div className="flex items-center gap-2 text-xs text-slate-500">
                <MapPin className="h-3.5 w-3.5 text-[#B48A3E]" />
                <span>
                  {selectedHotel.location.city}, {selectedHotel.location.country}
                </span>
              </div>
              <h3 className="mt-1 font-display text-2xl font-semibold text-slate-900">
                {selectedHotel.name}
              </h3>
              <p className="mt-1 text-sm text-slate-600">{selectedHotel.location.address}</p>
              <p className="mt-1 font-mono text-xs text-slate-500 tabular-nums">
                {selectedHotel.location.latitude.toFixed(4)}° N, {selectedHotel.location.longitude.toFixed(4)}° E
              </p>
            </div>

            <div className="border-t border-slate-100 pt-4">
              <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
                <Compass className="h-3.5 w-3.5 text-[#B48A3E]" />
                <span>Nearby Landmarks</span>
              </div>
              <ul className="mt-3 space-y-2.5">
                {selectedHotel.location.nearbyLandmarks.map((lm, i) => (
                  <li key={i} className="flex items-center justify-between text-xs">
                    <div>
                      <div className="font-medium text-slate-800">{lm.name}</div>
                      <div className="text-slate-500">{lm.category}</div>
                    </div>
                    <span className="font-mono text-slate-700 tabular-nums">{lm.distance}</span>
                  </li>
                ))}
              </ul>
            </div>
          </div>

          <form onSubmit={handleComputeRoute} className="border-t border-slate-100 pt-5 space-y-3">
            <div className="flex items-center gap-2 text-xs font-semibold text-slate-900">
              <RouteIcon className="h-3.5 w-3.5 text-[#B48A3E]" />
              <span>Directions to Hotel</span>
            </div>
            <input
              type="text"
              value={originInput}
              onChange={(e) => setOriginInput(e.target.value)}
              placeholder={`Enter starting address in ${selectedHotel.location.city}, India...`}
              className="w-full rounded-lg border border-slate-300 px-3 py-2 text-xs text-slate-900 placeholder-slate-400"
            />
            <div className="flex gap-2">
              <select
                value={travelMode}
                onChange={(e) => setTravelMode(e.target.value as 'DRIVING' | 'WALKING' | 'TRANSIT')}
                className="rounded-lg border border-slate-300 bg-white px-2.5 py-2 text-xs text-slate-800"
              >
                <option value="DRIVING">Driving</option>
                <option value="TRANSIT">Transit</option>
                <option value="WALKING">Walking</option>
              </select>
              <button
                type="submit"
                disabled={!apiKey || !originInput.trim() || routeLoading}
                className="flex-1 inline-flex items-center justify-center gap-1.5 rounded-lg bg-[#0F172A] px-3 py-2 text-xs font-medium text-white hover:bg-slate-800 disabled:opacity-50 transition-colors"
              >
                <Navigation className="h-3.5 w-3.5" />
                {routeLoading ? 'Calculating...' : 'Get Directions'}
              </button>
            </div>
            {routeMetrics && (
              <div className="rounded-lg border border-emerald-200 bg-emerald-50 px-3 py-2 text-xs text-emerald-900 font-mono tabular-nums">
                Distance: {routeMetrics.distanceKm} km · Est. Time: {routeMetrics.durationMins} mins
              </div>
            )}
            {routeError && (
              <div className="rounded-lg border border-red-200 bg-red-50 px-3 py-2 text-xs text-red-800">
                {routeError}
              </div>
            )}
          </form>
        </div>

        {/* Google Map Viewport */}
        <div className="lg:col-span-8 rounded-xl border border-[#E5E0D8] bg-white overflow-hidden min-h-[460px] flex flex-col">
          {apiKey ? (
            <APIProvider apiKey={apiKey} language="en" region="IN">
              <div className="w-full h-[500px]">
                <GoogleMap
                  key={selectedHotel.hotelId}
                  defaultCenter={{
                    lat: selectedHotel.location.latitude,
                    lng: selectedHotel.location.longitude,
                  }}
                  defaultZoom={14}
                  mapId="DEMO_MAP_ID"
                  gestureHandling="greedy"
                  internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
                  style={{ width: '100%', height: '100%' }}
                >
                  {hotels.map((h) => (
                    <HotelPinWithInfo
                      key={h.hotelId}
                      hotel={h}
                      isSelected={h.hotelId === selectedHotel.hotelId}
                      onSelect={() => onSelectHotel(h)}
                    />
                  ))}
                  <RouteController
                    origin={originInput}
                    destination={{
                      lat: selectedHotel.location.latitude,
                      lng: selectedHotel.location.longitude,
                    }}
                    travelMode={travelMode}
                    triggerKey={routeTrigger}
                    onResult={handleRouteResult}
                  />
                </GoogleMap>
              </div>
            </APIProvider>
          ) : (
            <div className="flex-1 flex flex-col items-center justify-center p-8 text-center bg-slate-50">
              <MapPin className="h-8 w-8 text-[#B48A3E]" />
              <h3 className="mt-3 text-base font-semibold text-slate-900">
                Google Maps API Key Not Configured
              </h3>
              <p className="mt-1 max-w-md text-xs text-slate-600">
                Add <span className="font-mono">VITE_GOOGLE_MAPS_API_KEY</span> in Secrets to activate the interactive map and Routes API directions.
              </p>
            </div>
          )}
        </div>
      </div>
    </div>
  );
};
