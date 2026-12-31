import { AppSkeleton, Bone, CardBone } from "@/components/ui/Skeleton";

export default function StatusPageLoading() {
  return (
    <AppSkeleton mainClassName="max-w-5xl pt-8 pb-14">
      <Bone className="h-3 w-40 mb-5" />
      <Bone className="h-8 w-56 mb-6" />
      <CardBone className="mb-10 px-5 sm:px-7 py-6">
        <Bone className="h-7 w-64 max-w-full mb-3" />
        <Bone className="h-3.5 w-48" />
        <Bone className="h-3.5 w-72 max-w-full mt-7" />
      </CardBone>
      <div className="flex items-end justify-between mb-6">
        <div>
          <Bone className="h-5 w-28 mb-3" />
          <Bone className="h-3.5 w-20" />
        </div>
        <Bone className="h-8 w-28" />
      </div>
      <div className="flex flex-col gap-3">
        {[1, 2].map((i) => (
          <CardBone key={i} className="flex items-center justify-between px-5 py-4">
            <div>
              <Bone className="h-4 w-32 mb-2" />
              <Bone className="h-3 w-44" />
            </div>
            <Bone className="h-6 w-24" />
          </CardBone>
        ))}
      </div>
    </AppSkeleton>
  );
}
