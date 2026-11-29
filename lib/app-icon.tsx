// The app icon: a cream crescent moon on a night-blue background.
// Drawn as JSX for next/og's ImageResponse, so there are no image files to keep.

export const ICON_BACKGROUND = "#14131f";
const MOON = "#f3e6c8";

export function AppIcon({ size }: { size: number }) {
  const moon = Math.round(size * 0.5);
  const offset = Math.round(size * 0.12);

  return (
    <div
      style={{
        width: "100%",
        height: "100%",
        display: "flex",
        alignItems: "center",
        justifyContent: "center",
        background: ICON_BACKGROUND,
      }}
    >
      {/* Shifted up and right so the crescent (not the full circle) looks centred. */}
      <div
        style={{
          position: "relative",
          top: -Math.round(offset * 0.6),
          left: Math.round(offset * 0.6),
          display: "flex",
          width: moon,
          height: moon,
        }}
      >
        <div style={{ width: moon, height: moon, borderRadius: "50%", background: MOON }} />
        {/* A background-coloured circle over the moon's top right cuts out the crescent. */}
        <div
          style={{
            position: "absolute",
            top: -offset,
            left: offset,
            width: moon,
            height: moon,
            borderRadius: "50%",
            background: ICON_BACKGROUND,
          }}
        />
      </div>
    </div>
  );
}
