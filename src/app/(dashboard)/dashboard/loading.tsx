import { AppSkeleton, Bone, CardBone, HeadingBone } from "@/components/ui/Skeleton";

export default function DashboardLoading() {
  return (
    <AppSkeleton mainClassName="max-w-5xl py-10">
      <HeadingBone />
      <div className="flex items-center justify-between mb-4 px-1">
        <Bone className="h-3 w-28" />
        <Bone className="h-9 w-28" />
      </div>
      <CardBone className="flex items-center justify-between gap-3 px-4 sm:px-6 py-5">
        <div className="flex items-center gap-4">
          <Bone className="w-9 h-9" />
          <div>
            <Bone className="h-4 w-36 mb-2" />
            <Bone className="h-3 w-28" />
          </div>
        </div>
        <Bone className="h-8 w-24 hidden sm:block" />
      </CardBone>
      <Bone className="h-32 w-full mt-6" />
    </AppSkeleton>
  );
}
