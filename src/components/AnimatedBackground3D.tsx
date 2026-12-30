export function AnimatedBackground3D() {
  return (
    <div
      aria-hidden="true"
      className="fixed inset-0 -z-10 overflow-hidden pointer-events-none bg-[#12163b]"
    >
      {/* Vibrant static GPU-fast festive gradient (royal indigo, sunset berry, teal, and warm gold) */}
      <div
        className="absolute inset-0"
        style={{
          backgroundImage: [
            'radial-gradient(circle at 10% 8%, rgba(251, 191, 36, 0.42) 0%, rgba(251, 191, 36, 0) 40%)',
            'radial-gradient(circle at 90% 10%, rgba(34, 211, 238, 0.38) 0%, rgba(34, 211, 238, 0) 42%)',
            'radial-gradient(circle at 52% 38%, rgba(244, 63, 94, 0.28) 0%, rgba(244, 63, 94, 0) 45%)',
            'radial-gradient(circle at 14% 72%, rgba(16, 185, 129, 0.30) 0%, rgba(16, 185, 129, 0) 42%)',
            'radial-gradient(circle at 86% 78%, rgba(168, 85, 247, 0.40) 0%, rgba(168, 85, 247, 0) 46%)',
            'linear-gradient(145deg, #1a1040 0%, #1e2a6e 32%, #0f4c6c 64%, #3b175c 100%)',
          ].join(', '),
        }}
      />

      {/* Subtle bright celebratory grid lines */}
      <div
        className="absolute inset-0 opacity-22"
        style={{
          backgroundImage:
            'linear-gradient(to right, rgba(103, 232, 249, 0.22) 1px, transparent 1px), linear-gradient(to bottom, rgba(253, 224, 71, 0.18) 1px, transparent 1px)',
          backgroundSize: '64px 64px',
        }}
      />

      {/* Soft festive dot pattern overlay (zero blur cost) */}
      <div
        className="absolute inset-0 opacity-25"
        style={{
          backgroundImage:
            'radial-gradient(rgba(255, 255, 255, 0.5) 1px, transparent 1px)',
          backgroundSize: '32px 32px',
          backgroundPosition: '16px 16px',
        }}
      />

      {/* Gentle edge vignette to keep white cards and headlines crisp */}
      <div
        className="absolute inset-0"
        style={{
          background:
            'radial-gradient(circle at 50% 25%, rgba(18,22,59,0) 0%, rgba(10,12,36,0.34) 100%)',
        }}
      />
    </div>
  );
}
