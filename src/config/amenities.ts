export interface AmenityOption {
  id: string;
  label: string;
  category: 'Security' | 'Utilities' | 'Access & Parking' | 'Lifestyle & Commercial';
}

export const STANDARD_AMENITIES: AmenityOption[] = [
  { id: '24x7-security', label: '24x7 Security', category: 'Security' },
  { id: 'cctv', label: 'CCTV Surveillance', category: 'Security' },
  { id: 'intercom', label: 'Intercom / Video Door', category: 'Security' },
  { id: 'fire-safety', label: 'Fire Safety & Sprinklers', category: 'Security' },
  { id: 'lift', label: 'High-Speed Lift / Elevator', category: 'Access & Parking' },
  { id: 'covered-parking', label: 'Covered Parking', category: 'Access & Parking' },
  { id: 'visitor-parking', label: 'Visitor Parking', category: 'Access & Parking' },
  { id: 'ev-charging', label: 'EV Charging Point', category: 'Access & Parking' },
  { id: 'power-backup', label: '100% Power Backup', category: 'Utilities' },
  { id: '24x7-water', label: '24x7 Water Supply', category: 'Utilities' },
  { id: 'piped-gas', label: 'Piped Gas (PNG)', category: 'Utilities' },
  { id: 'rainwater-harvesting', label: 'Rainwater Harvesting', category: 'Utilities' },
  { id: 'fiber-internet', label: 'Fiber-Optic Readiness', category: 'Utilities' },
  { id: 'gym', label: 'Gymnasium / Fitness', category: 'Lifestyle & Commercial' },
  { id: 'clubhouse', label: 'Clubhouse / Lounge', category: 'Lifestyle & Commercial' },
  { id: 'children-play-area', label: "Children's Play Area", category: 'Lifestyle & Commercial' },
  { id: 'landscaped-garden', label: 'Landscaped Garden', category: 'Lifestyle & Commercial' },
  { id: 'central-ac', label: 'Centralized AC / VRV', category: 'Lifestyle & Commercial' },
];
