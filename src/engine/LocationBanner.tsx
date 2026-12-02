// Map-name banner after RPG Maker: fades in at the top left on entering a level, holds, fades out. Remount (key by level) to replay.
export function LocationBanner({ name }: { name: string }) {
  return (
    <div className="pointer-events-none absolute top-4 left-1/2 -translate-x-1/2 whitespace-nowrap border-4 border-white bg-black/80 px-4 py-1 font-mono text-lg font-bold text-white opacity-0 [animation:location-banner_3.2s_ease-in-out_forwards]">
      {name}
    </div>
  )
}
