// Hand-tuned line icons — one stroke weight, no fills.
type P = { className?: string };
const base = 'shrink-0 fill-none stroke-current [stroke-linecap:round] [stroke-linejoin:round]';
const Svg = ({ className = 'size-5', w = 1.6, children }: P & { w?: number; children: React.ReactNode }) => (
  <svg viewBox="0 0 24 24" className={`${base} ${className}`} strokeWidth={w} aria-hidden>{children}</svg>
);

export const Plus = (p: P) => <Svg {...p} w={2}><path d="M12 5v14M5 12h14" /></Svg>;
export const Minus = (p: P) => <Svg {...p} w={2}><path d="M5 12h14" /></Svg>;
export const Back = (p: P) => <Svg {...p}><path d="M15 5l-7 7 7 7" /></Svg>;
export const Search = (p: P) => <Svg {...p}><circle cx="11" cy="11" r="6.5" /><path d="m20 20-4.2-4.2" /></Svg>;
export const Pin = (p: P) => <Svg {...p}><path d="M12 21s-6.5-6.2-6.5-11.2a6.5 6.5 0 0 1 13 0C18.5 14.8 12 21 12 21z" /><circle cx="12" cy="9.8" r="2.2" /></Svg>;
export const Phone = (p: P) => <Svg {...p}><path d="M5 4h3.5l1.7 4.3-2.2 1.4a11 11 0 0 0 6.3 6.3l1.4-2.2L20 15.5V19a1 1 0 0 1-1 1A16 16 0 0 1 4 5a1 1 0 0 1 1-1z" /></Svg>;
export const Receipt = (p: P) => <Svg {...p}><path d="M6 3h12v18l-3-2-3 2-3-2-3 2z" /><path d="M9 8h6M9 12h6" /></Svg>;
export const Chart = (p: P) => <Svg {...p}><path d="M4 20h16M7 16v-5M12 16V7M17 16v-8" /></Svg>;
export const Book = (p: P) => <Svg {...p}><path d="M5 4h10a3 3 0 0 1 3 3v13H8a3 3 0 0 1-3-3z" /><path d="M5 17a3 3 0 0 1 3-3h10" /></Svg>;
export const Sliders = (p: P) => <Svg {...p}><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></Svg>;
export const Map = (p: P) => <Svg {...p}><path d="M9 4 3 6v14l6-2 6 2 6-2V4l-6 2z" /><path d="M9 4v14M15 6v14" /></Svg>;
export const Close = (p: P) => <Svg {...p}><path d="M6 6l12 12M18 6 6 18" /></Svg>;
export const Bell = (p: P) => <Svg {...p}><path d="M6 16V11a6 6 0 1 1 12 0v5l1.5 2h-15z" /><path d="M10 20a2 2 0 0 0 4 0" /></Svg>;
export const Camera = (p: P) => <Svg {...p}><path d="M4 8h3l1.5-2.5h7L17 8h3v11H4z" /><circle cx="12" cy="13" r="3.5" /></Svg>;
export const Wallet = (p: P) => <Svg {...p}><path d="M4 7h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a1 1 0 0 1-1-1z" /><path d="M4 7l11-3v3" /><circle cx="16" cy="13.5" r="1" /></Svg>;
export const Scooter = (p: P) => <Svg {...p}><circle cx="6" cy="17" r="2.5" /><circle cx="18" cy="17" r="2.5" /><path d="M8.5 17h6.5l2-7h-3M14 7h3l1 3M4 13h6l1.5 4" /></Svg>;
export const Flame = (p: P) => <Svg {...p}><path d="M12 21c-4 0-6.5-2.7-6.5-6.2 0-3.4 2.6-5.3 3.6-8.8 1.4 1.2 2.1 2.6 2.2 4 1.3-.8 2.1-2.3 2.2-4.2 2.6 2 4 5.2 4 8.6C17.5 18.3 15.6 21 12 21z" /></Svg>;
export const Check = (p: P) => <Svg {...p} w={2}><path d="M5 12.5l4.5 4.5L19 7.5" /></Svg>;
export const Chevron = (p: P) => <Svg {...p} w={2}><path d="M9 6l6 6-6 6" /></Svg>;
export const Bag = (p: P) => <Svg {...p}><path d="M5 8h14l-1 12H6z" /><path d="M9 8V6a3 3 0 0 1 6 0v2" /></Svg>;
export const MenuIcon = (p: P) => <Svg {...p} w={1.8}><path d="M5 8h14M5 12h14M5 16h14" /></Svg>;
export const Tray = (p: P) => <Svg {...p}><path d="M4 14h16l-1.2 5.5a2 2 0 0 1-2 1.5H7.2a2 2 0 0 1-2-1.5z" /><path d="M7 14V9.5A5 5 0 0 1 12 4.5 5 5 0 0 1 17 9.5V14" /><path d="M9.5 10.5h5" /></Svg>;
