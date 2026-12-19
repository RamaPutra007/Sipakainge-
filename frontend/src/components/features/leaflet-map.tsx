import L from 'leaflet';
import 'leaflet/dist/leaflet.css';
import { useEffect, useRef } from 'react';
import { COMPLAINT_STATUS_META } from '@/lib/complaint-constants';
import { cn } from '@/lib/utils';
import type { Complaint, ComplaintStatus } from '@/types';

const TILE_URL =
    import.meta.env.VITE_MAP_TILE_URL ??
    'https://{s}.tile.openstreetmap.org/{z}/{x}/{y}.png';

const MAKASSAR_CENTER: [number, number] = [-5.1476, 119.4327];

function escapeHtml(value: string): string {
    return value
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;');
}

const STATUS_PIN_SVGS: Record<ComplaintStatus, string> = {
    pending:
        '<circle cx="12" cy="12" r="10"/><polyline points="12 6 12 12 16 14"/>',
    verified:
        '<path d="M3.85 8.62a4 4 0 0 1 4.78-4.77 4 4 0 0 1 6.74 0 4 4 0 0 1 4.78 4.78 4 4 0 0 1 0 6.74 4 4 0 0 1-4.77 4.78 4 4 0 0 1-6.75 0 4 4 0 0 1-4.78-4.77 4 4 0 0 1 0-6.76Z"/><path d="m9 12 2 2 4-4"/>',
    in_progress:
        '<path d="M14.7 6.3a1 1 0 0 0 0 1.4l1.6 1.6a1 1 0 0 0 1.4 0l3.77-3.77a6 6 0 0 1-7.94 7.94l-6.91 6.91a2.12 2.12 0 0 1-3-3l6.91-6.91a6 6 0 0 1 7.94-7.94l-3.76 3.76z"/>',
    on_hold:
        '<circle cx="12" cy="12" r="10"/><line x1="10" x2="10" y1="15" y2="9"/><line x1="14" x2="14" y1="15" y2="9"/>',
    resolved:
        '<circle cx="12" cy="12" r="10"/><path d="m9 12 2 2 4-4"/>',
    rejected:
        '<circle cx="12" cy="12" r="10"/><path d="m15 9-6 6"/><path d="m9 9 6 6"/>',
};

function createStatusPinIcon(
    status: ComplaintStatus,
    color: string,
    isSelected: boolean,
): L.DivIcon {
    const size = isSelected ? 36 : 30;
    const iconSize = isSelected ? 18 : 15;
    const border = isSelected ? '3px solid #0f172a' : '2.5px solid #ffffff';
    const ring = isSelected
        ? `box-shadow:0 0 0 4px ${color}33, 0 4px 12px rgba(15,23,42,0.35);`
        : 'box-shadow:0 3px 10px rgba(15,23,42,0.28);';

    return L.divIcon({
        className: '',
        html: `<div style="display:flex;align-items:center;justify-content:center;width:${size}px;height:${size}px;border-radius:9999px;background:${color};color:#ffffff;border:${border};${ring}transition:transform 0.15s ease;">
            <svg xmlns="http://www.w3.org/2000/svg" width="${iconSize}" height="${iconSize}" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.25" stroke-linecap="round" stroke-linejoin="round">${STATUS_PIN_SVGS[status]}</svg>
        </div>`,
        iconSize: [size, size],
        iconAnchor: [size / 2, size / 2],
    });
}

function createPickerIcon(): L.DivIcon {
    return L.divIcon({
        className: '',
        html: `<div style="display:flex;align-items:center;justify-content:center;width:32px;height:32px;border-radius:9999px;background:#0f766e;color:#ffffff;border:3px solid #ffffff;box-shadow:0 4px 12px rgba(15,23,42,0.35);">
            <svg xmlns="http://www.w3.org/2000/svg" width="16" height="16" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 0 1 16 0Z"/><circle cx="12" cy="10" r="3"/></svg>
        </div>`,
        iconSize: [32, 32],
        iconAnchor: [16, 16],
    });
}

type LeafletPickerMapProps = {
    mode: 'picker';
    lat: number;
    lng: number;
    accuracyMeters?: number | null;
    onPick: (lat: number, lng: number) => void;
    className?: string;
};

type LeafletViewerMapProps = {
    mode: 'viewer';
    complaints: Complaint[];
    selectedId: number | null;
    onSelectComplaint: (id: number) => void;
    className?: string;
};

type LeafletMapProps = LeafletPickerMapProps | LeafletViewerMapProps;

