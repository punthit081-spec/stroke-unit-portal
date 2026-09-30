import Link from "next/link";
import type { FeatureItem } from "@/types/ui";
import { GlassPanel } from "@/components/ui/GlassPanel";

interface FeatureCardProps {
  feature: FeatureItem;
}

export function FeatureCard({ feature }: FeatureCardProps) {
  const Icon = feature.icon;

  return (
    <Link href={feature.href} className="focus-ring block rounded-2xl">
      <GlassPanel interactive className="h-full p-5">
        <div className="flex items-start gap-4">
          <div className="grid size-12 shrink-0 place-items-center rounded-xl border border-ui-brand/25 bg-ui-brand/10">
            <Icon className="size-6 text-ui-brand" aria-hidden />
          </div>
          <div>
            <h3 className="text-base font-semibold text-ui-heading">{feature.title}</h3>
            <p className="mt-2 text-sm leading-6 text-ui-text">{feature.description}</p>
          </div>
        </div>
      </GlassPanel>
    </Link>
  );
}
