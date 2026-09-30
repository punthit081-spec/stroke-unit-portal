import { GlassPanel } from "@/components/ui/GlassPanel";

export default function Loading() {
  return (
    <GlassPanel className="p-5">
      <p className="text-xs font-semibold uppercase tracking-[0.2em] text-ui-brand">Loading content</p>
      <h1 className="mt-2 text-2xl font-semibold text-ui-heading">Preparing the learning workspace...</h1>
      <p className="mt-3 text-sm leading-7 text-ui-text">
        Reviewed educational content is being loaded for this module.
      </p>
    </GlassPanel>
  );
}
