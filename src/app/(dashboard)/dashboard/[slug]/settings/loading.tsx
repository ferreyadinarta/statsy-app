import { AppSkeleton, Bone, CardBone, HeadingBone } from "@/components/ui/Skeleton";

export default function SettingsLoading() {
  return (
    <AppSkeleton mainClassName="max-w-2xl py-8 sm:py-10">
      <HeadingBone />
      <div className="flex flex-col gap-6">
        {[1, 2].map((i) => (
          <CardBone key={i} className="px-6 py-6">
            <Bone className="h-5 w-40 mb-3" />
            <Bone className="h-3.5 w-full mb-6" />
            <Bone className="h-11 w-full" />
          </CardBone>
        ))}
      </div>
    </AppSkeleton>
  );
}
