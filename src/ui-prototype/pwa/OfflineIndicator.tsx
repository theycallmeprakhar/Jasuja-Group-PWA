import React from 'react';
import { WifiOff } from 'lucide-react';
import { useOnlineStatus } from '../../hooks/usePWAInstall';

export function OfflineIndicator() {
  const isOnline = useOnlineStatus();

  if (isOnline) return null;

  return (
    <div
      role="status"
      className="no-print fixed bottom-4 left-4 z-50 flex items-center gap-2 rounded-[10px] bg-[#062B20] border border-[#10B981]/30 px-3.5 py-2 text-xs font-medium text-[#ECFDF5] shadow-lg"
    >
      <WifiOff className="w-3.5 h-3.5 text-[#F59E0B]" aria-hidden="true" />
      <span>Offline Mode — Viewing cached Jasuja Group workspace</span>
    </div>
  );
}
