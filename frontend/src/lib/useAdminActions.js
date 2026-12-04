import { useState } from "react";
import { useServerFn } from "@tanstack/react-start";
import { toast } from "sonner";
import { adminMutate } from "@/lib/server-fns";

export function useAdminActions(onDone) {
  const mutate = useServerFn(adminMutate);
  const [pending, setPending] = useState(false);

  const run = async (payload, message = "Сохранено") => {
    setPending(true);
    try {
      const result = await mutate({ data: payload });
      toast.success(message);
      onDone?.();
      return result;
    } catch (error) {
      toast.error(error?.message || "Не удалось выполнить действие");
      throw error;
    } finally {
      setPending(false);
    }
  };

  return { run, pending };
}