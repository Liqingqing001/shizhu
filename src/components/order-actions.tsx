"use client";

import { useState } from "react";
import { Button } from "@/components/ui/button";
import { STATUS_ACTIONS, statusLabel } from "@/lib/constants";
import { updateOrderStatus } from "@/lib/store";

export function OrderActions({
  orderId,
  status,
  onUpdated,
}: {
  orderId: string;
  status: string;
  onUpdated: () => void;
}) {
  const [error, setError] = useState("");
  const actions = STATUS_ACTIONS[status] ?? [];
  if (!actions.length) {
    return <p className="text-sm text-muted-foreground">当前状态：{statusLabel(status)}。没有下一步了。</p>;
  }
  return (
    <div className="space-y-2">
      {error ? <p className="text-sm text-destructive">{error}</p> : null}
      <div className="flex flex-wrap gap-2">
        {actions.map((action) => (
          <Button
            key={action.status}
            type="button"
            variant={action.status === "cancelled" ? "outline" : "default"}
            onClick={async () => {
              const result = await updateOrderStatus(orderId, action.status);
              if (result.error) setError(result.error);
              else onUpdated();
            }}
          >
            {action.label}
          </Button>
        ))}
      </div>
    </div>
  );
}
