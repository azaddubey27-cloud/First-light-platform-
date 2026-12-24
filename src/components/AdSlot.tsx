'use client';
export function AdSlot({ label='Advertisement', className='' }: {label?:string; className?:string}) {
 if (process.env.NEXT_PUBLIC_ADS_ENABLED !== 'true') return null;
 // Replace this placeholder with the official, consent-aware ad provider integration.
 return <aside className={`ad-slot ${className}`} aria-label={label}><small>{label}</small><div>Ad placement reserved</div></aside>;
}
