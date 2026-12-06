"use client";

import { Button } from "@/components/ui/button";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogHeader,
  DialogTitle,
  DialogTrigger,
} from "@/components/ui/dialog";
import { navigate } from "@/lib/nav";
import { deleteBead } from "@/lib/store";

export function DeleteBeadButton({ id }: { id: string }) {
  return (
    <Dialog>
      <DialogTrigger render={<Button variant="outline" type="button" />}>删除</DialogTrigger>
      <DialogContent>
        <DialogHeader>
          <DialogTitle>删除这颗珠子？</DialogTitle>
          <DialogDescription>这台浏览器的市集里不会再出现。已经保存的设计仍保留当时的样子。</DialogDescription>
        </DialogHeader>
        <Button
          type="button"
          variant="destructive"
          onClick={async () => {
            await deleteBead(id);
            navigate("/artisan/beads");
          }}
        >
          确认删除
        </Button>
      </DialogContent>
    </Dialog>
  );
}
