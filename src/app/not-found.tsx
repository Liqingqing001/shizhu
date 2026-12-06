import { Link } from "@/lib/nav";
import { buttonVariants } from "@/components/ui/button";

export default function NotFound() {
  return (
    <div className="mx-auto max-w-lg px-4 py-20 text-center">
      <h1 className="font-serif text-4xl">这颗珠子不在串上</h1>
      <p className="mt-3 text-sm text-muted-foreground">页面不存在，或者已经被收起来了。</p>
      <Link href="/beads" className={`${buttonVariants()} mt-6`}>回市集</Link>
    </div>
  );
}
