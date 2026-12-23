export function BrandMark() {
  return (
    <span className="inline-flex items-center gap-2.5 select-none">
      <span
        className="flex h-8 w-8 items-center justify-center rounded-[10px]"
        style={{
          background: 'var(--flame-gradient)',
          boxShadow: '0 6px 14px -4px rgba(255, 56, 22, 0.45)',
        }}
        aria-hidden="true"
      >
        <svg
          width="17"
          height="17"
          viewBox="0 0 24 24"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <path
            d="M12.7 2.8C13.2 6.2 10.6 8.3 9.7 10.5C9.1 11.9 9.5 13.7 10.7 14.6C10.5 12.9 11.7 11.6 13.2 10.9C15.5 9.8 16.9 7.8 16.5 5.4C19.1 7.6 20.2 10.8 19.6 14.1C18.9 18.2 15.5 21.2 11.4 21.2C7.1 21.2 4 18 4.4 13.7C4.8 9.2 8.7 5.6 12.7 2.8Z"
            fill="#FFFFFF"
          />
          <rect
            x="10.2"
            y="14.2"
            width="3.6"
            height="3.6"
            rx="1"
            fill="#FF3D1A"
          />
        </svg>
      </span>
      <span
        className="text-[22px] font-black tracking-[-0.04em] italic"
        style={{ color: 'var(--fg)', fontFamily: 'var(--font-display)' }}
      >
        帧火
      </span>
    </span>
  );
}

export function StoreLayerIcon() {
  return (
    <svg
      width="16"
      height="16"
      viewBox="0 0 20 20"
      fill="none"
      xmlns="http://www.w3.org/2000/svg"
      aria-hidden="true"
      className="shrink-0"
    >
      <path d="M10 2.5L17.5 6.8L10 11.1L2.5 6.8L10 2.5Z" fill="#FF3D1A" />
      <path
        d="M2.5 10.2L10 14.5L17.5 10.2"
        stroke="#FF6B35"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
      <path
        d="M2.5 13.4L10 17.7L17.5 13.4"
        stroke="#FFA06B"
        strokeWidth="1.8"
        strokeLinecap="round"
        strokeLinejoin="round"
      />
    </svg>
  );
}
