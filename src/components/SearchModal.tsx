import React, { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowRight, Search, X } from 'lucide-react';
import { searchAnatomy, type SearchResultItem } from '../anatomy';

interface SearchModalProps {
  open: boolean;
  onClose: () => void;
  onSelectResult: (item: SearchResultItem) => void;
  placeholder: string;
}

const SUGGESTIONS = ['Femur', 'Thumb', 'Vagus nerve', 'Heart', 'Brain', 'Knee', 'Patella', 'Big toe'];

export const SearchModal: React.FC<SearchModalProps> = ({
  open,
  onClose,
  onSelectResult,
  placeholder,
}) => {
  const [query, setQuery] = useState('');
  const inputRef = useRef<HTMLInputElement>(null);

  useEffect(() => {
    if (open) {
      setTimeout(() => inputRef.current?.focus(), 40);
    } else {
      setQuery('');
    }
  }, [open]);

  useEffect(() => {
    if (!open) return;
    const onKey = (e: KeyboardEvent) => {
      if (e.key === 'Escape') onClose();
    };
    window.addEventListener('keydown', onKey);
    return () => window.removeEventListener('keydown', onKey);
  }, [open, onClose]);

  const results = useMemo(() => searchAnatomy(query), [query]);

  if (!open) return null;

  return (
    <div
      className="fixed inset-0 z-50 bg-[#152C37]/45 backdrop-blur-xs flex items-start justify-center p-3 sm:pt-12"
      role="dialog"
      aria-modal="true"
      aria-label="Search anatomy"
      onClick={onClose}
    >
      <div
        className="w-full max-w-lg rounded-2xl bg-white shadow-2xl border border-[#D2E8EE] overflow-hidden max-h-[82vh] flex flex-col"
        onClick={(e) => e.stopPropagation()}
      >
        <div className="flex items-center gap-2 px-3 py-2 border-b border-[#EAF2F5]">
          <Search className="w-5 h-5 text-[#008B89] shrink-0 ml-1" aria-hidden="true" />
          <input
            ref={inputRef}
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={placeholder}
            aria-label={placeholder}
            className="flex-1 min-h-[44px] text-[15px] text-[#152C37] placeholder:text-[#6B858F] bg-transparent outline-none"
          />
          <button
            type="button"
            onClick={onClose}
            aria-label="Close search"
            className="min-w-[44px] min-h-[44px] flex items-center justify-center rounded-xl text-[#4C6771] hover:bg-[#EAF6FB] cursor-pointer"
          >
            <X className="w-5 h-5" />
          </button>
        </div>

        <div className="overflow-y-auto p-3 space-y-3">
          {!query.trim() ? (
            <div>
              <p className="text-xs font-semibold text-[#4C6771] mb-2 px-1">
                Try searching
              </p>
              <div className="flex flex-wrap gap-2">
                {SUGGESTIONS.map((term) => (
                  <button
                    key={term}
                    type="button"
                    onClick={() => setQuery(term)}
                    className="min-h-[40px] px-3 rounded-xl bg-[#EAF6FB] text-[#07585E] text-sm font-medium hover:bg-[#DFF3F2] transition-colors cursor-pointer"
                  >
                    {term}
                  </button>
                ))}
              </div>
            </div>
          ) : results.length === 0 ? (
            <div className="py-8 text-center text-sm text-[#4C6771]">
              No matching entries in this preview catalogue for “{query}”.
              <div className="text-xs mt-1">
                Try common names like femur, thumb, vagus nerve, heart, brain, or toe.
              </div>
            </div>
          ) : (
            <ul className="divide-y divide-[#EEF5F8]" role="list">
              {results.map((item) => (
                <li key={`${item.kind}-${item.id}`}>
                  <button
                    type="button"
                    onClick={() => {
                      onSelectResult(item);
                      onClose();
                    }}
                    className="w-full min-h-[56px] px-2 py-2.5 flex items-center justify-between gap-3 text-left rounded-xl hover:bg-[#F3FAFD] transition-colors cursor-pointer"
                  >
                    <div className="min-w-0">
                      <div className="text-[15px] font-semibold text-[#152C37] truncate">
                        {item.title}
                      </div>
                      <div className="text-xs text-[#4C6771] truncate capitalize">
                        {item.subtitle}
                      </div>
                    </div>
                    <div className="flex items-center gap-2 shrink-0">
                      <span className="text-xs font-medium text-[#07585E] capitalize">
                        {item.matchBadge}
                      </span>
                      <ArrowRight className="w-4 h-4 text-[#008B89]" aria-hidden="true" />
                    </div>
                  </button>
                </li>
              ))}
            </ul>
          )}
        </div>
      </div>
    </div>
  );
};
