import { Warehouse as WarehouseIcon, X } from 'lucide-react';
import { TRADED_RESOURCES } from '../game/constants';
import { STRINGS } from '../game/strings';
import type { Warehouse } from '../game/types';
import { ResourceIcon } from './ResourceIcon';

interface StockOverlayProps {
  /** The live warehouse state — every quantity below reads it directly. */
  warehouse: Warehouse;
  onClose: () => void;
}

/**
 * The stock panel (owner order, 2026-12-05): the ONE home of the
 * kingdom's resources. The header used to list all 25 resources as a
 * scrolling strip of chips; now the header carries a single «المخزون»
 * button and this panel lists every resource with its real quantity,
 * read from the same state.warehouse the game itself uses — no
 * display-only numbers. On phones it opens as a bottom sheet over the
 * scene; on wider screens as a centered panel. One tap opens it (the
 * header button), one tap closes it (backdrop, X, or the button).
 */
export function StockOverlay({ warehouse, onClose }: StockOverlayProps) {
  return (
    <div
      className="fixed inset-0 z-50 flex items-end sm:items-center justify-center bg-black/50 sm:p-4"
      onClick={onClose}
    >
      <div
        data-ui="stock-panel" className="game-panel panel-rise w-full sm:max-w-md rounded-b-none sm:rounded-b-2xl max-h-[82dvh] flex flex-col overflow-hidden"
        onClick={(e) => e.stopPropagation()}
        role="dialog"
        aria-label="المخزون"
      >
        <div data-ui="stock-hero" className="game-hero flex items-center justify-between px-4 py-3 shrink-0 panel-pinned-header m-2 mb-0">
          <div className="flex items-center gap-2">
            <span className="w-10 h-10 rounded-full bg-[#C9962E] flex items-center justify-center shrink-0"><WarehouseIcon className="w-5 h-5 text-white" /></span>
            <h2 className="text-base font-extrabold text-white">المخزون</h2>
            <span className="text-[11px] font-bold text-[#F2CA6B]">
              كل موارد المملكة وكمياتها الحقيقية
            </span>
          </div>
          <button
            type="button"
            onClick={onClose}
            aria-label={STRINGS.modals.close}
            className="relative w-10 h-10 rounded-full bg-[#EFE2C2] hover:bg-[#E4D1A5] text-[#2B2118] flex items-center justify-center shrink-0"
          >
            <X className="w-4 h-4" />
          </button>
        </div>

        <div className="overflow-y-auto parchment-scroll p-3">
          <div className="grid grid-cols-2 gap-1.5">
            {TRADED_RESOURCES.map((key) => (
              <div
                key={key}
                className="min-h-11 flex items-center gap-2 px-2.5 py-2 rounded-xl bg-[#FDF8EC] border border-[#E3D3AC] shadow-sm"
              >
                <ResourceIcon
                  resource={key}
                  className="w-5 h-5 text-[#14524A] shrink-0"
                />
                <span className="flex-1 min-w-0 text-xs font-extrabold text-[#2B2118] break-words leading-tight">
                  {STRINGS.resources[key]}
                </span>
                <span className="text-sm font-extrabold tabular-nums-latin text-[#14524A] shrink-0">
                  {warehouse[key]}
                </span>
              </div>
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
