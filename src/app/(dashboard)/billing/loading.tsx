import { AppSkeleton, Bone, CardBone, HeadingBone } from "@/components/ui/Skeleton";

export default function BillingLoading() {
  return (
    <AppSkeleton mainClassName="max-w-5xl pt-8 pb-20">
      <HeadingBone />
      <div className="grid gap-5 md:grid-cols-2">
        {[1, 2].map((i) => (
          <CardBone key={i} className="px-7 py-7">
            <Bone className="h-5 w-20 mb-4" />
            <Bone className="h-9 w-32 mb-7" />
            {[1, 2, 3, 4].map((n) => <Bone key={n} className="h-3.5 w-3/4 mb-3" />)}
            <Bone className="h-11 w-full mt-6" />
          </CardBone>
        ))}
      </div>
    </AppSkeleton>
  );
}
