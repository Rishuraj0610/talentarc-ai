import React, { useState } from "react";
import { Info } from "lucide-react";

interface TooltipProps {
  content: string;
}

export default function Tooltip({ content }: TooltipProps) {
  const [visible, setVisible] = useState(false);

  return (
    <span className="relative inline-block ml-1">
      <button
        type="button"
        className="text-slate-400 hover:text-slate-600 focus:outline-none align-middle"
        onMouseEnter={() => setVisible(true)}
        onMouseLeave={() => setVisible(false)}
        onClick={() => setVisible(!visible)}
      >
        <Info className="w-3.5 h-3.5" />
      </button>

      {visible && (
        <span className="absolute bottom-full left-1/2 -translate-x-1/2 mb-2 w-56 p-2.5 bg-slate-800 text-white text-xs rounded-lg shadow-lg z-50 font-normal leading-relaxed text-center pointer-events-none transition-all duration-200 block">
          {content}
          <span className="absolute top-full left-1/2 -translate-x-1/2 border-4 border-transparent border-t-slate-800 block"></span>
        </span>
      )}
    </span>
  );
}
