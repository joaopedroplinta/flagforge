interface BrandMarkProps {
    tone?: 'light' | 'dark';
    size?: 'sm' | 'md';
}

export function BrandMark({ tone = 'dark', size = 'md' }: BrandMarkProps) {
    const dim = size === 'sm' ? 'h-7 w-7' : 'h-8 w-8';
    const svgDim = size === 'sm' ? 'h-4 w-4' : 'h-[18px] w-[18px]';
    const primaryCls =
        tone === 'light'
            ? 'text-[var(--ad-ink-on-dark)]'
            : 'text-[var(--ad-ink)]';
    const secondaryCls =
        tone === 'light'
            ? 'text-[#FB923C]'
            : 'text-[var(--ad-accent)]';

    return (
        <span className="inline-flex items-center gap-2.5 select-none">
            <span
                className={`${dim} relative inline-flex shrink-0 items-center justify-center rounded-[7px] bg-[var(--ad-accent)] text-white shadow-[inset_0_1px_0_rgba(255,255,255,0.28),0_1px_2px_rgba(20,18,16,0.18)]`}
                aria-hidden="true"
            >
                <svg viewBox="0 0 24 24" className={svgDim} fill="none">
                    {/* Vertical forged mast */}
                    <path d="M5 4H8.2V20H5V4Z" fill="currentColor" />
                    {/* Upper chamfered flag blade */}
                    <path d="M9.6 4H19.5L17.1 8.8H9.6V4Z" fill="currentColor" />
                    {/* Lower toggle/anvil bar */}
                    <path d="M9.6 10.6H15.8L14.2 14.4H9.6V10.6Z" fill="currentColor" fillOpacity="0.68" />
                </svg>
            </span>
            <span className="inline-flex items-baseline font-display text-[15.5px] leading-none tracking-[-0.035em]">
                <span className={`font-bold ${primaryCls}`}>Flag</span>
                <span className={`font-semibold ${secondaryCls}`}>Forge</span>
            </span>
        </span>
    );
}
