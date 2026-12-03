const gridLines = {
  backgroundImage: [
    "linear-gradient(rgba(129, 140, 248, 0.10) 1px, transparent 1px)",
    "linear-gradient(90deg, rgba(129, 140, 248, 0.10) 1px, transparent 1px)",
    "linear-gradient(rgba(129, 140, 248, 0.16) 1px, transparent 1px)",
    "linear-gradient(90deg, rgba(129, 140, 248, 0.16) 1px, transparent 1px)",
  ].join(", "),
  backgroundSize: "44px 44px, 44px 44px, 220px 220px, 220px 220px",
};

export function AdminBackground() {
  return (
    <div className="pointer-events-none absolute inset-0 -z-10 overflow-hidden" aria-hidden="true">
      <div className="absolute inset-0 bg-[#0a0d17]" />
      <div className="absolute inset-0" style={gridLines} />
      <div className="admin-glow absolute -top-40 -left-40 h-[34rem] w-[34rem] rounded-full bg-indigo-500/15 blur-3xl" />
      <div
        className="admin-glow absolute -right-48 -bottom-48 h-[36rem] w-[36rem] rounded-full bg-violet-500/10 blur-3xl"
        style={{ animationDelay: "-9s" }}
      />
      <div className="absolute inset-0 bg-[radial-gradient(ellipse_at_center,transparent_35%,rgba(5,7,12,0.75)_100%)]" />
    </div>
  );
}
