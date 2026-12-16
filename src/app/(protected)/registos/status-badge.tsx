import { Badge } from "@/components/ui/badge";
import { STATUS_STYLES, type Status } from "./shared";

export function StatusBadge({ status }: { status: string }) {
  const style = STATUS_STYLES[status as Status];
  return (
    <Badge variant="outline" className={style ?? ""}>
      {status}
    </Badge>
  );
}
