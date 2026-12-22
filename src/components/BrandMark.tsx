interface BrandMarkProps {
  compact?: boolean;
}

export function BrandMark({ compact = false }: BrandMarkProps) {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className="flex h-8 w-8 items-center justify-center rounded-[10px]"
        style={{
          background:
            'linear-gradient(135deg, oklch(0.62 0.21 36) 0%, oklch(0.54 0.22 26) 100%)',
        }}
        aria-hidden="true"
      >
        <svg
          width="18"
          height="18"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12.7 2.8C13.2 6.2 10.6 8.3 9.7 10.5C9.1 11.9 9.5 13.7 10.7 14.6C10.5 12.9 11.7 11.6 13.2 10.9C15.5 9.8 16.9 7.8 16.5 5.4C19.1 7.6 20.2 10.8 19.6 14.1C18.9 18.2 15.5 21.2 11.4 21.2C7.1 21.2 4 18 4.4 13.7C4.8 9.2 8.7 5.6 12.7 2.8Z"
            fill="#FFFDF9"
          />
          <rect
            x="10.2"
            y="14.2"
            width="3.6"
            height="3.6"
            rx="1"
            fill="oklch(0.55 0.21 28)"
          />
        </svg>
      </span>
      <span className="flex items-baseline gap-1.5">
        <span
          className="text-[19px] font-extrabold tracking-tight"
          style={{ color: 'var(--fg)', fontFamily: 'var(--font-display)' }}
        >
          帧火
        </span>
        {!compact && (
          <span
            className="hidden text-xs font-medium sm:inline"
            style={{ color: 'var(--fg-muted)' }}
          >
            门店智剪工作台
          </span>
        )}
      </span>
    </span>
  );
}
