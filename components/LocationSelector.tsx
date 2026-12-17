import React, { useMemo } from 'react';
import { Check, MapPin } from 'lucide-react';
import { INDIAN_LOCATIONS } from '../constants';
import { HomeLocation } from '../types';

interface LocationSelectorProps {
  state: string;
  district: string;
  homeLocation: HomeLocation | null;
  onStateChange: (state: string) => void;
  onDistrictChange: (district: string) => void;
  onSaveHomeLocation: (location: HomeLocation) => void;
}

export const LocationSelector: React.FC<LocationSelectorProps> = ({
  state,
  district,
  homeLocation,
  onStateChange,
  onDistrictChange,
  onSaveHomeLocation,
}) => {
  const states = useMemo(() => Object.keys(INDIAN_LOCATIONS).sort(), []);

  const districts = useMemo(() => {
    if (!state || !INDIAN_LOCATIONS[state]) return [];
    return [...INDIAN_LOCATIONS[state]].sort();
  }, [state]);

  const isSavedHome =
    Boolean(state) &&
    homeLocation?.state === state &&
    (homeLocation?.district || '') === district;

  const handleStateChange = (newState: string) => {
    onStateChange(newState);
    onDistrictChange('');
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <span className="text-sm font-semibold text-slate-900">Location (India)</span>
        {state && (
          <button
            type="button"
            onClick={() => onSaveHomeLocation({ state, district })}
            className={`inline-flex items-center gap-1.5 px-2.5 py-1.5 text-xs font-medium rounded-md border transition-colors whitespace-nowrap cursor-pointer ${
              isSavedHome
                ? 'text-[#15803D] bg-[#15803D]/[0.06] border-[#15803D]/25'
                : 'text-slate-700 bg-slate-50 border-slate-200 hover:border-slate-400 hover:text-slate-900'
            }`}
          >
            {isSavedHome ? (
              <>
                <Check className="w-3.5 h-3.5 shrink-0" />
                Saved as Home District
              </>
            ) : (
              <>
                <MapPin className="w-3.5 h-3.5 shrink-0" />
                Save as Home District
              </>
            )}
          </button>
        )}
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 gap-3.5 sm:gap-4">
        <div>
          <label
            htmlFor="india-state-select"
            className="block text-xs font-medium text-slate-600 mb-1.5"
          >
            State or Union Territory
          </label>
          <select
            id="india-state-select"
            value={state}
            onChange={(e) => handleStateChange(e.target.value)}
            className="w-full h-11 px-3.5 bg-white border border-slate-300 rounded-md text-base sm:text-sm text-slate-900 focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15 cursor-pointer"
          >
            <option value="">Select Indian State</option>
            {states.map((st) => (
              <option key={st} value={st}>
                {st}
              </option>
            ))}
          </select>
        </div>

        <div>
          <label
            htmlFor="india-district-select"
            className="block text-xs font-medium text-slate-600 mb-1.5"
          >
            District / Market Region
          </label>
          <select
            id="india-district-select"
            value={district}
            onChange={(e) => onDistrictChange(e.target.value)}
            disabled={!state}
            className={`w-full h-11 px-3.5 border rounded-md text-base sm:text-sm focus:outline-none focus:border-[#15803D] focus:ring-2 focus:ring-[#15803D]/15 ${
              !state
                ? 'bg-slate-50 border-slate-200 text-slate-400 cursor-not-allowed'
                : 'bg-white border-slate-300 text-slate-900 cursor-pointer'
            }`}
          >
            <option value="">
              {!state ? 'Select state first' : 'All / Major District Markets'}
            </option>
            {districts.map((dist) => (
              <option key={dist} value={dist}>
                {dist}
              </option>
            ))}
          </select>
        </div>
      </div>
    </div>
  );
};