export function LeafletMap(props: LeafletMapProps) {
    const containerRef = useRef<HTMLDivElement | null>(null);
    const mapRef = useRef<L.Map | null>(null);
    const pickerMarkerRef = useRef<L.Marker | null>(null);
    const pickerAccuracyRef = useRef<L.Circle | null>(null);
    const viewerLayerRef = useRef<L.LayerGroup | null>(null);

    // Initialize map instance once
    useEffect(() => {
        if (!containerRef.current || mapRef.current) {
            return;
        }

        const initialCenter: [number, number] =
            props.mode === 'picker'
                ? [props.lat, props.lng]
                : MAKASSAR_CENTER;

        const map = L.map(containerRef.current, {
            center: initialCenter,
            zoom: props.mode === 'picker' ? 15 : 13,
            zoomControl: true,
        });

        L.tileLayer(TILE_URL, {
            attribution: '&copy; OpenStreetMap contributors',
            maxZoom: 19,
        }).addTo(map);

        mapRef.current = map;

        if (props.mode === 'picker') {
            const marker = L.marker([props.lat, props.lng], {
                draggable: true,
                icon: createPickerIcon(),
            }).addTo(map);

            marker.on('dragend', () => {
                const pos = marker.getLatLng();
                props.onPick(
                    Number(pos.lat.toFixed(6)),
                    Number(pos.lng.toFixed(6)),
                );
            });

            map.on('click', (e: L.LeafletMouseEvent) => {
                const lat = Number(e.latlng.lat.toFixed(6));
                const lng = Number(e.latlng.lng.toFixed(6));
                marker.setLatLng([lat, lng]);
                props.onPick(lat, lng);
            });

            pickerMarkerRef.current = marker;
        } else {
            viewerLayerRef.current = L.layerGroup().addTo(map);
        }

        return () => {
            map.remove();
            mapRef.current = null;
            pickerMarkerRef.current = null;
            pickerAccuracyRef.current = null;
            viewerLayerRef.current = null;
        };
        // eslint-disable-next-line react-hooks/exhaustive-deps
    }, []);

    // Sync picker coordinates and optional GPS accuracy circle
    useEffect(() => {
        if (
            props.mode !== 'picker' ||
            !mapRef.current ||
            !pickerMarkerRef.current
        ) {
            return;
        }
        pickerMarkerRef.current.setLatLng([props.lat, props.lng]);

        if (pickerAccuracyRef.current) {
            pickerAccuracyRef.current.remove();
            pickerAccuracyRef.current = null;
        }

        if (props.accuracyMeters && props.accuracyMeters > 0) {
            pickerAccuracyRef.current = L.circle([props.lat, props.lng], {
                radius: Math.min(props.accuracyMeters, 1000),
                color: '#0f766e',
                fillColor: '#0f766e',
                fillOpacity: 0.12,
                weight: 1.5,
            }).addTo(mapRef.current);
        }

        const targetZoom =
            props.accuracyMeters && props.accuracyMeters <= 50 ? 17 : undefined;
        if (targetZoom) {
            mapRef.current.setView([props.lat, props.lng], targetZoom, {
                animate: true,
            });
        } else {
            mapRef.current.panTo([props.lat, props.lng], { animate: true });
        }
    }, [
        props.mode,
        props.mode === 'picker' ? props.lat : 0,
        props.mode === 'picker' ? props.lng : 0,
        props.mode === 'picker' ? props.accuracyMeters : null,
    ]);

    // Sync viewer markers and selected complaint
    useEffect(() => {
        if (
            props.mode !== 'viewer' ||
            !mapRef.current ||
            !viewerLayerRef.current
        ) {
            return;
        }

        const layer = viewerLayerRef.current;
        layer.clearLayers();

        for (const complaint of props.complaints) {
            const loc = complaint.location;
            if (!loc) {
                continue;
            }

            const statusMeta = COMPLAINT_STATUS_META[complaint.status];
            const isSelected = complaint.id === props.selectedId;

            const marker = L.marker([loc.latitude, loc.longitude], {
                icon: createStatusPinIcon(
                    complaint.status,
                    statusMeta.dotColor,
                    isSelected,
                ),
                zIndexOffset: isSelected ? 500 : 0,
            });

            const mapsUrl = `https://www.google.com/maps/search/?api=1&query=${loc.latitude},${loc.longitude}`;
            const popupHtml = `
                <div style="min-width:210px;max-width:260px;font-family:Inter,sans-serif;">
                    <div style="display:flex;align-items:center;justify-content:space-between;gap:8px;margin-bottom:6px;">
                        <span style="font-family:monospace;font-size:11px;font-weight:700;color:#0f766e;">${escapeHtml(complaint.ticket_number)}</span>
                        <span style="font-size:11px;font-weight:600;padding:2px 8px;border-radius:9999px;background:${statusMeta.dotColor}20;color:${statusMeta.dotColor};">${escapeHtml(statusMeta.label)}</span>
                    </div>
                    <p style="margin:0 0 4px;font-size:13px;font-weight:600;color:#0f172a;line-height:1.35;">${escapeHtml(complaint.title)}</p>
                    <p style="margin:0 0 10px;font-size:11px;color:#475569;line-height:1.35;">${escapeHtml(loc.address_text)}</p>
                    <a href="${mapsUrl}" target="_blank" rel="noopener noreferrer" style="display:inline-flex;align-items:center;justify-content:center;gap:6px;width:100%;padding:7px 12px;border-radius:8px;background:#0f766e;color:#ffffff;font-size:12px;font-weight:600;text-decoration:none;">
                        Buka di Google Maps ↗
                    </a>
                </div>
            `;

            marker.bindPopup(popupHtml, { offset: [0, -10] });

            marker.on('click', () => {
                props.onSelectComplaint(complaint.id);
            });

            marker.addTo(layer);

            if (isSelected) {
                mapRef.current.flyTo([loc.latitude, loc.longitude], 17, {
                    animate: true,
                    duration: 0.65,
                });
                marker.openPopup();
            }
        }
    }, [
        props.mode,
        props.mode === 'viewer' ? props.complaints : null,
        props.mode === 'viewer' ? props.selectedId : null,
    ]);

    return (
        <div
            ref={containerRef}
            className={cn('z-0 w-full bg-surface-container', props.className)}
        />
    );
}
